import { createClient } from "@supabase/supabase-js";
import { authClient, sendAuthEmail } from "@/libs/auth-server";
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  const fail = (error: string, status = 403) =>
    Response.json({ error }, { status });
  if (!token) return fail("Sign in required.", 401);
  let saved = false;
  try {
    const { id, enabled, reason, customerReason, retry } = await req.json();
    if (typeof id !== "string" || typeof enabled !== "boolean")
      return fail("Invalid access request.", 400);
    const service = authClient(true);
    const {
      data: { user },
    } = await service.auth.getUser(token);
    if (!user) return fail("Sign in required.", 401);
    const desk = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: "Bearer " + token } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    let event = retry;
    if (!retry) {
      const result = await desk.rpc("horizon_set_view_only", {
        p_user: id,
        p_enabled: enabled,
        p_reason: reason,
        p_public: customerReason,
      });
      if (result.error || !result.data)
        return fail(
          "Access not changed. Check the reason and assigned desk, then refresh.",
        );
      event = result.data;
    } else if (
      (await desk.rpc("horizon_can_review", { p_user: id })).data !== true
    )
      return fail("Assigned administrator required.");
    const { data: p } = await desk
      .from("profiles")
      .select("access_event,view_only,access_reason")
      .eq("id", id)
      .single();
    if (!p || p.access_event !== event || p.view_only !== enabled)
      return fail("Access changed. Refresh before continuing.", 409);
    saved = true;
    const {
      data: { user: recipient },
    } = await service.auth.admin.getUserById(id);
    if (!recipient?.email_confirmed_at || !recipient.email) throw Error();
    const message = enabled
      ? "Your Horizon workspace is now view-only. Reason: " +
        p.access_reason +
        ". You can review records and sign out."
      : "Your Horizon workspace is no longer view-only.";
    await sendAuthEmail(
      recipient.email,
      "Horizon workspace access updated",
      message +
        " Open Horizon directly to check your status. No payment or reply is required.",
      "workspace-" + event,
    );
    return Response.json({ accepted: true });
  } catch {
    return saved
      ? Response.json({ accepted: false })
      : fail("Access change could not be confirmed. Refresh to check.", 503);
  }
}
