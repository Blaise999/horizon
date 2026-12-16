import { NextResponse } from 'next/server';
import { randomUUID, randomBytes } from 'node:crypto';
import { authClient, claims, hashCode, seal, unseal } from '@/libs/auth-server';

export async function POST(req: Request) {
  const fail = () => NextResponse.json({error:'Invalid admin credentials or sign-in unavailable.'},{status:401,headers:{'Cache-Control':'no-store'}});
  try {
    const {username,password}=await req.json();
    if(typeof username!=='string'||typeof password!=='string'||password.length>1024) return fail();
    const name=username.trim().toLowerCase();
    if(name!=='obs'&&name!=='blaise') return fail();
    const email=name+'@horizonadmin.com';
    const client=authClient();
    const {data,error}=await client.auth.signInWithPassword({email,password});
    if(error||!data.session||!data.user||data.user.email?.toLowerCase()!==email) return fail();
    const token=claims(data.session.access_token);
    if(!token.session_id||token.horizon_verified!==false||token.role!=='horizon_unverified') return fail();
    const backend=authClient(true);
    const profile=await backend.from('profiles').select('role,email').eq('id',data.user.id).single();
    if(profile.error||profile.data?.role!=='admin'||profile.data.email.toLowerCase()!==email) return fail();
    const id=randomUUID(), proof=randomBytes(32).toString('hex'), hash=hashCode(id,proof);
    const started=await backend.rpc('horizon_start_login',{p_id:id,p_user:data.user.id,p_session:token.session_id,p_hash:hash,p_refresh:seal(data.session.refresh_token)});
    if(started.error||!started.data) return fail();
    const finished=await backend.rpc('horizon_finish_login',{p_id:id,p_hash:hash});
    if(finished.error||!finished.data) return fail();
    const refreshed=await client.auth.refreshSession({refresh_token:unseal(finished.data)});
    const session=refreshed.data.session;
    if(refreshed.error||!session||claims(session.access_token).horizon_verified!==true||claims(session.access_token).role!=='authenticated') return fail();
    const check=await client.rpc('horizon_is_admin');
    if(check.error||check.data!==true) return fail();
    return NextResponse.json({access_token:session.access_token,refresh_token:session.refresh_token},{headers:{'Cache-Control':'no-store'}});
  } catch { return fail(); }
}
