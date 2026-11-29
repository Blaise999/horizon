"use server";
import { createClient } from "@supabase/supabase-js";
import { registrationError, type Registration } from "@/libs/registration";

export async function registerProfile(form: Registration) {
  if (!form || [form.first, form.last, form.email, form.password, form.confirmation].some(value => typeof value !== "string")) return { error: "Review your application details." };
  const error = registrationError(form);
  if (error) return { error };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { error: "Registration is unavailable. Please try again later." };
  const client = createClient(url, key, {auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}});
  const result = await client.auth.signUp({email:form.email.trim(),password:form.password,options:{data:{ requested_product:form.product, first_name:form.first.trim(), last_name:form.last.trim() }}});
  if (result.error) return {error:result.error.status === 429 ? "Please wait before trying again." : "Registration could not be completed. If you already have a profile, sign in or reset your password."};
  return { confirmationRequired: !result.data.session };
}
