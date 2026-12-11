'use strict';

const find = selector => document.querySelector(selector);
const intake = find('#intake');
const review = find('#review');
const tracking = find('#tracking');
const upload = find('#upload');
const error = find('#intake-error');
const status = find('#submit-status');
const signIn = find('#signin');
const submit = review.querySelector('button[type=submit]');
const client = window.supabase?.createClient(LB_SUPABASE_URL, LB_SUPABASE_KEY);
const registrationPattern = /^(?:[A-Z]{2}\d{2}[A-Z]{0,4}\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/;
const uploadHint = find('#upload-status').textContent;
let mode = 'single';
let imported = [];
let reading = false;
let pending;

const lookupButton = find('#lookup');
const lookupStatus = find('#lookup-status');
const lookupResults = find('#lookup-results');
const lookupSignIn = find('#lookup-signin');
let lookupVersion = 0;

const incomingPlate = new URLSearchParams(location.hash.slice(1)).get('vehicle');
if (registrationPattern.test(incomingPlate || '')) {
  find('#plate').value = incomingPlate;
  history.replaceState(null, '', location.pathname + location.search);
}

const serviceSelect = find('#service');
const serviceIndex = new Map();
for (const group of document.querySelectorAll('.catalog-group')) {
  const optgroup = document.createElement('optgroup');
  optgroup.label = group.dataset.group;
  for (const button of group.querySelectorAll('[data-service]')) {
    const card = button.closest('.service-card');
    const option = document.createElement('option');
    option.value = button.dataset.service;
    option.textContent = card.querySelector('.service-title').textContent;
    optgroup.append(option);
    serviceIndex.set(option.value, {button, card,
      requiresRegistration: button.dataset.requiresRegistration === 'true',
      lookup: button.dataset.lookup === 'true'});
  }
  serviceSelect.append(optgroup);
}
const preferredService = new URLSearchParams(location.search).get('service');
if (serviceIndex.has(preferredService)) serviceSelect.value = preferredService;
function selectService() {
  const selection = serviceIndex.get(serviceSelect.value);
  if (!selection) return;
  if (!selection.requiresRegistration && mode !== 'single') setMode('single');
  intake.querySelector('[data-mode="fleet"]').hidden = !selection.requiresRegistration;
  find('#registration-label').textContent = selection.requiresRegistration ?
    'Vehicle registration number' : 'Vehicle registration number (optional)';
  find('#lookup').hidden = !selection.lookup;
  clearLookup();
  for (const item of serviceIndex.values()) {
    item.button.setAttribute('aria-pressed', String(item === selection));
    item.card.classList.toggle('selected', item === selection);
  }
}
serviceSelect.addEventListener('change', selectService);
for (const [id, item] of serviceIndex) item.button.addEventListener('click', () => {
  serviceSelect.value = id;
  selectService();
  find('#intake-heading').scrollIntoView({behavior:'smooth',block:'start'});
  serviceSelect.focus({preventScroll:true});
});
selectService();

function showStep(index) {
  [intake, review, tracking].forEach((view, step) => { view.hidden = step !== index; });
  document.querySelectorAll('.steps > span').forEach((item, step) => {
    if (step === index) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  if (index > 0) (index === 1 ? review : tracking).querySelector('h2').focus();
}

function showError(message) {
  error.textContent = message;
  error.hidden = !message;
}

function setMode(nextMode) {
  mode = nextMode;
  clearLookup();
  find('#single-field').hidden = mode !== 'single';
  find('#fleet-fields').hidden = mode !== 'fleet';
  intake.querySelectorAll('[data-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  showError('');
}

intake.querySelectorAll('[data-mode]').forEach(button => {
  button.addEventListener('click', () => setMode(button.dataset.mode));
});

upload.addEventListener('change', async () => {
  clearLookup();
  imported = [];
  showError('');
  const file = upload.files[0];
  const info = find('#upload-status');
  info.textContent = uploadHint;
  if (!file) return;
  reading = true;
  upload.disabled = true;
  try {
    if (file.size > 1_000_000) throw new Error('File exceeds limit');
    const rows = /\.xlsx$/i.test(file.name) ? await firstWorksheet(file)
      : /\.csv$/i.test(file.name) ? parseCsv(await file.text()) : [];
    imported = extractRegistrations(rows);
    if (!imported.length) throw new Error('No registrations');
    info.textContent = `${imported.length} entries ready for validation.`;
  } catch {
    upload.value = '';
    info.textContent = 'Choose a readable CSV or .xlsx file under 1 MB with a registration column.';
    showError('The selected file could not be imported.');
  } finally {
    reading = false;
    upload.disabled = false;
  }
});

intake.addEventListener('submit', event => {
  event.preventDefault();
  showError('');
  if (mode === 'fleet' && reading) {
    showError('Wait for the spreadsheet to finish importing.');
    return;
  }
  const entries = mode === 'single' ? [find('#plate').value] : [...find('#plates').value.split(/[\n,;]+/), ...imported];
  const plates = [...new Set(entries.map(value => value.trim().toUpperCase().replace(/[\s-]/g, '')).filter(Boolean))];
  const selectedService = serviceIndex.get(serviceSelect.value);
  if (!selectedService || (selectedService.requiresRegistration && !plates.length) ||
      plates.some(plate => !registrationPattern.test(plate))) {
    showError('Enter a valid vehicle registration number where required, for example UP16 AB 1234.');
    return;
  }
  const region = mode === 'fleet' ? find('#region').value : '';
  const selected = plates.filter(plate => !region || plate.startsWith(region));
  if ((selectedService.requiresRegistration && !selected.length) || selected.length > 100) {
    showError(selected.length ? 'Select up to 100 registrations per request.' : 'No registration matches the selected state.');
    return;
  }
  if (event.submitter === lookupButton) {
    if (selected.length > 10) {
      showError('Check up to 10 registrations at a time, or send the full list as a request.');
      return;
    }
    void checkChallans(selected);
    return;
  }
  const service = find('#service').selectedOptions[0].textContent;
  const summary = {
    'Request type': mode === 'fleet' ? 'Fleet' : 'Individual',
    'Challan assistance': service,
  };
  if (selected.length) summary['Vehicles included'] = selected.length;
  if (region) summary['Registration state'] = find('#region').selectedOptions[0].textContent;
  if (mode === 'fleet' && find('#batch').value.trim()) summary['Batch name'] = find('#batch').value.trim();
  if (find('#references').value.trim()) summary['Challan references'] = find('#references').value.trim();
  find('#summary').replaceChildren(...Object.entries(summary).flatMap(([label, value]) => {
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = label;
    definition.textContent = value;
    return [term, definition];
  }));
  find('#vehicle-list').textContent = selected.length ? selected.join(', ') : 'No registration required for this request.';
  pending = { fields: {...summary, 'Service code': serviceSelect.value} };
  if (selected.length) pending.fields['Vehicle registrations'] = selected.join(', ');
  status.textContent = '';
  signIn.hidden = true;
  showStep(1);
});

function clearLookup() {
  lookupVersion++;
  lookupButton.disabled = false;
  lookupResults.hidden = true;
  lookupResults.replaceChildren();
  lookupStatus.textContent = '';
  lookupSignIn.hidden = true;
}

for (const selector of ['#plate', '#plates', '#region', '#permission']) {
  find(selector).addEventListener('input', clearLookup);
}

function displayResults(results) {
  const format = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'});
  const view = document.createDocumentFragment();
  for (const result of results) {
    const card = document.createElement('article');
    card.className = 'vehicle-list';
    const title = document.createElement('h3');
    title.textContent = result.registration;
    card.append(title);
    if (!result.available || !result.records.length) {
      const notice = document.createElement('p');
      notice.textContent = result.available ? 'No challans returned by the source.' : 'Lookup unavailable for this registration.';
      card.append(notice);
    } else {
      const list = document.createElement('ul');
      for (const record of result.records) {
        const item = document.createElement('li');
        item.textContent = [record.number, record.offence, record.date, record.status,
          record.amount === null ? 'Amount unavailable' : format.format(record.amount)].filter(Boolean).join(' · ');
        list.append(item);
      }
      card.append(list);
    }
    view.append(card);
  }
  lookupResults.replaceChildren(view);
  lookupResults.hidden = false;
}

async function checkChallans(registrations) {
  clearLookup();
  const version = lookupVersion;
  lookupButton.disabled = true;
  lookupStatus.textContent = 'Checking challans…';
  try {
    if (!client) throw new Error('Account service unavailable');
    const {data, error: sessionError} = await client.auth.getSession();
    if (version !== lookupVersion) return;
    if (sessionError) throw sessionError;
    const token = data.session?.access_token;
    if (!token) {
      lookupSignIn.hidden = false;
      lookupStatus.textContent = 'Sign in to LawBull, then return to this tab and check again.';
      return;
    }
    const response = await fetch('/api/challan-lookup', {
      method: 'POST',
      headers: {'Content-Type':'application/json', Authorization:'Bearer ' + token},
      body: JSON.stringify({registrations, authorised:true}),
      signal: AbortSignal.timeout(18000)
    });
    const dataResult = await response.json();
    if (version !== lookupVersion) return;
    if (!response.ok) {
      lookupSignIn.hidden = response.status !== 401;
      lookupStatus.textContent = dataResult.error || 'Lookup unavailable. Try again or request assistance.';
      return;
    }
    displayResults(dataResult.results);
    lookupStatus.textContent = '';
  } catch {
    if (version === lookupVersion) lookupStatus.textContent = 'Live lookup is unavailable. Try again or request LawBull assistance.';
  } finally {
    if (version === lookupVersion) lookupButton.disabled = false;
  }
}

review.addEventListener('submit', async event => {
  event.preventDefault();
  if (!pending || submit.disabled) return;
  const mobile = find('#mobile').value.trim().replace(/[\s()-]/g, '');
  const name = find('#name').value.trim();
  if (!name || !/^\+?\d{8,15}$/.test(mobile)) {
    status.textContent = 'Enter your full name and a valid mobile number.';
    return;
  }
  submit.disabled = true;
  find('#edit').disabled = true;
  status.textContent = 'Checking your account…';
  try {
    if (!client) throw new Error('Service unavailable');
    const { data, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    const user = data.session?.user;
    if (!user) {
      signIn.hidden = false;
      status.textContent = 'Sign in to track your request. Keep this tab open, then return here and select Send request.';
      return;
    }
    signIn.hidden = true;
    if (pending.userId !== user.id) {
      pending.userId = user.id;
      pending.id = crypto.randomUUID();
    }
    const payload = {
      'Service': 'LawBull vehicle and RTO assistance',
      'Full name': name,
      'Mobile number': mobile,
      ...pending.fields,
      'Request reference': pending.id,
      'Service request consent': 'yes',
      'Vehicle authorization confirmed': pending.fields['Vehicle registrations'] ? 'yes' : 'not applicable',
      'Service consent timestamp': new Date().toISOString(),
      'Consent text version': 'challan-request-v1',
      'Marketing email consent': 'no'
    };
    if (user.email) payload['Email address'] = user.email;
    const details = find('#details').value.trim();
    if (details) payload['Details'] = details;
    status.textContent = 'Sending your request…';
    const { error: insertError } = await client.from('enquiries').insert({
      id: pending.id,
      user_id: user.id,
      form_type: 'challan_assistance',
      payload
    });
    if (insertError) {
      if (insertError.code !== '23505') throw insertError;
      const existing = await client.from('enquiries').select('id').eq('id', pending.id).eq('user_id', user.id).maybeSingle();
      if (existing.error || !existing.data) throw insertError;
    }
    find('#reference').textContent = 'Request reference ' + pending.id;
    pending = undefined;
    review.reset();
    intake.reset();
    imported = [];
    find('#upload-status').textContent = uploadHint;
    showStep(2);
  } catch {
    status.textContent = 'Your request could not be confirmed. Try again or contact LawBull support.';
  } finally {
    submit.disabled = false;
    find('#edit').disabled = false;
  }
});

find('#edit').addEventListener('click', () => showStep(0));
find('#restart').addEventListener('click', () => {
  setMode('single');
  showStep(0);
  selectService();
  find('#plate').focus();
});
