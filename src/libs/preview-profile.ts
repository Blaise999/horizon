export type PreviewProfile = {
  first: string;
  last: string;
  email: string;
  phone: string;
  birth: string;
};

export function profileError(p: PreviewProfile) {
  if (!p) return "Enter your profile details.";
  for (const name of [p.first, p.last]) {
    if (typeof name !== "string" || !/\p{L}/u.test(name) || name.length > 100 || /[\p{Cc}<>]/u.test(name))
      return "Enter your first and last names.";
  }
  if (typeof p.email !== "string" || p.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
    return "Enter a valid email address.";
  if (typeof p.phone !== "string" || p.phone.length > 40 || !/^\+?[0-9 ().-]+$/.test(p.phone.trim()) || !/^\d{7,15}$/.test(p.phone.replace(/\D/g, "")))
    return "Enter a phone number with 7 to 15 digits.";
  if (typeof p.birth !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.birth) ||
      !Number.isFinite(Date.parse(p.birth)) || new Date(p.birth).toISOString().slice(0,10) !== p.birth ||
      p.birth < "1900-01-01" || p.birth >= new Date().toISOString().slice(0,10))
    return "Enter a valid date of birth in the past.";
  return "";
}
