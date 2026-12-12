'use strict';
// SEO guard: every page listed in sitemap.xml must stay crawlable by search
// engines. A sign-in gate that redirects or hides content on these pages made
// Google record them as "Page with redirect" (Dec 2026), so fail fast here.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const ORIGIN='https://www.lawbull.in';
function fileFor(url){
  const p=new URL(url).pathname;
  return path.join('.',p.endsWith('/')?p+'index.html':p);
}
test('sitemap lists pages on the canonical host',()=>{
  assert.ok(urls.length>0);
  for(const u of urls)assert.ok(u.startsWith(ORIGIN+'/'),u);
});
for(const url of urls){
  const pathname=new URL(url).pathname;
  test('crawlable: '+pathname,()=>{
    const file=fileFor(url);
    assert.ok(fs.existsSync(file),'missing file for sitemap URL: '+file);
    const html=fs.readFileSync(file,'utf8');
    const canon=html.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canon,'no canonical tag');
    assert.equal(canon[1],url,'canonical must point to the page itself');
    assert.doesNotMatch(html,/<meta name="robots" content="[^"]*noindex/i,'page is noindex');
    for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(m[1]);
    if(pathname==='/')return; // the SPA shell has user-triggered navigation
    const inline=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
    assert.doesNotMatch(inline,/location\.replace\(|location\.href\s*=|window\.location\s*=/,'inline script redirects visitors');
    assert.doesNotMatch(html,/body\{[^}]*visibility:\s*hidden/,'page hides its body');
    assert.doesNotMatch(html,/lb-service-auth-check|static-service-auth-gate/,'old service sign-in gate is back');
  });
}
test('site-wide sign-in card never redirects or hides page content',()=>{
  const gate=fs.readFileSync('assets/js/lb-gate.js','utf8');
  assert.doesNotMatch(gate,/location\.replace\(|location\.href\s*=|window\.location\s*=|location\.assign\(/,'lb-gate.js must not navigate away from the page');
  assert.doesNotMatch(gate,/visibility\s*:\s*hidden/,'lb-gate.js must not hide the page');
});
