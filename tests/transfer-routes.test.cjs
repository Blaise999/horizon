// Run with Node 24 from the repository root. All mail and Supabase calls are stubbed.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {stripTypeScriptTypes}=require("node:module");
const crypto=require("node:crypto");
const engine=require("../src/libs/transfer-engine.ts");
const {workspaceMail}=require("../src/libs/workspace-mail.ts");
const source=readFileSync("src/app/api/transfer-code/route.ts","utf8")
  .replace(/^import .*$/gm,"").replace("export async function POST","async function POST");
function harness({verified=true,second=true,paired=true,issue=null,mail=true}={}){
 const calls=[],emails=[];
 const db={
   auth:{getUser:async()=>({data:{user:{id:"sample",email:"sample@example.test",email_confirmed_at:"confirmed"}}})},
   from:()=>({select(){return this},eq(){return this},limit:async()=>({error:paired?null:{message:"Missing column"}}),maybeSingle:async()=>({data:second?{id:"other"}:null})}),
   rpc:async(name,args)=>{calls.push({name,args});return {error:issue}}
 };
 const deps={workspaceMail,...engine,randomInt:()=>1234,createHash:crypto.createHash,
   authClient:()=>db,claims:()=>({session_id:"session",role:"authenticated",horizon_verified:verified}),
   process:{env:{RESEND_API_KEY:"mock",HORIZON_TRANSFER_FROM_EMAIL:"mock@example.test"}},
   fetch:async(_,init)=>{emails.push(JSON.parse(init.body));return {ok:mail}}
 };
 const post=Function(...Object.keys(deps),stripTypeScriptTypes(source)+"\nreturn POST")(...Object.values(deps));
 const submit=(draft)=>post(new Request("https://example.test/api/transfer-code",{
   method:"POST",headers:{authorization:"Bearer test"},body:JSON.stringify(draft)
 }));
 return {submit,calls,emails};
}
const base={account:"checking",beneficiary:"Sample recipient",rail:"ach",amount:19.95,note:"Test",asset:""};
for(const {id} of engine.rails){
 for(const asset of id==="crypto"?Object.keys(engine.networks):[""]){
   for(const account of ["checking","savings"]){
     test([id,asset,account].join(" "),async()=>{
       const h=harness();
       const draft={...base,account,rail:id,asset,beneficiary:id==="internal"?"My "+engine.opposite(account):base.beneficiary};
       const res=await h.submit(draft);
       assert.equal(res.status,200);
       assert.equal(h.calls.length,1);
       const {name,args}=h.calls[0];
       assert.equal(name,"horizon_issue_transfer_code");
       const {asset:unused,...fields}=draft;
       assert.deepEqual(args.p_draft,{...fields,details:asset?{asset,network:asset==="BTC"?"Bitcoin":"Ethereum"}:{}});
       assert.equal(args.p_verifier,crypto.createHash("sha256").update("sample:session:001234").digest("hex"));
       assert.equal(h.emails.length,1);
       assert.match(h.emails[0].text,/001234/);
       assert.ok(h.emails[0].text.includes(engine.railLabel(id)));
       assert.deepEqual(h.emails[0].to,["sample@example.test"]);
     });
   }
 }
}
test("invalid requests never issue a code",async()=>{
 const h=harness();
 for(const change of [{amount:0},{amount:-5},{amount:1.001},{amount:1000001},{account:"unknown"},{rail:"unknown"},{rail:"crypto",asset:"DOGE"},{rail:"internal"},{beneficiary:" "},{note:"a".repeat(501)}]){
   assert.equal((await h.submit({...base,...change})).status,400);
 }
 assert.equal(h.calls.length+h.emails.length,0);
});
test("verification, missing destination, balance, cooldown and delivery errors",async()=>{
 for(const [options,expected] of [[{verified:false},403],[{second:false},400],[{issue:{message:"Insufficient available balance"}},400],[{issue:{message:"Wait a minute"}},429],[{mail:false},503]]){
   const h=harness(options);
   const res=await h.submit({...base,rail:"internal",beneficiary:"My savings"});
   assert.equal(res.status,expected);
   if(expected!==503)assert.equal(h.emails.length,0);
 }
});

test("older databases cannot issue a one-sided transfer between accounts",async()=>{
 const h=harness({paired:false});
 assert.equal((await h.submit({...base,rail:"internal",beneficiary:"My savings"})).status,503);
 assert.equal(h.calls.length+h.emails.length,0);
});
