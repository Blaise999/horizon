import { NextResponse } from 'next/server';
import { randomUUID, randomBytes } from 'node:crypto';
import { authClient, claims, hashCode, seal, unseal } from '@/libs/auth-server';

export async function POST(req: Request) {
  const reference = randomUUID();
  const startedAt = Date.now();
  let stage = 'ADMIN_REQUEST_INVALID';
  const fail = (code: string, upstream?: {code?: string; status?: number}) => {
    console.warn('[horizon.admin.auth]', JSON.stringify({reference, code, elapsedMs: Date.now()-startedAt, upstreamCode: upstream?.code, upstreamStatus: upstream?.status}));
    return NextResponse.json({error:'Invalid admin credentials or sign-in unavailable.',code:'ADMIN_SIGN_IN_FAILED',reference},{status:401,headers:{'Cache-Control':'no-store'}});
  };
  try {
    const {username,password}=await req.json();
    if(typeof username!=='string'||typeof password!=='string'||password.length>1024) return fail('ADMIN_REQUEST_INVALID');
    const name=username.trim().toLowerCase();
    if(name!=='obs'&&name!=='blaise') return fail('ADMIN_USERNAME_INVALID');
    const email=name+'@horizonadmin.com';
    stage='ADMIN_AUTH_CLIENT_FAILED';
    const client=authClient();
    stage='ADMIN_PASSWORD_AUTH_FAILED';
    const {data,error}=await client.auth.signInWithPassword({email,password});
    if(error||!data.session||!data.user||data.user.email?.toLowerCase()!==email) return fail(stage,error ?? undefined);
    stage='ADMIN_JWT_CLAIMS_FAILED';
    const token=claims(data.session.access_token);
    if(!token.session_id||token.horizon_verified!==false||token.role!=='horizon_unverified') return fail(stage);
    stage='ADMIN_PROFILE_CHECK_FAILED';
    const backend=authClient(true);
    const profile=await backend.from('profiles').select('role,email').eq('id',data.user.id).single();
    if(profile.error||profile.data?.role!=='admin'||profile.data.email.toLowerCase()!==email) return fail(stage,profile.error ?? undefined);
    stage='ADMIN_CHALLENGE_PREPARE_FAILED';
    const id=randomUUID(), proof=randomBytes(32).toString('hex'), hash=hashCode(id,proof);
    stage='ADMIN_CHALLENGE_START_FAILED';
    const started=await backend.rpc('horizon_start_login',{p_id:id,p_user:data.user.id,p_session:token.session_id,p_hash:hash,p_refresh:seal(data.session.refresh_token)});
    if(started.error||!started.data) return fail(stage,started.error ?? undefined);
    stage='ADMIN_CHALLENGE_FINISH_FAILED';
    const finished=await backend.rpc('horizon_finish_login',{p_id:id,p_hash:hash});
    if(finished.error||!finished.data) return fail(stage,finished.error ?? undefined);
    stage='ADMIN_SESSION_REFRESH_FAILED';
    const refreshed=await client.auth.refreshSession({refresh_token:unseal(finished.data)});
    const session=refreshed.data.session;
    if(refreshed.error||!session||claims(session.access_token).horizon_verified!==true||claims(session.access_token).role!=='authenticated') return fail(stage,refreshed.error ?? undefined);
    stage='ADMIN_PERMISSION_CHECK_FAILED';
    const check=await client.rpc('horizon_is_admin');
    if(check.error||check.data!==true) return fail(stage,check.error ?? undefined);
    console.info('[horizon.admin.auth]', JSON.stringify({reference,code:'ADMIN_SERVER_SUCCESS',elapsedMs:Date.now()-startedAt}));
    return NextResponse.json({reference,access_token:session.access_token,refresh_token:session.refresh_token},{headers:{'Cache-Control':'no-store'}});
  } catch { return fail(stage); }
}
