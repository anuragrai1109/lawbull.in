'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const source=readFileSync('index.html','utf8');
const start=source.indexOf('window.wzSubmit = async function(){');
const end=source.indexOf('function fieldHtml(f)',start);
if(start<0||end<0)throw Error('Cannot locate original LawBull wizard submission handler');
const handler=source.slice(start,end);
function createHarness({failInsert=false,failAnalytics=false,location='Uttar Pradesh'}={}){
  let captured=null,rendered=0;
  const elements={
    'wzc-name':{value:'Test Customer'},'wzc-phone':{value:'9876543210'},
    'wzc-email':{value:'test@example.invalid'},'wzc-consent':{checked:true},
    'wzc-marketing':{checked:false},'wz-send':{disabled:false},
    'wz-msg':{textContent:'',style:{}}
  };
  const w={};
  const wz={seg:'egov',item:'e-birth',v:{state:location,district_o:'',purpose:'New certificate'},add:{},method:null,done:false};
  const service={id:'e-birth',name:'Birth certificate assistance',fields:[['state','State / union territory',[]],['purpose','Certificate purpose','t']]};
  const context={
    window:w,document:{getElementById:id=>elements[id]||null},
    WZ:wz,WF:{egov:{methods:null,addons:null,items:[service]}},
    EGOV_REGIONS:['Uttar Pradesh','Delhi (NCT)'],
    wzItem:()=>service,
    wzRender:()=>{rendered++;},
    lbNormalizePhone:v=>v?'+91'+v:null,
    lbIsEmail:()=>true,
    lbAuthSession:null,
    lbSupabase:{from:table=>{assert.equal(table,'enquiries');return {insert:async v=>{captured=v;return {error:failInsert?{message:'simulated database failure'}:null}}}}},
    recordWebsiteEvent:async()=>{if(failAnalytics)throw Error('simulated analytics outage')},
    crypto:{randomUUID:()=> '11111111-1111-4111-8111-111111111111'},
    sessionStorage:{getItem:()=>null,setItem:()=>{}},
    console:{error:()=>{},warn:()=>{}},
    Date
  };
  vm.createContext(context);
  vm.runInContext(handler,context);
  return {submit:()=>w.wzSubmit(),get:()=>({captured,rendered,wz,elements})};
}
test('successful eGov enquiry is mapped to existing CRM with state and service code',async()=>{
  const h=createHarness();
  await h.submit();
  const {captured,rendered,wz}=h.get();
  assert.equal(captured.form_type,'wizard_egov');
  assert.equal(captured.user_id,null);
  assert.equal(captured.payload['Service code'],'e-birth');
  assert.equal(captured.payload.Jurisdiction,'Uttar Pradesh');
  assert.equal(captured.payload['Full name'],'Test Customer');
  assert.match(captured.payload.Details,/State \/ union territory: Uttar Pradesh/);
  assert.equal(wz.done,true);
  assert.equal(rendered,1);
});
test('analytics outage cannot mark saved enquiry as failed',async()=>{
  const h=createHarness({failAnalytics:true});
  await h.submit();
  assert.equal(h.get().wz.done,true);
  assert.equal(h.get().rendered,1);
});
test('failed database insert remains unsent, allowing retry',async()=>{
  const h=createHarness({failInsert:true});
  await h.submit();
  const {wz,elements,rendered}=h.get();
  assert.equal(wz.done,false);
  assert.equal(rendered,0);
  assert.equal(elements['wz-send'].disabled,false);
  assert.match(elements['wz-msg'].textContent,/could not send/);
});
test('invalid jurisdiction is rejected before database insert',async()=>{
  const h=createHarness({location:'Neverland'});
  await h.submit();
  assert.equal(h.get().captured,null);
  assert.equal(h.get().wz.done,false);
});
test('personal contacts are not requested twice in eGov service details',()=>{
  const start=source.indexOf('function egItem('),end=source.indexOf('WF.egov =',start);
  const fields=source.slice(start,end);
  assert.doesNotMatch(fields,/\["name","Your name",T\]/);
  assert.doesNotMatch(fields,/\["phone","Mobile number",T\]/);
  assert.match(fields,/\["state","State \/ union territory",EGOV_REGIONS\]/);
});
