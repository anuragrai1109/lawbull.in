'use strict';

// One LawBull stamp-paper order REQUEST flow, shared by homepage and eGov.
// Actual issuance/payment requires authorised provider approval and a verified quote.
const form = document.querySelector('#stamp-form');
const review = document.querySelector('#review');
const complete = document.querySelector('#complete');
const message = document.querySelector('#submit-message');
const confirmButton = document.querySelector('#confirm');
const errorBox = document.querySelector('#form-error');
const regionOptions = new Set([...form.elements.state.options].map(x => x.value).filter(Boolean));
const fields = [
  ['First party name', 'first_party'],
  ['Second party name', 'second_party'],
  ['Purpose', 'purpose'],
  ['State / union territory', 'state'],
  ['Consideration (INR)', 'consideration'],
  ['Document category', 'document_type'],
  ['Preferred stamp value (INR)', 'stamp_value'],
  ['Comments / other details', 'comments'],
  ['Contact name', 'contact_name'],
  ['Mobile number', 'mobile'],
  ['Email address', 'email']
];
let draft = null;
let submissionPending = false;
let submitted = false;
let referenceId = null;

const requestedState = new URLSearchParams(window.location.search).get('state');
if (requestedState && regionOptions.has(requestedState)) form.elements.state.value = requestedState;

function setStep(step) {
  form.hidden = step !== 'entry';
  review.hidden = step !== 'review';
  complete.hidden = step !== 'complete';
  document.querySelectorAll('.stepbar li').forEach(element => {
    element.classList.toggle('active', element.dataset.step === step);
    if (element.dataset.step === step) element.setAttribute('aria-current','step');
    else element.removeAttribute('aria-current');
  });
  if (step === 'review') document.querySelector('#review-title').focus();
  if (step === 'complete') complete.focus();
}

function showError(text) {
  errorBox.textContent = text;
  errorBox.hidden = !text;
}

function trim(value, limit) { return String(value ?? '').trim().slice(0, limit); }
function validAmount(raw, optional=false) {
  const str=String(raw ?? '').trim();
  if (!str) return optional ? null : undefined;
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return undefined;
  const amount=Number(str);
  if (!Number.isFinite(amount) || amount < 0 || amount > 999999999999) return undefined;
  return amount;
}
function normalizePhone(raw) {
  const digits=String(raw ?? '').replace(/\D/g,'');
  if (/^[6-9]\d{9}$/.test(digits)) return '+91'+digits;
  if (/^91[6-9]\d{9}$/.test(digits)) return '+'+digits;
  return null;
}

function readDraft() {
  if (!form.reportValidity()) throw new Error('Complete the required fields before continuing.');
  const values=Object.fromEntries(fields.map(([label, name])=>[name, trim(form.elements[name]?.value, name==='comments'?1500:name==='purpose'?800:200)]));
  if (!values.first_party || !values.second_party || !values.purpose || !values.contact_name) throw new Error('Both parties, purpose and contact name are required.');
  if (!regionOptions.has(values.state)) throw new Error('Select an Indian state or union territory.');
  const consideration=validAmount(values.consideration);
  if (consideration===undefined) throw new Error('Enter a valid consideration amount in rupees, or zero if none applies.');
  const stampValue=validAmount(values.stamp_value,true);
  if (stampValue===undefined) throw new Error('Enter a valid preferred stamp value, or leave it blank.');
  const phone=normalizePhone(values.mobile);
  if (!phone) throw new Error('Enter a valid 10-digit Indian mobile number.');
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) throw new Error('Enter a valid email address.');
  if (!form.elements.consent.checked) throw new Error('Consent is required to send this request to LawBull.');
  return {
    first_party:values.first_party,
    second_party:values.second_party,
    purpose:values.purpose,
    state:values.state,
    consideration,
    document_type:values.document_type,
    stamp_value:stampValue,
    comments:values.comments,
    contact_name:values.contact_name,
    mobile:phone,
    email:values.email
  };
}

form.addEventListener('submit', event => {
  event.preventDefault();
  showError('');
  if (submitted || submissionPending) return;
  try {
    draft = readDraft();
    const list=document.querySelector('#review-list');
    list.replaceChildren();
    const values = [
      ['First party',draft.first_party],['Second party',draft.second_party],
      ['Purpose',draft.purpose],['State / UT',draft.state],
      ['Consideration', '₹'+draft.consideration.toLocaleString('en-IN',{maximumFractionDigits:2})],
      ['Document category',draft.document_type||'Not specified'],
      ['Preferred stamp value',draft.stamp_value===null?'To be confirmed':'₹'+draft.stamp_value.toLocaleString('en-IN',{maximumFractionDigits:2})],
      ['Other details',draft.comments||'None'],['Contact name',draft.contact_name],
      ['Mobile',draft.mobile],['Email',draft.email||'Not provided']
    ];
    for (const [label, value] of values) {
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value;list.append(dt,dd);
    }
    message.textContent='';
    setStep('review');
  } catch(e) { showError(e.message||'Check your details and try again.'); }
});

document.querySelector('#edit').addEventListener('click',()=>{if(!submissionPending&&!submitted)setStep('entry');});

confirmButton.addEventListener('click', async () => {
  if (!draft || submissionPending || submitted) return;
  submissionPending=true;confirmButton.disabled=true;message.textContent='Saving your request securely on LawBull…';
  try {
    if (!window.supabase?.createClient || typeof LB_SUPABASE_URL==='undefined' || typeof LB_SUPABASE_KEY==='undefined') {
      throw new Error('LawBull request service is currently unavailable.');
    }
    const client=window.supabase.createClient(LB_SUPABASE_URL,LB_SUPABASE_KEY);
    const {data:auth,error:authError}=await client.auth.getSession();
    if (authError) throw new Error('Unable to verify your session. Please retry after signing in.');
    if (!referenceId) referenceId='LB-SP-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
    const payload={
      'Service':'Stamp paper order request',
      'Service code':'e-stamp',
      'Order stage':'Pending eligibility review and quote',
      'Request reference':referenceId,
      'First party name':draft.first_party,
      'Second party name':draft.second_party,
      'Purpose':draft.purpose,
      'State / union territory':draft.state,
      'Jurisdiction':draft.state,
      'Consideration (INR)':draft.consideration,
      'Document category':draft.document_type||'Unspecified',
      'Preferred stamp value (INR)':draft.stamp_value===null?'To be confirmed':draft.stamp_value,
      'Comments':draft.comments,
      'Full name':draft.contact_name,
      'Mobile number':draft.mobile,
      'Email address':draft.email,
      'Service request consent':'yes',
      'Service consent timestamp':new Date().toISOString(),
      'Consent text version':'stamp-paper-request-v1-2026-12-11'
    };
    const {error}=await client.from('enquiries').insert({
      user_id:auth?.session?.user?.id||null,
      form_type:'stamp_paper_order_request',
      payload,
      session_id:crypto.randomUUID()
    });
    if(error) throw new Error('LawBull could not confirm that your request was saved.');
    submitted=true;
    document.querySelector('#request-reference').textContent=referenceId;
    setStep('complete');
  } catch(e) {
    message.textContent=(e?.message||'We could not confirm submission.')+
      ' If you already submitted, contact LawBull support with your details before submitting again.';
  } finally {submissionPending=false;if(!submitted)confirmButton.disabled=false;}
});
