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
    // Static pages: the path only. In-page anchors (#faq, #lb-foot) are the same page, not a new one.
    page_path:location.pathname.slice(0,200),
    page_title:document.title.slice(0,200)
  };
  // First touch of this visit (same record the homepage keeps), so an enquiry made later on the
  // homepage still carries the campaign and landing page the visitor arrived with.
  try{if(!sessionStorage.getItem('lawbull_attr')){const a={};
    ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'].forEach(k=>{const v=url.searchParams.get(k);if(v)a[k]=v.slice(0,200);});
    a['Landing page']=location.pathname.slice(0,200);
    if(document.referrer&&!document.referrer.startsWith(location.origin))a['Referrer']=document.referrer.slice(0,300);
    sessionStorage.setItem('lawbull_attr',JSON.stringify(a));}}catch(e){}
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
