'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync('index.html','utf8');
const begin=source.indexOf('WF.drafting ='),end=source.indexOf('/* ---------------- NOTICES ---------------- */',begin);
const draft=source.slice(begin,end);
const originalCodes=["rent-res","rent-com","nda","service","employment","partnership","loan","will","poa","c1","c2","c3","c4","c5"];
test('All LawBull original drafting document types remain available',()=>{
  const current=[...draft.matchAll(/\{id:"([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(current,originalCodes);
  assert.equal(new Set(current).size,current.length);
  assert.equal(current.length,14);
});
test('Search and popular document shortcuts lead to the existing wizard',()=>{
  assert.match(source,/function draftingIntroHtml\(\)/);
  assert.match(source,/window\.draftingFilter=function/);
  assert.match(source,/href="#\/drafting\/\$\{encodeURIComponent\(it\.id\)\}"/);
  assert.match(source,/if\(parts\[0\]==='drafting' && parts\[1\]/);
  assert.match(source,/wzPick\(parts\[1\],'drafting'\)/);
  for(const id of ['rent-res','nda','service','employment','will','c1'])assert.ok(originalCodes.includes(id));
});
test('Qualified professional-only document types cannot accidentally self-draft',()=>{
  assert.match(source,/WZ\.seg==='drafting'&&it\.catalog\?'lawyer'/);
  assert.match(source,/it\.catalog&&m\[0\]!=='lawyer'/);
  assert.match(source,/it\?\.catalog && m!=='lawyer'/);
  assert.match(source,/Custom drafting brief/);
});
test('Professional review captures a safe brief and requires meaningful details',()=>{
  assert.match(source,/WZ\.v\.review_brief\|\|''/);
  assert.match(source,/brief\.length<20/);
  assert.match(source,/maxlength="1200"/);
  assert.match(source,/Do not paste confidential documents/);
  assert.match(source,/'Review brief': WZ\.method==='review'/);
});
test('Guided draft preview is clearly unreviewed; stamping stays on LawBull',()=>{
  assert.match(source,/This is an unreviewed working draft/);
  assert.match(source,/href="\/stamp-paper\/"/);
  assert.match(source,/it\.gen\(WZ\.v\)/);
  assert.match(source,/does not issue an e-stamp/);
  assert.match(source,/nothing is charged now/);
});
test('Service choices and successful existing enquiry submission are preserved',()=>{
  assert.match(source,/form_type:\('wizard_'\+WZ\.seg\)/);
  assert.match(source,/WZ\.sentTo=phone;WZ\.done=true;wzRender\(\)/);
  assert.match(source,/document\.getElementById\('wz'\)/);
  assert.match(source,/location\.assign\('\/stamp-paper\/'\)/);
});
