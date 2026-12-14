import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyBody} from './monitor.mjs';
import {proposal} from './triage.mjs';

for (const [subject,body,expected] of [
  ['Buyer',{text:'Take me off your list',html:'<b/> '},'suppression'],
  ['Remove my email',{truncated:true},'suppression'],
  ['Delivery failure',{html:'<b/>'},'bounce'],
  ['Buyer',{text:'compliance check'},'compliance'],
  ['Supplier',{text:'schedule a call'},'meeting'],
  ['Buyer',{text:'need data',truncated:true},'founder']
]) test('No proposal for '+subject+' / '+expected,()=>{
  const actual=classifyBody(subject,body,false);
  assert.equal(actual,expected);
  assert.equal(proposal(actual),null);
});
