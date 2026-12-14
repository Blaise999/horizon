"use server";
import { authClient } from "@/libs/auth-server";
import { profileError, type PreviewProfile } from "@/libs/preview-profile";

export async function submitApplication(
  form: PreviewProfile & {
    address: string;
    country: string;
    answers: Record<string, string>;
    scans: string[];
    consent: boolean;
  },
) {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.HORIZON_REVIEW !== "true"
  )
    return "Applications are closed.";
  const error = profileError(form);
  if (error) return error;
  if (
    form.consent !== true ||
    ![form.address, form.country].every(
      (v) => typeof v === "string" && v.trim() && v.length <= 300,
    )
  )
    return "Check your address and consent.";
  const keys = [
    "delivery",
    "alerts",
    "product",
    "desk",
    "residence",
    "tax",
    "employment",
    "funds",
    "purpose",
    "activity",
    "declaration",
  ];
  if (
    keys.some(
      (k) =>
        typeof form.answers?.[k] !== "string" ||
        !form.answers[k].trim() ||
        form.answers[k].length > 150,
    )
  )
    return "Complete all application questions.";
  if (
    !Array.isArray(form.scans) ||
    !form.scans.length ||
    form.scans.length > 4 ||
    form.scans.some(
      (v) =>
        typeof v !== "string" ||
        v.length > 800000 ||
        !/^data:image\/jpeg;base64,\/[9]j\/[A-Za-z0-9+/]+=*$/.test(v) ||
        !Buffer.from(v.slice(23), "base64")
          .subarray(-2)
          .equals(Buffer.from([255, 217])),
    ) ||
    form.scans.join("").length > 800000
  )
    return "Attach valid scans within the size limit.";
  const result = await authClient(true)
    .from("profile_applications")
    .insert({
      email: form.email.trim().toLowerCase(),
      first_name: form.first.trim(),
      last_name: form.last.trim(),
      phone: form.phone.trim(),
      date_of_birth: form.birth,
      address: form.address.trim(),
      country: form.country.trim(),
      answers: Object.fromEntries(keys.map((k) => [k, form.answers[k]])),
      scans: form.scans,
    });
  return result.error
    ? "Could not submit. Check for an existing application or contact support."
    : "";
}
