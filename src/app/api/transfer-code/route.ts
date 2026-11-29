import { randomInt, createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const methods = new Set(["ach","wire","international","zelle","paypal","venmo","cashapp","revolut","wise","alipay","wechat","crypto","billpay"]);
const networks: Record<string,string> = {BTC:"Bitcoin",ETH:"Ethereum",USDC:"Ethereum"};
const fail = (error:string,status:number) => Response.json({error},{status});

export async function POST(request:Request) {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sender=process.env.HORIZON_TRANSFER_FROM_EMAIL, mail=process.env.RESEND_API_KEY;
  if(!url || !key || !mail || !sender) return fail("Email verification is unavailable. No transfer request has been created.",503);
  const token=request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token) return fail("Please sign in.",401);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await db.auth.getUser(token);
  if(error || !user?.email || !user.email_confirmed_at) return fail("A verified email is required.",403);
  const draft=await request.json().catch(()=>null);
  if(!draft || !methods.has(draft.rail) || !["checking","savings"].includes(draft.account)
    || typeof draft.beneficiary!=="string" || draft.beneficiary.trim().length<2 || draft.beneficiary.length>160
    || typeof draft.note!=="string" || draft.note.length>500 || typeof draft.amount!=="number"
    || !Number.isFinite(draft.amount) || draft.amount<=0 || draft.amount>1000000 || Number(draft.amount.toFixed(2))!==draft.amount)
    return fail("Review the recipient, account and amount.",400);
  const asset=draft.asset;
  if(draft.rail==="crypto" && !Object.hasOwn(networks,asset)) return fail("Select a supported asset.",400);
  const details=draft.rail==="crypto"?{asset,network:networks[asset]}:{};
  const code=randomInt(1000000).toString().padStart(6,"0");
  const verifier=createHash("sha256").update(user.id+":"+code).digest("hex");
  const issued=await db.rpc("horizon_issue_transfer_code",{p_user:user.id,p_verifier:verifier,
    p_draft:{account:draft.account,rail:draft.rail,beneficiary:draft.beneficiary.trim(),amount:draft.amount,note:draft.note,details}});
  if(issued.error) return fail(issued.error.message.includes("minute")?"Wait a minute before requesting another code.":"Account unavailable for this request.",issued.error.message.includes("minute")?429:400);
  const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+mail,"Content-Type":"application/json"},
    body:JSON.stringify({from:sender,to:[user.email],subject:"Confirm your Horizon transfer request",text:
      "Your code is "+code+". It expires in 10 minutes.\nRequest: USD "+draft.amount.toFixed(2)+" to "+draft.beneficiary+" via "+draft.rail+(draft.rail==="crypto"?" ("+asset+", "+networks[asset]+")":"")+".\nEnter this code only if you requested this transfer."})});
  if(!sent.ok) return fail("The email service could not accept the verification message. Try again in a minute.",503);
  return Response.json({sent:true});
}
