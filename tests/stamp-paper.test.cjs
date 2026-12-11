'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('stamp-paper/index.html','utf8');
const js=fs.readFileSync('stamp-paper/stamp-paper.js','utf8');
const home=fs.readFileSync('index.html','utf8');
const guide=fs.readFileSync('services/e-stamp-agreement/index.html','utf8');
const names=['first_party','second_party','purpose','state','consideration','comments','contact_name','mobile','email'];
test('Dedicated stamp page contains every order field, review and success',()=>{
 for(const name of names)assert.ok(html.includes('name="'+name+'"'),name);
 for(const id of ['stamp-form','review','complete','request-reference'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/stamp duty or LawBull service fee/);
 assert.match(html,/Nothing is charged at this stage/);
 assert.doesNotMatch(html,/href="https:\/\/(?!www\.lawbull\.in)/);
});
test('Homepage, eGov and service guide lead to the same LawBull page',()=>{
 assert.match(home,/window\.startStampPaperOrder/);
 assert.match(home,/location\.assign\('\/stamp-paper\/\?state='/);
 assert.match(home,/id==='e-stamp'/);
 assert.match(home,/STAMP PAPER · ORDER ON LAWBULL/);
 assert.match(home,/Place Stamp Paper Order/);
 assert.match(guide,/href="\/stamp-paper\/"/);
 assert.doesNotMatch(home,/quickStart\('t-state','e-Stamp paper for'\)/);
});
test('State list agrees with the existing LawBull eGov jurisdictions',()=>{
 const states=JSON.parse(home.match(/const EGOV_REGIONS = (\[[^\n]+\]);/)[1]);
 assert.equal(states.length,36);
 const stampSelect=html.match(/<select name="state" required>([\s\S]*?)<\/select>/)[1];
 for(const region of states)assert.ok(stampSelect.includes('value="'+region.replaceAll('&','&amp;')+'"'),region);
 assert.match(home,/<option>Delhi \(NCT\)<\/option>/);
});
const begin=js.indexOf('function trim(');
const end=js.indexOf("form.addEventListener('submit'",begin);
const fns=js.slice(begin,end);
const fieldMap=[['First party name','first_party'],['Second party name','second_party'],['Purpose','purpose'],['State / union territory','state'],['Consideration (INR)','consideration'],['Document category','document_type'],['Preferred stamp value (INR)','stamp_value'],['Comments / other details','comments'],['Contact name','contact_name'],['Mobile number','mobile'],['Email address','email']];
function makeDraft(override={}){
 const values={first_party:'A Person',second_party:'B Person',purpose:'Rent agreement',state:'Uttar Pradesh',consideration:'10000',document_type:'Rent / lease agreement',stamp_value:'',comments:'Optional',contact_name:'Test User',mobile:'9876543210',email:'test@example.invalid',...override};
 const elements=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
 elements.consent={checked:override.consent===undefined?true:override.consent};
 const form={elements,reportValidity:()=>true};
 const f=new Function('form','regionOptions','fields',fns+';return {readDraft,validAmount,normalizePhone};');
 return f(form,new Set(['Uttar Pradesh','Delhi (NCT)']),fieldMap);
}
test('Consideration and stamp duty are different numeric values',()=>{
 const f=makeDraft();
 const draft=f.readDraft();
 assert.equal(draft.consideration,10000);
 assert.equal(draft.stamp_value,null);
 assert.equal(draft.first_party,'A Person');
 assert.equal(draft.second_party,'B Person');
 assert.equal(draft.mobile,'+919876543210');
 assert.equal(f.validAmount('0'),0);
 assert.equal(f.validAmount('12.33'),12.33);
 assert.equal(f.validAmount('-4'),undefined);
 assert.equal(f.validAmount('12.345'),undefined);
});
test('Invalid jurisdiction, contact, amount and consent are blocked',()=>{
 for(const values of [{state:'Unknown state'},{mobile:'1234'},{consideration:'-500'},{consent:false}]){
   assert.throws(()=>makeDraft(values).readDraft());
 }
});
test('CRM request is pending review rather than paid/issued',()=>{
 assert.match(js,/form_type:'stamp_paper_order_request'/);
 assert.match(js,/'Service code':'e-stamp'/);
 assert.match(js,/'Order stage':'Pending eligibility review and quote'/);
 assert.match(js,/user_id:auth\?\.session\?\.user\?\.id\|\|null/);
 assert.match(js,/window\.supabase\.createClient/);
 assert.match(js,/submitted=true;/);
 assert.doesNotMatch(js,/window\.open|location\.assign\('https:\/\//);
 new Function(js);
});
