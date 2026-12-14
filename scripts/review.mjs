import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync } from "node:fs";
if (
  process.env.HORIZON_REVIEW !== "true" ||
  process.env.NODE_ENV === "production"
)
  throw Error("Enable review in a development project");
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const queue = () => client.from("profile_applications");
const [, , action = "list", id] = process.argv;
if (action === "list") {
  const { data } = await queue()
    .select("id,submitted_at,status")
    .in("status", ["pending", "approving"])
    .order("submitted_at")
    .throwOnError();
  console.table(data);
} else {
  if (
    !/^[a-f0-9-]{36}$/.test(id) ||
    !["view", "approve", "reject"].includes(action)
  )
    throw Error("Use list or view|approve|reject UUID");
  const pending = () => queue();
  if (action === "view") {
    const {
      data: { scans, ...details },
    } = await pending()
      .select()
      .eq("id", id)
      .eq("status", "pending")
      .single()
      .throwOnError();
    console.log(JSON.stringify(details, null, 2));
    const dir = "review-" + id;
    mkdirSync(dir, { mode: 0o700 });
    scans.forEach((s, i) =>
      writeFileSync(
        dir + "/" + (i + 1) + ".jpg",
        Buffer.from(s.slice(23), "base64"),
        { flag: "wx", mode: 0o600 },
      ),
    );
    console.log("Review scans in", dir);
  } else {
    const { data: row } = await pending()
      .update(
        action === "approve"
          ? { status: "approving" }
          : { status: "rejected", scans: [] },
      )
      .eq("id", id)
      .eq("status", "pending")
      .select()
      .single()
      .throwOnError();
    if (action === "approve") {
      const { first_name, last_name, phone, date_of_birth, address, country } =
        row;
      const { data, error } = await client.auth.admin.inviteUserByEmail(
        row.email,
        {
          data: {
            first_name,
            last_name,
            phone,
            date_of_birth,
            address,
            country,
          },
        },
      );
      if (error || !data.user)
        throw Error(
          "Check Auth and mail delivery before resolving the approving row.",
        );
      await queue()
        .update({ status: "approved", user_id: data.user.id, scans: [] })
        .eq("id", id)
        .eq("status", "approving")
        .select("id")
        .single()
        .throwOnError();
    }
    console.log(
      action === "approve"
        ? "Account created and invitation requested"
        : "Rejected",
    );
  }
}
