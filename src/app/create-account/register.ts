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

export async function verifyRegistrationEmail(email: string, code: string) {
  if (typeof email !== 'string' || email.length > 254 || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return { error: 'Enter the six-digit code from your email.' };
  }
  try {
    const { error } = await authClient().auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code,
      type: 'email',
    });
    if (error) return { error: error.status === 429 ? 'Please wait before trying again.' : 'The code is incorrect or expired.' };
    return { error: '' };
  } catch {
    return { error: 'Email verification is temporarily unavailable. Try again shortly.' };
  }
}

export async function resendRegistrationEmail(email: string) {
  if (typeof email !== 'string' || email.length > 254 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Enter a valid email address.' };
  }
  try {
    const { error } = await authClient().auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
    return { error: error ? 'Could not resend the code. Please wait and try again.' : '' };
  } catch {
    return { error: 'Could not resend the code. Please try again.' };
  }
}
