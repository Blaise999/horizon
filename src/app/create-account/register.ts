"use server";
import { authClient } from '@/libs/auth-server';
import { registrationError,customerMetadata,type Registration } from '@/libs/registration';
export async function registerProfile(form:Registration) {
  if (!(process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'production')) return {error:'Registration is currently closed.'};
  const error=registrationError(form);if(error)return {error};
  try {
    const result=await authClient().auth.signUp({email:form.email.trim().toLowerCase(),password:form.password,options:{data:{...customerMetadata(form),referral_code:form.referral?.trim()||''},...(process.env.HORIZON_SITE_URL?{emailRedirectTo:new URL("/login",process.env.HORIZON_SITE_URL).toString()}:{})}});
    if(result.error)return {error:result.error.status===429?'Please wait before trying again.':'Registration could not be completed. If you already have a profile, sign in or reset your password.'};
    return {confirmationRequired:!result.data.session};
  }catch{return {error:'Registration is unavailable. Please try again later.'};}
}
