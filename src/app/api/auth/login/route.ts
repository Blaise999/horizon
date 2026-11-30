import { NextResponse } from 'next/server';
import { randomInt, randomUUID } from 'node:crypto';
import { authClient, claims, hashCode, seal, sendAuthEmail, challengeCookie, cookieOptions } from '@/libs/auth-server';
export async function POST(req:Request) {
  try {
    const {email,password}=await req.json();
    if(typeof email!=='string'||typeof password!=='string'||email.length>254||password.length>1024) return NextResponse.json({error:'Enter your email and password.'},{status:400});
    const client=authClient();
    const {data,error}=await client.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
    if(error||!data.session||!data.user?.email) return NextResponse.json({error:'Invalid email or password, or email not confirmed.'},{status:401});
    const token=claims(data.session.access_token);
    if(!token.session_id||token.horizon_verified!==false||token.role!=='horizon_unverified') return NextResponse.json({error:'Sign-in verification is not configured.'},{status:503});
    const id=randomUUID(),code=String(randomInt(0,1000000)).padStart(6,'0'),admin=authClient(true);
    // Enrolled administrators use device verification, never the customer email-code path.
    const registered=await admin.from('horizon_admin_passkeys').select('credential_id').eq('user_id',data.user.id).limit(1);
    if(registered.error)throw registered.error;
    if(registered.data.length)return NextResponse.json({adminPasskey:true},{headers:{'Cache-Control':'no-store'}});
    const started=await admin.rpc('horizon_start_login',{p_id:id,p_user:data.user.id,p_session:token.session_id,p_hash:hashCode(id,code),p_refresh:seal(data.session.refresh_token)});
    if(started.error) throw started.error;
    if(!started.data) return NextResponse.json({error:'Too many code requests. Try again in 15 minutes.'},{status:429});
    try { await sendAuthEmail(data.user.email,'Your Horizon sign-in code',`Your Horizon sign-in code is ${code}. It expires in 10 minutes. Never share this code. If you did not request it, ignore this email.`); }
    catch(e) { await admin.from('horizon_login_challenges').update({expires_at:new Date().toISOString(),encrypted_refresh:'',code_hash:''}).eq('id',id); throw e; }
    const [name,domain]=data.user.email.split('@');
    const response=NextResponse.json({emailMasked:`${name.slice(0,2)}•••@${domain}`});
    response.cookies.set(challengeCookie,id,cookieOptions); return response;
  } catch { return NextResponse.json({error:'Unable to send the sign-in code. Please try again later.'},{status:503}); }
}
