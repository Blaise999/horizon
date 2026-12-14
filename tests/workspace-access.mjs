import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const db = new PGlite();
const sql = async (q) => {
  try {
    return await db.exec(q);
  } catch (e) {
    console.error(
      e.message,
      e.position,
      q.slice(Math.max(0, +e.position - 70), +e.position + 90),
    );
    process.exit(1);
  }
};
await sql(
  `create role anon; create role authenticated; create role supabase_auth_admin;create role service_role;create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now(),raw_user_meta_data jsonb default '{}'); create table auth.sessions(id uuid primary key,user_id uuid);create function auth.uid() returns uuid language sql as $$select current_setting('test.id',true)::uuid$$;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('horizon_verified',true,'session_id','00000000-0000-0000-0000-000000000099')$$;grant usage on schema auth to authenticated;`,
);
const id = (n) => "00000000-0000-0000-0000-" + String(n).padStart(12, "0");
for (const f of fs.readdirSync("supabase/migrations").sort()) {
  if (f.includes("006_"))
    await sql(
      `insert into auth.users(id,email) values ('${id(1)}','obs@horizonadmin.com'),('${id(2)}','blaise@horizonadmin.com'),('${id(3)}','test@example.test');`,
    );
  console.log(f);
  await sql(
    fs
      .readFileSync("supabase/migrations/" + f, "utf8")
      .replace("create extension if not exists pgcrypto;", ""),
  );
}
import assert from "node:assert/strict";
const person = (n) => sql(`set role authenticated; set test.id='${id(n)}'`);
const user = id(3);
const deny = async (q) =>
  await assert.rejects(
    db.exec(q),
    /View-only|Assigned administrator|Please wait|already reviewed|not found|permission denied/,
  );
const scalar = async (q) =>
  Object.values((await db.query("select " + q)).rows[0])[0];
await sql(
  `insert into auth.sessions values('${id(99)}','${user}');insert into public.horizon_login_challenges(id,user_id,session_id,code_hash,encrypted_refresh,verified_at) values(gen_random_uuid(),'${user}','${id(99)}','','',now())`,
);
await person(1);
await sql(
  `select public.horizon_review_application('${user}','approved');reset role;update public.accounts set balance=1000 where user_id='${user}'`,
);
const issue = async (rail) =>
  db.exec(
    `reset role;select public.horizon_issue_transfer_code('${user}','{"account":"checking","rail":"${rail}","amount":10,"beneficiary":"Example","note":"","details":{"asset":"BTC","network":"Bitcoin"}}',encode(sha256(convert_to('${user}:${id(99)}:123456','UTF8')),'hex'),'${id(99)}')`,
  );
const review = (t, a) => `select public.horizon_review_transfer('${t}','${a}')`;
const block = (b) =>
  `select public.horizon_set_view_only('${user}',${b},'Test access')`;
let count = 0;
for (const rail of "ach wire international zelle paypal venmo cashapp revolut wise alipay wechat crypto billpay".split(
  " ",
)) {
  await issue(rail);
  await person(3);
  const t = await scalar("public.horizon_confirm_transfer('123456')");
  assert.ok(t);
  const action = count++ % 2 ? "reject" : "approve";
  if (rail === "ach") {
    await person(2);
    await deny(block(true));
    await deny(review(t, "approve"));
    await issue("wire");
    await person(1);
    await sql(block(true));
    await deny(review(t, "approve"));
    await assert.rejects(issue("wire"), /View-only/);
    await person(3);
    assert.equal(
      await scalar("public.horizon_confirm_transfer('123456')"),
      null,
    );
    await person(1);
    const mail = `select public.horizon_reserve_reminder('${user}')`;
    await sql(mail);
    await deny(mail);
    await person(3);
    await deny("update public.profiles set phone='blocked'");
    await deny("update public.notifications set read_at=now()");
    await deny(block(false));
    await deny("update public.profiles set view_only=false");
    assert.equal(Number(await scalar("balance from public.accounts")), 1000);
    await person(1);
    await sql(block(false));
  }
  await person(1);
  await sql(review(t, action));
  await deny(review(t, action));
  await person(3);
  assert.equal(
    await scalar(`status from public.transfers where id='${t}'`),
    action === "approve" ? "approved" : "rejected",
  );
  assert.equal(
    await scalar(`status from public.transactions where transfer_id='${t}'`),
    action === "approve" ? "posted" : "rejected",
  );
}
assert.equal(Number(await scalar("balance from public.accounts")), 930);
assert.equal(
  Number(
    await scalar(
      "count(*) from public.notifications where title in ('Transfer approved','Transfer declined')",
    ),
  ),
  13,
);
console.log(
  "PASS: 13 rails, decisions, balance, notices, access, desk isolation, email throttle",
);
const ticket = await scalar(
  "public.horizon_ticket('create',null,'Account question','Please check this record')",
);
const thread = (action) =>
  `select public.horizon_ticket('${action}','${ticket}',null,'Test response')`;
await person(2);
await deny(thread("reply"));
assert.equal(Number(await scalar("count(*) from public.support_posts")), 0);
const setBalance = `select public.horizon_set_balance('${user}','checking',930,955.10,'Correction')`;
await deny(setBalance);
await person(1);
await sql(setBalance);
await assert.rejects(db.exec(setBalance), /Balance changed/);
await sql(thread("reply"));
await sql(thread("close"));
await person(3);
await assert.rejects(db.exec(thread("reply")), /Invalid ticket/);
await sql(thread("reopen"));
assert.equal(Number(await scalar("balance from public.accounts")), 955.1);
assert.equal(Number(await scalar("count(*) from public.support_posts")), 2);
assert.equal(
  Number(
    await scalar(
      "count(*) from public.notifications where ticket_id is not null",
    ),
  ),
  2,
);
await sql("select public.horizon_mark_all_read()");
assert.equal(
  Number(
    await scalar("count(*) from public.notifications where read_at is null"),
  ),
  0,
);
await person(1);
await sql(
  `select public.horizon_set_view_only('${user}',true,'Internal note','Unusual sign-in activity')`,
);
await person(3);
await deny(thread("reply"));
assert.equal(
  await scalar("access_reason from public.profiles"),
  "Unusual sign-in activity",
);
assert.equal(
  Number(
    await scalar(
      "count(*) from public.notifications where message like '%Internal note%'",
    ),
  ),
  0,
);
console.log(
  "PASS: support, exact balance, stale update, notices, private reasons",
);
await db.close();
