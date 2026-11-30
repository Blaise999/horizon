import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON } from '@simplewebauthn/server';
import { authClient, claims, seal, unseal } from '@/libs/auth-server';

export const runtime='nodejs';
const cookie='horizon_admin_passkey';
const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/api/auth/admin-passkey',maxAge:300};
function reply(data:object,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
function config(req:NextRequest){
 const configured=process.env.HORIZON_SITE_URL;
 if(!configured)throw new Error('Missing configured origin');
 const url=new URL(configured);
 if(url.protocol!=='https:'&&url.hostname!=='localhost')throw new Error('HTTPS required');
 if(req.headers.get('origin')!==url.origin)throw new Error('Invalid origin');
 return {origin:url.origin,rpID:url.hostname};
}
async function isAdmin(userId:string){
 const r=await authClient(true).from('profiles').select('id').eq('id',userId).eq('role','admin').maybeSingle();
 if(r.error)throw r.error;return !!r.data;
}
async function trustedEnrollment(req:NextRequest){
 const bearer=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
 if(!bearer)return null;
 const {data,error}=await authClient().auth.getUser(bearer);
 if(error||!data.user?.email_confirmed_at||!await isAdmin(data.user.id))return null;
 const t=claims(bearer);
 if(!t.session_id||!t.horizon_verified||t.role!=='authenticated')return null;
 const db=authClient(true);
 const r=await db.from('horizon_login_challenges').select('auth_method,verified_at').eq('session_id',t.session_id).eq('user_id',data.user.id).maybeSingle();
 if(r.error||!r.data?.verified_at||Date.parse(r.data.verified_at)<Date.now()-900000)return null;
 const keys=await db.from('horizon_admin_passkeys').select('credential_id').eq('user_id',data.user.id);
 if(keys.error)throw keys.error;
 if(keys.data.length&&r.data.auth_method!=='passkey')return null;
 return {user:data.user,session:t.session_id,keys:keys.data};
}
export async function POST(req:NextRequest){
 try{
 const {origin,rpID}=config(req), body=await req.json(), db=authClient(true);
 if(body.action==='login-start'){
  if(typeof body.email!=='string'||typeof body.password!=='string'||body.email.length>254||body.password.length>1024)return reply({error:'Enter your email and password.'},400);
  const {data,error}=await authClient().auth.signInWithPassword({email:body.email.trim().toLowerCase(),password:body.password});
  if(error||!data.session||!data.user?.email_confirmed_at||!await isAdmin(data.user.id))return reply({error:'Invalid administrator credentials.'},401);
  const t=claims(data.session.access_token);
  if(!t.session_id||t.horizon_verified!==false||t.role!=='horizon_unverified')throw new Error('Restricted session required');
  const k=await db.from('horizon_admin_passkeys').select('credential_id').eq('user_id',data.user.id);
  if(k.error)throw k.error;
  if(!k.data.length)return reply({error:'No passkey enrolled. Use an existing verified administrator session to enroll your device.'},409);
  const options=await generateAuthenticationOptions({rpID,userVerification:'required',timeout:120000,allowCredentials:k.data.map(x=>({id:x.credential_id}))});
  const id=randomUUID(), started=await db.rpc('horizon_start_admin_passkey',{p_id:id,p_user:data.user.id,p_session:t.session_id,p_challenge:options.challenge,p_refresh:seal(data.session.refresh_token)});
  if(started.error)throw started.error;
  if(!started.data)return reply({error:'Sign-in unavailable. Try again later.'},429);
  const response=reply({options});response.cookies.set(cookie,id,cookieOptions);return response;
 }
 if(body.action==='login-finish'){
  const id=req.cookies.get(cookie)?.value;
  if(!id||typeof body.response?.id!=='string')return reply({error:'Restart sign-in.'},400);
  const c=await db.from('horizon_login_challenges').select('user_id,session_id,auth_method,webauthn_challenge,expires_at,verified_at,attempts').eq('id',id).maybeSingle();
  if(c.error)throw c.error;
  const row=c.data;
  if(!row||row.auth_method!=='passkey'||!row.webauthn_challenge||row.verified_at||row.attempts>=5||Date.parse(row.expires_at)<=Date.now())return reply({error:'Sign-in expired. Start again.'},401);
  // Reserve an attempt atomically. Concurrent verification must not bypass the cap.
  const attempt=await db.from('horizon_login_challenges').update({attempts:row.attempts+1}).eq('id',id).eq('attempts',row.attempts).is('verified_at',null).select('id').maybeSingle();
  if(attempt.error)throw attempt.error;
  if(!attempt.data)return reply({error:'Restart sign-in.'},409);
  const k=await db.from('horizon_admin_passkeys').select('*').eq('credential_id',body.response.id).eq('user_id',row.user_id).maybeSingle();
  if(k.error)throw k.error;
  if(!k.data)return reply({error:'Device not registered for this administrator.'},401);
  const v=await verifyAuthenticationResponse({response:body.response as AuthenticationResponseJSON,expectedChallenge:row.webauthn_challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:k.data.credential_id,publicKey:Uint8Array.from(Buffer.from(k.data.public_key,'base64url')),counter:Number(k.data.counter)}});
  if(!v.verified)return reply({error:'Device verification failed.'},401);
  const finish=await db.rpc('horizon_finish_admin_passkey',{p_id:id,p_challenge:row.webauthn_challenge,p_credential:k.data.credential_id,p_old_counter:Number(k.data.counter),p_new_counter:v.authenticationInfo.newCounter});
  if(finish.error||!finish.data)throw new Error('Verification could not be completed');
  const {data,error}=await authClient().auth.refreshSession({refresh_token:unseal(finish.data)});
  if(error||!data.session||data.user?.id!==row.user_id)throw new Error('Session unavailable');
  const t=claims(data.session.access_token);
  if(t.session_id!==row.session_id||t.horizon_verified!==true||t.role!=='authenticated')throw new Error('Session verification failed');
  const response=reply({access_token:data.session.access_token,refresh_token:data.session.refresh_token});response.cookies.set(cookie,'',{...cookieOptions,maxAge:0});return response;
 }
 if(body.action==='enroll-start'||body.action==='enroll-finish'){
  const trusted=await trustedEnrollment(req);
  if(!trusted)return reply({error:'A recent verified administrator session is required to enroll a device.'},403);
  if(body.action==='enroll-start'){
   if(trusted.keys.length>=10)return reply({error:'Maximum registered devices reached.'},409);
   const options=await generateRegistrationOptions({rpName:'Horizon',rpID,userName:trusted.user.email??trusted.user.id,userID:Uint8Array.from(Buffer.from(trusted.user.id,'utf8')),attestationType:'none',timeout:120000,excludeCredentials:trusted.keys.map(x=>({id:x.credential_id})),authenticatorSelection:{residentKey:'required',userVerification:'required'}});
   const id=randomUUID();
   const r=await db.from('horizon_passkey_enrollments').insert({id,user_id:trusted.user.id,session_id:trusted.session,challenge:options.challenge});
   if(r.error)throw r.error;return reply({id,options});
  }
  if(typeof body.id!=='string'||typeof body.response?.id!=='string')return reply({error:'Restart enrollment.'},400);
  const e=await db.from('horizon_passkey_enrollments').select('challenge,expires_at').eq('id',body.id).eq('user_id',trusted.user.id).eq('session_id',trusted.session).maybeSingle();
  if(e.error)throw e.error;
  if(!e.data||Date.parse(e.data.expires_at)<=Date.now())return reply({error:'Enrollment expired.'},400);
  const v=await verifyRegistrationResponse({response:body.response as RegistrationResponseJSON,expectedChallenge:e.data.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});
  if(!v.verified||!v.registrationInfo)return reply({error:'Device enrollment failed.'},400);
  const credential=v.registrationInfo.credential;
  const r=await db.rpc('horizon_finish_passkey_enrollment',{p_id:body.id,p_user:trusted.user.id,p_session:trusted.session,p_challenge:e.data.challenge,p_credential:credential.id,p_key:Buffer.from(credential.publicKey).toString('base64url'),p_counter:credential.counter});
  if(r.error||!r.data)throw new Error('Enrollment could not be completed');
  return reply({enrolled:true});
 }
 return reply({error:'Unsupported request.'},400);
 }catch{return reply({error:'Administrator verification could not be completed. Try again.'},400);}
}
