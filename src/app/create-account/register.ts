'use server';

import { cookies, headers } from 'next/headers';
import { authClient, hashCode, seal, sendAuthEmail, unseal } from '@/libs/auth-server';
import { customerMetadata, registrationError, type Registration } from '@/libs/registration';

const signupCookie = 'horizon_signup_delivery';
const codeLifetime = 600;
const genericSignupError = 'Registration could not be completed. If you already have a profile, sign in or reset your password.';

function registrationOpen() {
  return process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'production';
}

async function reserveDelivery(email: string) {
  const requestHeaders = await headers();
  const ip = requestHeaders.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const { data, error } = await authClient(true).rpc('horizon_reserve_signup_delivery', {
    p_email_hash: hashCode('signup-delivery-email', email),
    p_ip_hash: hashCode('signup-delivery-ip', ip),
  });
  if (error) throw error;
  return data === true;
}

async function deliverCode(email: string, code: string) {
  await sendAuthEmail(email, 'Verify your Horizon email', `Your Horizon signup code is ${code}. Enter it on the registration page. Never share this code. If you did not request it, ignore this email.`);
}

export async function registerProfile(form: Registration) {
  if (!registrationOpen()) return { error: 'Registration is currently closed.' };
  const error = registrationError(form);
  if (error) return { error };

  try {
    const email = form.email.trim().toLowerCase();
    if (!(await reserveDelivery(email))) return { error: 'Please wait before requesting another code.' };

    const result = await authClient(true).auth.admin.generateLink({
      type: 'signup',
      email,
      password: form.password,
      options: { data: { ...customerMetadata(form), referral_code: form.referral?.trim() || '' } },
    });
    const code = result.data?.properties?.email_otp;
    if (result.error) {
      console.warn('Signup code generation failed', { status: result.error.status, code: result.error.code });
      return { error: genericSignupError };
    }
    if (!code || !/^\d{6,10}$/.test(code)) {
      console.warn('Signup code format rejected', { length: code?.length });
      return { error: 'Email verification is temporarily unavailable. Please try again later.' };
    }

    const jar = await cookies();
    jar.set(signupCookie, seal(JSON.stringify({ email, code, expires: Date.now() + codeLifetime * 1000 })), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/create-account',
      maxAge: codeLifetime,
    });
    try {
      await deliverCode(email, code);
      return { error: '', confirmationRequired: true, codeLength: code.length, delivered: true };
    } catch {
      return { error: '', confirmationRequired: true, codeLength: code.length, delivered: false };
    }
  } catch {
    return { error: 'Registration is temporarily unavailable. Please try again later.' };
  }
}

export async function verifyRegistrationEmail(email: string, code: string) {
  if (!registrationOpen() || typeof email !== 'string' || email.length > 254 || typeof code !== 'string' || !/^\d{6,10}$/.test(code)) {
    return { error: 'Enter the verification code from your email.' };
  }
  try {
    const { error } = await authClient().auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code,
      type: 'email',
    });
    if (error) return { error: error.status === 429 ? 'Please wait before trying again.' : 'The code is incorrect or expired.' };
    const jar = await cookies();
    jar.set(signupCookie, '', { path: '/create-account', maxAge: 0 });
    return { error: '' };
  } catch {
    return { error: 'Email verification is temporarily unavailable. Try again shortly.' };
  }
}

export async function resendRegistrationEmail(email: string) {
  if (!registrationOpen() || typeof email !== 'string' || email.length > 254) return { error: 'Return to registration to request a code.' };
  try {
    const jar = await cookies();
    const saved = jar.get(signupCookie)?.value;
    if (!saved) return { error: 'This request expired. Start registration again to request a code.' };
    const pending = JSON.parse(unseal(saved)) as { email: string; code: string; expires: number };
    if (pending.email !== email.trim().toLowerCase() || Date.now() >= pending.expires) {
      return { error: 'This request expired. Start registration again to request a code.' };
    }
    if (!(await reserveDelivery(pending.email))) return { error: 'Please wait at least a minute before requesting another email.' };
    await deliverCode(pending.email, pending.code);
    return { error: '' };
  } catch {
    return { error: 'Could not resend the code. Please try again.' };
  }
}
