export type CustomerDetails = { product: 'checking' | 'savings'; first: string; last: string; email: string; phone: string; country: string };
export type Registration = CustomerDetails & { password: string; confirmation: string; acknowledged: boolean; referral?: string };
export function customerDetailsError(form: CustomerDetails): string {
  if (!form || !['checking','savings'].includes(form.product)) return 'Choose an account type.';
  for (const name of [form.first,form.last]) if (typeof name!=='string'||!name.trim()||name.trim().length>100||!/\p{L}/u.test(name)||/[\p{Cc}<>]/u.test(name)) return 'Enter your first and last names.';
  if(typeof form.email!=='string'||form.email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())||form.email.split('@').length!==2) return 'Enter a complete email address.';
  if(typeof form.phone!=='string'||form.phone.length>40||/[\p{Cc}<>]/u.test(form.phone)) return 'Enter a valid phone number.';
  if(typeof form.country!=='string'||!form.country.trim()||form.country.length>100||/[\p{Cc}<>]/u.test(form.country)) return 'Enter your country of residence.';
  return '';
}
export function passwordError(password:string):string {
  if(typeof password!=='string'||password.length<15||new TextEncoder().encode(password).length>72) return 'Use at least 15 characters and at most 72 bytes for your password.';
  return '';
}
export function registrationError(form: Registration):string {
  const issue=customerDetailsError(form);if(issue)return issue;
  if(form.referral!==undefined&&(typeof form.referral!=='string'||form.referral.length>80))return 'Referral code is too long.';
  const pw=passwordError(form.password);if(pw)return pw;
  if(form.password.toLowerCase().includes(form.email.trim().toLowerCase()))return 'Choose a password that does not contain your email address.';
  if(form.password!==form.confirmation)return 'The two passwords must match.';
  if(form.acknowledged!==true)return 'Confirm that you reviewed your details.';
  return '';
}
export function customerMetadata(form:CustomerDetails) {return {requested_product:form.product,first_name:form.first.trim(),last_name:form.last.trim(),phone:form.phone.trim(),residence_country:form.country.trim()};}
