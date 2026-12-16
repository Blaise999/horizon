import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authClient,claims } from '@/libs/auth-server';
import { customerDetailsError,customerMetadata,passwordError } from '@/libs/registration';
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
  const pw=passwordError(form.password);
  if(pw)return NextResponse.json({error:pw},{status:400});
  if(form.password.toLowerCase().includes(email)||form.password!==form.confirmation)return NextResponse.json({error:'Passwords must match and must not contain the email address.'},{status:400});
  const existing=await admin.from('profiles').select('id').eq('email',email).maybeSingle();
  if(existing.error)throw existing.error;
  if(existing.data)return NextResponse.json({error:'This email is already registered.'},{status:409});
  // Reserve a single-use ticket before creating the Auth identity. The database
  // trigger consumes it and assigns ownership in the same transaction as signup.
  const ticket=randomUUID();
  const reserved=await admin.from('horizon_desk_invite_tickets').insert({ticket,email,admin_id:data.user.id});
  if(reserved.error)return NextResponse.json({error:'Admin desk is not configured.'},{status:403});
  const invite=await admin.auth.admin.createUser({email,password:form.password,email_confirm:true,user_metadata:{...customerMetadata(form),horizon_invite_ticket:ticket}});
  if(invite.error||!invite.data.user){
   await admin.from('horizon_desk_invite_tickets').delete().eq('ticket',ticket);
   return NextResponse.json({error:'Could not create customer. Confirm the email is not already registered.'},{status:400});
  }
  const id=invite.data.user.id;
  const assigned=await admin.from('profiles').select('admin_owner_id,role,application_status').eq('id',id).single();
  if(assigned.error||assigned.data?.admin_owner_id!==data.user.id||assigned.data.role!=='user'||assigned.data.application_status!=='pending'){
   await admin.from('horizon_desk_invite_tickets').delete().eq('ticket',ticket);
   return NextResponse.json({error:'Customer ownership could not be verified. Contact the database administrator before retrying.'},{status:500});
  }
  return NextResponse.json({id});
 }catch{return NextResponse.json({error:'Unable to create customer. Check the authentication configuration.'},{status:503});}
}
