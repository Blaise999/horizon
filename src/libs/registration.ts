export type Registration = { product: "checking" | "savings"; first: string; last: string; email: string; password: string; confirmation: string; acknowledged: boolean };

export function registrationError(form: Registration, throughStep = 3): string {
  if (!["checking", "savings"].includes(form.product)) return "Choose an account type.";
  for (const name of [form.first, form.last]) {
    if (!name.trim() || name.trim().length > 100 || !/\p{L}/u.test(name) || /[\p{Cc}<>]/u.test(name)) return "Enter your first and last names.";
  }
  if (form.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a complete email address.";
  if (throughStep >= 2) {
    if (form.password.length < 15 || new TextEncoder().encode(form.password).length > 72) return "Use at least 15 characters and at most 72 bytes for your password.";
    if (form.password.toLowerCase().includes(form.email.trim().toLowerCase())) return "Choose a password that does not contain your email address.";
    if (form.password !== form.confirmation) return "The two passwords must match.";
  }
  if (throughStep >= 3 && form.acknowledged !== true) return "Confirm that you reviewed your details.";
  return "";
}
