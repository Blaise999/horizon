import {workspaceMail} from "./workspace-mail";
import { createClient } from '@supabase/supabase-js';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
export function authClient(privileged = false) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = privileged ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Authentication is not configured.');
  return createClient(url, key, options);
}
function secret() {
  const value = process.env.HORIZON_AUTH_SECRET;
  if (!value || value.length < 32) throw new Error('Authentication secret is not configured.');
  return createHash('sha256').update(value).digest();
}
export function hashCode(id: string, code: string) { return createHmac('sha256', secret()).update(`${id}:${code}`).digest('hex'); }
export function seal(value: string) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm',secret(),iv);
  const encrypted = Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
}
export function unseal(value: string) {
  const raw = Buffer.from(value,'base64url'), decipher = createDecipheriv('aes-256-gcm',secret(),raw.subarray(0,12));
  decipher.setAuthTag(raw.subarray(12,28));
  return Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString('utf8');
}
// Decode only after Supabase has authenticated the token (or returned it directly).
export function claims(token: string): {session_id?:string;horizon_verified?:boolean;role?:string} {
  return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
}
export async function sendAuthEmail(to:string,subject:string,text:string,keyId?:string) {
  const key=process.env.RESEND_API_KEY, from=process.env.HORIZON_AUTH_FROM_EMAIL;
  if(!key||!from) throw new Error('Authentication email is not configured.');
  const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{...(keyId?{'Idempotency-Key':keyId}:{}),Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],...workspaceMail(subject,text)})});
  if(!result.ok) throw new Error('Authentication email could not be sent.');
}
export const challengeCookie='horizon_login_challenge';
export const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/api/auth',maxAge:600};
