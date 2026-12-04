/* LawBull first-party analytics. Collects page/CTA events and UTM tags only.
   No IP address, form values, full phone numbers or ad identifiers are stored. */
(()=> {
  const endpoint='https://tsyqqzakgpnpjjtaeajq.supabase.co/rest/v1/website_events';
  const anon='sb_publishable_4Ah7E-vJCgjqK5Te2GAouw_8IlthCVB';
  const key='lawbull_bi_session';
  let sid=sessionStorage.getItem(key);
  if(!sid){sid=crypto.randomUUID();sessionStorage.setItem(key,sid);}
  const url=new URL(location.href);
  const base={
    session_id:sid,
    page_path:(location.pathname+location.hash).slice(0,200),
    page_title:document.title.slice(0,200)
  };
  const send=(event_name,extra={})=>{
    fetch(endpoint,{method:'POST',mode:'cors',keepalive:true,headers:{
      apikey:anon,Authorization:'Bearer '+anon,'Content-Type':'application/json',Prefer:'return=minimal'
    },body:JSON.stringify({...base,event_name,...extra})}).catch(()=>{});
  };
  send('page_view',{
    referrer_host:(()=>{try{return document.referrer?new URL(document.referrer).hostname.slice(0,200):''}catch{return ''}})(),
    utm_source:(url.searchParams.get('utm_source')||'').slice(0,200),
    utm_medium:(url.searchParams.get('utm_medium')||'').slice(0,200),
    utm_campaign:(url.searchParams.get('utm_campaign')||'').slice(0,200)
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('a,button');if(!el)return;
    const href=el.getAttribute('href')||'';
    if(href.startsWith('tel:'))send('phone_click');
    else if(/wa\.me|whatsapp/i.test(href))send('whatsapp_click');
    else if(/contact|book|start|submit|enquir|quote|consult|service|talk|apply|register|pricing/i.test((el.innerText||el.getAttribute('aria-label')||'').slice(0,160)))send('cta_click');
  });
  document.addEventListener('submit',e=>{if(e.target.matches('form'))send('form_submit')},true);
})();
