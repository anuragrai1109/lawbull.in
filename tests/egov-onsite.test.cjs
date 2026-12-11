'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
test('LawBull is the customer-facing eGov provider without claiming government/law-firm status',()=>{
  assert.match(html,/LawBull is the customer-facing service provider/);
  assert.match(html,/LawBull manages requests and service delivery/);
  assert.match(html,/authorised work and updates are handled through the LawBull service desk/);
  assert.match(html,/LawBull is not a law firm/);
});
test('No WhatsApp customer handoff from login or assistant',()=>{
  assert.doesNotMatch(html, /href="https:\/\/wa\.me/);
  assert.match(html,/function\(e\)\{\n  \/\/ Keep help inside LawBull/);
  assert.match(html,/Request assistance through LawBull/);
});
test('No submission success claim when official filing has not happened',()=>{
  assert.match(html,/does not automatically submit an official application/);
  assert.match(html,/Any payment is offered only after a confirmed quote/);
});
