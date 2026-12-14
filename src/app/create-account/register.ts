"use server";
import { authClient } from "@/libs/auth-server";
import { passwordError } from "@/libs/registration";
import { profileError, type PreviewProfile } from "@/libs/preview-profile";

export async function registerProfile(form: PreviewProfile & { password: string }) {
  if (process.env.NODE_ENV !== "development" && process.env.HORIZON_PREVIEW_SIGNUP !== "true")
    return { error: "Registration is unavailable in this environment." };
  const error = profileError(form) || passwordError(form.password);
  if (error) return { error };
  const email = form.email.trim().toLowerCase();
  if (form.password.toLowerCase().includes(email))
    return { error: "Choose a password that does not contain your email address." };
  try {
    const result = await authClient().auth.signUp({
      email,
      password: form.password,
      options: {
        data: {
          first_name: form.first.trim(),
          last_name: form.last.trim(),
          phone: form.phone.trim(),
          date_of_birth: form.birth,
        },
        ...(process.env.HORIZON_SITE_URL ? { emailRedirectTo: new URL("/login", process.env.HORIZON_SITE_URL).toString() } : {}),
      },
    });
    if (result.error) return { error: result.error.status === 429 ? "Please wait before trying again." : "Registration failed. Try signing in if you already have a profile." };
    return { confirmationRequired: !result.data.session };
  } catch {
    return { error: "Registration is unavailable. Please try again later." };
  }
}
