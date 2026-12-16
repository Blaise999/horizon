import "server-only";

export function reviewEnabled() {
  return process.env.NODE_ENV === "development" &&
    process.env.HORIZON_REVIEW === "true" &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
