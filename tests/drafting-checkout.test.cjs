'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const site=readFileSync('index.html','utf8');
function sourceBetween(start,end){
  const a=site.indexOf(start);assert.ok(a>=0,start);
  const b=site.indexOf(end,a+start.length);assert.ok(b>a,end);
  return site.slice(a,b);
}
const draftLogic=sourceBetween('const LB_DRAFT_CHECKOUT_KEY=', 'window.wzSubmit = async function(){');
test('Drafting confirmation opens LawBull checkout instead of inserting an enquiry',()=>{
  assert.match(site,/WZ\.seg==='drafting'\?'wzDraftCheckout\(\)':'wzSubmit\(\)'/);
  assert.match(site,/WZ\.seg==='drafting'\?'Continue to checkout/);
  assert.match(site,/WZ\.seg==='drafting' && s===5\?'Checkout'/);
  assert.match(draftLogic,/location\.hash='#\/checkout\/'\+code/);
  const submit=sourceBetween('window.wzDraftCheckout=function(){','window.wzSubmit = async function(){');
  assert.doesNotMatch(submit,/lbDraftQuoteFallback|\.from\('enquiries'\)/);
});
test('Draft choices map to the matching ERP services',()=>{
  const mapping=sourceBetween('function lbDraftCheckoutCode(', 'function lbDraftCheckoutContext(');
  const fn=new Function(mapping+';return lbDraftCheckoutCode')();
  assert.equal(fn('self',{catalog:false}),'draft-instant');
  assert.equal(fn('lawyer',{catalog:false}),'draft-lawyer');
  assert.equal(fn('review',{catalog:false}),'draft-review');
  assert.equal(fn('self',{catalog:true}),'draft-lawyer');
  assert.equal(fn('review',{catalog:true}),'draft-lawyer');
  assert.equal(fn('self',null),null);
});
test('Brief stays on LawBull, is time-limited, and is not added to URL',()=>{
  assert.match(draftLogic,/sessionStorage\.setItem\(LB_DRAFT_CHECKOUT_KEY/);
  assert.match(draftLogic,/Date\.now\(\)-raw\.created_at>30\*60\*1000/);
  assert.match(draftLogic,/\.slice\(0,2000\)/);
  assert.doesNotMatch(draftLogic,/encodeURIComponent\(brief\)/);
  assert.match(draftLogic,/g\('wzc-consent'\)\?\.checked/);
  assert.match(draftLogic,/String\(WZ\.v\.review_brief/);
});
test('Checkout retains document description and contact without browser-provided prices',()=>{
  assert.match(site,/draftContext\.brief\|\|''/);
  assert.match(site,/draftContext\.document_name/);
  assert.match(site,/f\.namedItem\('notes'\)\.value/);
  assert.match(site,/service_code:c\.code/);
  assert.doesNotMatch(site,/body:JSON\.stringify\(\{service_code:c\.code,[\s\S]{0,250}price:/);
});
test('Missing production ERP setup never produces fake payment or a fresh enquiry',()=>{
  const check=sourceBetween('async function ckInit(){','async function ckPlace(');
  assert.match(check,/draftingService && \(!LB_CATALOG \|\| !c \|\| !c\.online_checkout/);
  assert.match(check,/No payment or order has been created/);
  assert.match(check,/Retry checkout/);
  assert.match(site,/function ckConfirm\(/);
  assert.match(site,/if\(r&&r\.status==='paid'\) location\.hash='#\/invoice\/'/);
});
test('Other enquiry wizards and original guided drafts are preserved',()=>{
  assert.match(site,/form_type:\('wizard_'\+WZ\.seg\)/);
  assert.match(site,/it\.gen\(WZ\.v\)/);
  assert.match(site,/WF\.drafting =/);
  assert.match(site,/function ckRazorpay\(/);
});

test('Quotation fallback is optional and can only report success after CRM insert',()=>{
  const func=sourceBetween('async function lbDraftQuoteFallback(', 'function lbDraftCheckoutContext(');
  assert.match(func,/form_type:'wizard_drafting'/);
  assert.match(func,/await lbSupabase\.from\('enquiries'\)\.insert/);
  assert.match(func,/if\(error\)throw error/);
  assert.match(func,/btn\.hidden=true/);
  assert.match(site,/Request a quote instead/);
  assert.match(site,/No payment or order has been created/);
});

test('repeated sign-in events preserve each in-progress drafting order',async()=>{
  const vm=require('node:vm');
  const initialize=sourceBetween('async function initializeAuth(){','function lbNormalizePhone(');
  for(const code of ['draft-instant','draft-lawyer','draft-review']){
    let listener;
    const route='#/checkout/'+code;
    const session={user:{id:'example'}};
    let renders=0;
    const ctx={location:{hash:route},window:{},render(){renders++},setTimeout(fn){fn()},
      updateAuthNav(value){ctx.lbAuthSession=value},lbAuthSession:null,
      lbSupabase:{auth:{getSession:async()=>({data:{session}}),onAuthStateChange(fn){listener=fn}}}};
    await vm.runInNewContext(initialize+';initializeAuth()',ctx);
    listener('SIGNED_IN',session);
    assert.equal(ctx.location.hash,route);
    assert.equal(renders,1);
  }
});
