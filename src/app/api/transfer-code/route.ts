import {workspaceMail} from "@/libs/workspace-mail";
import { randomInt, createHash } from 'node:crypto';
import { authClient, claims } from '@/libs/auth-server';
import { validateDraft, opposite, isAsset, networks, railLabel, type TransferDraft } from '@/libs/transfer-engine';
const fail = (error:string,status:number) => Response.json({error},{status});
export async function POST(request:Request) {
 try {
  const sender=process.env.HORIZON_TRANSFER_FROM_EMAIL, mail=process.env.RESEND_API_KEY;
  if(!sender||!mail)return fail('Email verification is unavailable. No transfer request has been created.',503);
  const token=request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token)return fail('Please sign in.',401);
  const db=authClient(true);
  const {data:{user},error}=await db.auth.getUser(token);
  if(error||!user?.email||!user.email_confirmed_at)return fail('A verified email is required.',403);
  const session=claims(token);
  if(session.horizon_verified!==true||session.role!=='authenticated'||!session.session_id)return fail('Complete login verification first.',403);
  const raw=await request.json().catch(()=>null);
  const invalid=validateDraft(raw);if(invalid)return fail(invalid,400);
  const draft=raw as TransferDraft;
  if(draft.rail==='internal'){
    // Older deployments only know how to record a debit. Require paired posting support.
    const schema=await db.from('transactions').select('incoming_transfer_id',{head:true}).eq('user_id',user.id).limit(1);
    if(schema.error)return fail('Transfers between accounts are temporarily unavailable.',503);
    const destination=await db.from('accounts').select('id').eq('user_id',user.id).eq('kind',opposite(draft.account)).maybeSingle();
    if(destination.error||!destination.data)return fail('You need both a checking and a savings account.',400);
  }
  const details=draft.rail==='crypto'&&isAsset(draft.asset)?{asset:draft.asset,network:networks[draft.asset]}:{};
  const code=randomInt(1000000).toString().padStart(6,'0');
  const verifier=createHash('sha256').update(`${user.id}:${session.session_id}:${code}`).digest('hex');
  const issued=await db.rpc('horizon_issue_transfer_code',{p_user:user.id,p_session:session.session_id,p_verifier:verifier,
   p_draft:{account:draft.account,rail:draft.rail,beneficiary:draft.beneficiary.trim(),amount:draft.amount,note:draft.note.trim(),details}});
  if(issued.error){const msg=issued.error.message;return msg.includes('minute')?fail('Wait a minute before requesting another code.',429):msg.includes('Insufficient')?fail('Insufficient available balance.',400):fail('Account unavailable for this request.',400);}
  const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mail,'Content-Type':'application/json'},body:JSON.stringify({from:sender,to:[user.email],...workspaceMail('Confirm your Horizon transfer request',`Your code is ${code}. It expires in 10 minutes.\nRequest: USD ${draft.amount.toFixed(2)} from ${draft.account} to ${draft.beneficiary} via ${railLabel(draft.rail)}${draft.rail==='crypto'?' ('+draft.asset+', '+details.network+')':''}.\nThis is an internal request, not an external payment. Enter this code only if you requested it.`)})});
  if(!sent.ok)return fail('The email service could not accept the verification message. Try again in a minute.',503);
  return Response.json({sent:true});
 }catch{return fail('Unable to send a verification code. Please try again.',503);}
}
