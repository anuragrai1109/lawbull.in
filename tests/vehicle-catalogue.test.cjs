'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const html = readFileSync('challan/index.html','utf8');
const js = readFileSync('challan/challan.js','utf8');
const codes = [...html.matchAll(/data-service="([^"]+)"/g)].map(x=>x[1]);
const previous = ['check','pay','contest','court','notice','veh-rc-transfer','veh-rc-dup',
  'veh-rc-addr','veh-noc','veh-puc','veh-fitness','veh-tax','veh-insurance',
  'veh-permit','veh-dl-new','veh-dl-renew','veh-dl-dup','veh-accident',
  'veh-consult','veh-sale','veh-check'];
test('All original vehicle services and newer challan options are selectable', () => {
  assert.equal(codes.length,23);
  assert.equal(new Set(codes).size,23);
  for(const value of previous.concat(['lok-adalat','rto'])) assert.ok(codes.includes(value),value);
});
test('Service request page supports optional registration and route-safe selection', () => {
  assert.match(html,/data-service="veh-dl-new" data-requires-registration="false"/);
  assert.match(html,/data-service="veh-rc-transfer" data-requires-registration="true"/);
  assert.match(js,/serviceIndex\.has\(preferredService\)/);
  assert.match(js,/selectedService\.requiresRegistration/);
  assert.match(js,/'Service code': serviceSelect\.value/);
  assert.match(html,/href="\/#\/dashboard"/);
});
test('Lookup is only advertised for challan choices', () => {
  assert.equal((html.match(/data-lookup="true"/g)||[]).length,7);
  assert.equal((html.match(/data-lookup="false"/g)||[]).length,16);
  assert.match(js,/find\('#lookup'\)\.hidden = !selection\.lookup/);
});

test('Vehicle services stay on LawBull and use the existing request flow', () => {
  const site = readFileSync('index.html', 'utf8');
  const guide = readFileSync('services/vehicle-challan-assistance/index.html', 'utf8');
  assert.match(site, /href="\/challan\/\?service=\$\{encodeURIComponent\(serviceCode\)\}"/);
  for (const code of ['contest','veh-rc-transfer','veh-insurance','veh-consult']) {
    assert.ok(site.includes('href="/challan/?service=' + code + '"'), code);
  }
  assert.match(site, /href="\/challan\/\?service=\$\{sid\}"/);
  assert.doesNotMatch(guide, /href="https:\/\/wa\.me\//);
  assert.doesNotMatch(guide, /href="\/#\/checkout\/egov-challan"/);
  assert.match(guide, /href="\/challan\/\?service=pay"/);
  assert.match(html, /src="\/assets\/vendor\/supabase-js-2\.120\.0\.js"/);
  assert.doesNotMatch(html, /cdn\.jsdelivr\.net/);
});

test('Lookup-first layout keeps all services below the request form', () => {
  assert.ok(html.indexOf('id="request"') < html.indexOf('id="vehicle-services"'));
  assert.ok(html.indexOf('id="lookup"') < html.indexOf('id="vehicle-services"'));
  assert.match(html, /class="wrap hero-layout"/);
  assert.match(html, /href="#request"/);
  assert.match(html, /class="journey-section"/);
  assert.match(html, /class="faq-section"/);
  assert.match(html, /class="mobile-action"/);
  assert.match(html, /src="\/assets\/illustrations\/government\.svg"/);
  assert.doesNotMatch(html, /youtube\.com|<video.*autoplay/i);
});
