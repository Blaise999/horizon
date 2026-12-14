import { createClient } from "@supabase/supabase-js";
import { authClient, sendAuthEmail } from "@/libs/auth-server";
const fail = (error: string, status: number) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return fail("Sign in required.", 401);
  try {
    const { id } = await req.json();
    if (
      typeof id !== "string" ||
      !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
    )
      return fail("Select a customer.", 400);
    const service = authClient(true);
    const {
      data: { user },
    } = await service.auth.getUser(token);
    if (!user) return fail("Sign in required.", 401);
    if (!process.env.RESEND_API_KEY || !process.env.HORIZON_AUTH_FROM_EMAIL)
      return fail("Email is not configured.", 503);
    const scoped = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: "Bearer " + token } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data: ticket, error } = await scoped.rpc(
      "horizon_reserve_reminder",
      { p_user: id },
    );
    if (error || !ticket)
      return fail(
        "Check desk access and unread notices. Only one reminder per hour is allowed.",
        403,
      );
    const {
      data: { user: recipient },
    } = await service.auth.admin.getUserById(id);
    if (!recipient?.email_confirmed_at || !recipient.email)
      return fail("No verified email available.", 422);
    await sendAuthEmail(
      recipient.email,
      "Unread messages in Horizon",
      "You have unread workspace messages. Open Horizon directly and choose Messages to review them. No reply is required.",
    );
    return Response.json({ accepted: true });
  } catch {
    return fail("Email acceptance could not be confirmed.", 503);
  }
}
