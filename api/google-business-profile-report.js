/*
 * LawBull Insights — Google Business Profile reporting.
 * GET /api/google-business-profile-report
 * Requires a separate OAuth grant from the Business Profile account.
 */
'use strict';
const crypto = require('crypto');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tsyqqzakgpnpjjtaeajq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
function send(res,status,body){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.end(JSON.stringify(body));}
function serviceKey(){return process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY||'';}
function encryptionKey(){const v=String(process.env.GOOGLE_TOKEN_ENCRYPTION_KEY||'');const k=/^[a-f0-9]{64}$/i.test(v)?Buffer.from(v,'hex'):Buffer.from(v,'base64');if(k.length!==32)throw new Error('Google token encryption is not configured.');return k;}
function decrypt(row){const d=crypto.createDecipheriv('aes-256-gcm',encryptionKey(),Buffer.from(row.refresh_token_iv,'base64'));d.setAuthTag(Buffer.from(row.refresh_token_tag,'base64'));return Buffer.concat([d.update(Buffer.from(row.refresh_token_ciphertext,'base64')),d.final()]).toString('utf8');}
async function authorizedUser(req){const h=req.headers.authorization||'',t=h.startsWith('Bearer ')?h.slice(7).trim():'';if(!t)return false;const headers={apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'};const u=await fetch(SUPABASE_URL+'/auth/v1/user',{headers});if(!u.ok)return false;const gate=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_management_insights',{method:'POST',headers,body:'{}'});return gate.ok;}
async function rpc(name,body){const k=serviceKey();const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:k,...(k.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+k}),'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error('Secure Google Business Profile token store is unavailable.');return r.json();}
async function google(url,token){const r=await fetch(url,{headers:{Authorization:'Bearer '+token}});const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error('Google Business Profile API returned HTTP '+r.status);e.status=r.status;e.googleMessage=d.error?.message||'';throw e;}return d;}
function dateParts(d){return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate()};}
module.exports=async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{error:'Method not allowed'});
 try{
  if(!(await authorizedUser(req)))return send(res,403,{error:'Management dashboard permission required.'});
  if(!serviceKey()||!process.env.GOOGLE_OAUTH_CLIENT_ID||!process.env.GOOGLE_OAUTH_CLIENT_SECRET||!process.env.GOOGLE_TOKEN_ENCRYPTION_KEY)return send(res,200,{configured:false,connected:false,message:'Google OAuth server configuration is incomplete.'});
  const rows=await rpc('get_google_oauth_credential',{p_provider:'google_business_profile'}),row=rows&&rows[0];
  if(!row)return send(res,200,{configured:true,connected:false,accountEmail:'lawbull23@gmail.com',message:'Connect the Google Business Profile account to enable reporting.'});
  const tokenRes=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:process.env.GOOGLE_OAUTH_CLIENT_ID,client_secret:process.env.GOOGLE_OAUTH_CLIENT_SECRET,refresh_token:decrypt(row),grant_type:'refresh_token'})});
  const token=await tokenRes.json();if(!tokenRes.ok||!token.access_token)return send(res,502,{configured:true,connected:false,error:'Google Business Profile authorisation expired or was revoked. Reconnect the account.'});
  const access=token.access_token;
  const accountsData=await google('https://mybusinessaccountmanagement.googleapis.com/v1/accounts?pageSize=20',access);
  const accounts=accountsData.accounts||[];
  const start=new Date(Date.now()-28*86400000),end=new Date(Date.now()-86400000),s=dateParts(start),e=dateParts(end);
  const metrics=['WEBSITE_CLICKS','CALL_CLICKS','BUSINESS_DIRECTION_REQUESTS','BUSINESS_IMPRESSIONS_DESKTOP_MAPS','BUSINESS_IMPRESSIONS_MOBILE_MAPS','BUSINESS_IMPRESSIONS_DESKTOP_SEARCH','BUSINESS_IMPRESSIONS_MOBILE_SEARCH'];
  const locations=[];
  for(const account of accounts){
   const accountName=account.name||'';if(!/^accounts\/[A-Za-z0-9_-]+$/.test(accountName))continue;
   const data=await google('https://mybusinessbusinessinformation.googleapis.com/v1/'+accountName+'/locations?readMask=name,title,storefrontAddress,websiteUri,phoneNumbers&pageSize=100',access);
   for(const loc of (data.locations||[]).slice(0,50)){
    const locationName=loc.name||'';if(!/^locations\/[A-Za-z0-9_-]+$/.test(locationName))continue;
    const params=new URLSearchParams();for(const m of metrics)params.append('dailyMetrics',m);
    params.set('dailyRange.startDate.year',String(s.year));params.set('dailyRange.startDate.month',String(s.month));params.set('dailyRange.startDate.day',String(s.day));
    params.set('dailyRange.endDate.year',String(e.year));params.set('dailyRange.endDate.month',String(e.month));params.set('dailyRange.endDate.day',String(e.day));
    let performance=null,performanceError='';
    try{performance=await google('https://businessprofileperformance.googleapis.com/v1/'+locationName+':fetchMultiDailyMetricsTimeSeries?'+params.toString(),access);}
    catch(err){performanceError=err.googleMessage||err.message;}
    locations.push({name:locationName,title:loc.title||'',address:loc.storefrontAddress||null,websiteUri:loc.websiteUri||'',accountName,metrics:performance?.multiDailyMetricTimeSeries||[],performanceError});
   }
  }
  return send(res,200,{configured:true,connected:true,connectedEmail:row.connected_email,accounts:accounts.map(a=>({name:a.name||'',accountName:a.accountName||'',type:a.type||''})),locations,range:{startDate:start.toISOString().slice(0,10),endDate:end.toISOString().slice(0,10)},fetchedAt:new Date().toISOString(),note:'Business Profile performance is daily, not real-time. No hourly metrics are available from this API.'});
 }catch(error){return send(res,error.status||502,{error:error.googleMessage||error.message||'Google Business Profile reporting failed.',apiAccessMayBeRequired:error.status===403||error.status===404});}
};
