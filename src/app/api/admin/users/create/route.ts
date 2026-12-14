import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authClient,claims,sendAuthEmail } from '@/libs/auth-server';
import { customerDetailsError,customerMetadata } from '@/libs/registration';
export async function POST(req:Request){
 try{
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return NextResponse.json({error:'Sign in required.'},{status:401});
  const {data,error}=await authClient().auth.getUser(token);
  if(error||!data.user)return NextResponse.json({error:'Sign in required.'},{status:401});
  const jwt=claims(token);
  if(jwt.horizon_verified!==true||jwt.role!=='authenticated')return NextResponse.json({error:'Complete sign-in verification first.'},{status:403});
  const admin=authClient(true);
  const actor=await admin.from('profiles').select('role').eq('id',data.user.id).single();
  if(actor.error||actor.data?.role!=='admin')return NextResponse.json({error:'Admin access required.'},{status:403});
  const form=await req.json(),issue=customerDetailsError(form);
  if(issue)return NextResponse.json({error:issue},{status:400});
  const email=form.email.trim().toLowerCase();
  const existing=await admin.from('profiles').select('id').eq('email',email).maybeSingle();
  if(existing.error)throw existing.error;
  if(existing.data)return NextResponse.json({error:'This email is already registered.'},{status:409});
  const origin=process.env.HORIZON_SITE_URL;
  if(!origin||!process.env.RESEND_API_KEY||!process.env.HORIZON_AUTH_FROM_EMAIL)throw new Error('Invitation configuration missing');
  const redirectTo=new URL('/dashboard/forgotpassword',origin).toString();
  // Reserve a single-use ticket before creating the Auth identity. The database
  // trigger consumes it and assigns ownership in the same transaction as signup.
  const ticket=randomUUID();
  const reserved=await admin.from('horizon_desk_invite_tickets').insert({ticket,email,admin_id:data.user.id});
  if(reserved.error)return NextResponse.json({error:'Admin desk is not configured.'},{status:403});
  const invite=await admin.auth.admin.generateLink({type:'invite',email,options:{data:{...customerMetadata(form),horizon_invite_ticket:ticket},redirectTo}});
  if(invite.error||!invite.data.user||!invite.data.properties?.action_link){
   await admin.from('horizon_desk_invite_tickets').delete().eq('ticket',ticket);
   return NextResponse.json({error:'Could not create customer. Confirm the email is not already registered.'},{status:400});
  }
  const id=invite.data.user.id;
  const assigned=await admin.from('profiles').select('admin_owner_id,role,application_status').eq('id',id).single();
  if(assigned.error||assigned.data?.admin_owner_id!==data.user.id||assigned.data.role!=='user'||assigned.data.application_status!=='pending'){
   await admin.from('horizon_desk_invite_tickets').delete().eq('ticket',ticket);
   return NextResponse.json({error:'Customer ownership could not be verified. Contact the database administrator before retrying.'},{status:500});
  }
  try{await sendAuthEmail(email,'Your Horizon profile has been created',`Your Horizon profile has been created. To finish setting up your sign-in, set your password securely using this link:\n${invite.data.properties.action_link}\nYour application remains pending review. If you did not request this profile, do not use the link.`);}catch{return NextResponse.json({id,warning:'Customer created and assigned, but email delivery failed. Ask the customer to use the password recovery page.'});}
  return NextResponse.json({id});
 }catch{return NextResponse.json({error:'Unable to create customer. Check the authentication configuration.'},{status:503});}
}
