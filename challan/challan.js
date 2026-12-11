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

const preferredService = new URLSearchParams(location.search).get('service');
if ([...find('#service').options].some(option => option.value === preferredService)) {
  find('#service').value = preferredService;
}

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
  if (!plates.length || plates.some(plate => !registrationPattern.test(plate))) {
    showError('Enter valid registration numbers, for example UP16 AB 1234.');
    return;
  }
  const region = mode === 'fleet' ? find('#region').value : '';
  const selected = plates.filter(plate => !region || plate.startsWith(region));
  if (!selected.length || selected.length > 100) {
    showError(selected.length ? 'Select up to 100 registrations per request.' : 'No registration matches the selected state.');
    return;
  }
  const service = find('#service').selectedOptions[0].textContent;
  const summary = {
    'Request type': mode === 'fleet' ? 'Fleet' : 'Single vehicle',
    'Challan assistance': service,
    'Vehicles included': selected.length
  };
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
  find('#vehicle-list').textContent = selected.join(', ');
  pending = { fields: {...summary, 'Vehicle registrations': selected.join(', ')} };
  status.textContent = '';
  signIn.hidden = true;
  showStep(1);
});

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
      'Service': 'Vehicle and fleet challan assistance',
      'Full name': name,
      'Mobile number': mobile,
      ...pending.fields,
      'Request reference': pending.id,
      'Service request consent': 'yes',
      'Vehicle authorization confirmed': 'yes',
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
  find('#plate').focus();
});
