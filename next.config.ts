import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const vars = JSON.parse(readFileSync(resolve(process.cwd(), "wrangler.jsonc"), "utf8")).vars;
const nextConfig: NextConfig = {
 reactStrictMode: true, poweredByHeader: false,
 env: {
 NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || vars.NEXT_PUBLIC_SUPABASE_URL,
 NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || vars.NEXT_PUBLIC_SUPABASE_ANON_KEY,
 },
};
export default nextConfig;
