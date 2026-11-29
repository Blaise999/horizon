import test from 'node:test';
import assert from 'node:assert/strict';
import {generateSeedPreview,summarizeSeedPreview} from '../src/libs/qa-seed.ts';
const base={direction:'both',count:120,minAmount:4,maxAmount:250,from:'2025-01-01',to:'2025-02-01',accountType:'checking'};
const now=Date.parse('2025-03-01T00:00:00Z');
const generate=(options={},random=Math.random)=>generateSeedPreview({...base,...options},random,now);
test('defaults, sorted dates, USD, labels, range and isolation',()=>{
 const rows=generate();assert.equal(rows.length,120);
 for(const [i,r] of rows.entries()){assert.equal(r.synthetic,true);assert.equal(r.currency,'USD');assert.equal(r.status,'simulated');assert.ok(r.description.startsWith('TEST'));assert.ok(r.notification.startsWith('TEST ONLY'));assert.ok(Math.abs(r.amount)>=4&&Math.abs(r.amount)<=250);assert.ok(r.created_at>='2025-01-01'&&r.created_at<'2025-02-02');assert.ok(!('user_id' in r));if(i)assert.ok(rows[i-1].created_at<=r.created_at);}
});
test('sent, received and savings',()=>{assert.ok(generate({direction:'sent'}).every(r=>r.amount<0&&r.rail==='card'));assert.ok(generate({direction:'received',accountType:'savings'}).every(r=>r.amount>0&&r.account_kind==='savings'));});
test('mixed mode threshold and salary subtype',()=>{assert.equal(generate({count:1},()=>.77)[0].rail,'card');assert.equal(generate({count:1},()=>.78)[0].rail,'internal');assert.equal(generate({direction:'received',count:1},()=>.24)[0].rail,'salary');assert.equal(generate({direction:'received',count:1},()=>.25)[0].rail,'internal');});
test('fixed amount, max count and net',()=>{const rows=generate({count:2000,direction:'sent',minAmount:12.34,maxAmount:12.34});assert.ok(rows.every(r=>r.amount===-12.34));assert.deepEqual(summarizeSeedPreview(rows),{credits:0,debits:24680,net:-24680});});
test('invalid inputs fail',()=>{for(const opts of [{count:0},{count:2001},{count:1.5},{minAmount:0},{minAmount:251},{maxAmount:NaN},{minAmount:4.001},{from:'2025-02-30'},{to:'2026-01-01'},{from:'2025-02-02'},{accountType:'other'},{direction:'other'}])assert.throws(()=>generate(opts));});
