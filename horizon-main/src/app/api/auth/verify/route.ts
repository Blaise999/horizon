import { NextRequest, NextResponse } from 'next/server';
import { authClient, claims, hashCode, unseal, challengeCookie, cookieOptions } from '@/libs/auth-server';
export async function POST(req:NextRequest) {
  try {
    const id=req.cookies.get(challengeCookie)?.value, {code}=await req.json();
    if(!id||typeof code!=='string'||!/^\d{6}$/.test(code)) return NextResponse.json({error:'Enter the six-digit code or start sign-in again.'},{status:400});
    const result=await authClient(true).rpc('horizon_finish_login',{p_id:id,p_hash:hashCode(id,code)});
    if(result.error) throw result.error;
    if(!result.data) return NextResponse.json({error:'Incorrect, expired or already used code. Start again after five attempts.'},{status:401});
    const {data,error}=await authClient().auth.refreshSession({refresh_token:unseal(result.data)});
    if(error||!data.session||claims(data.session.access_token).horizon_verified!==true||claims(data.session.access_token).role!=='authenticated') throw new Error('Verified session unavailable');
    const response=NextResponse.json({access_token:data.session.access_token,refresh_token:data.session.refresh_token},{headers:{'Cache-Control':'no-store'}});
    response.cookies.set(challengeCookie,'',{...cookieOptions,maxAge:0});return response;
  } catch { return NextResponse.json({error:'Could not complete sign-in. Return to login and request a new code.'},{status:503}); }
}
