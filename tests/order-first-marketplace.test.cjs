'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('index.html','utf8');
test('order-first homepage and service directory display interactive market',()=>{
 assert.match(src,/\$\{lbMarketHtml\(\)\}/);
 assert.match(src,/id="lb-market-search"/);
 assert.match(src,/data-market-filter/);
 assert.match(src,/href="#\/checkout\/\$\{encodeURIComponent\(s.id\)\}"/);
 assert.match(src,/href="#\/checkout">Place an order/);
});
test('responsive and accessible service marketplace',()=>{
 assert.match(src,/\.lb-market-grid\{display:grid/);
 assert.match(src,/@media\(max-width:620px\)/);
 assert.match(src,/\.lb-market-grid\{grid-template-columns:1fr\}/);
 assert.match(src,/aria-pressed/);
 assert.match(src,/aria-label="Search services"/);
});
test('current server catalogue controls price display',()=>{
 const snippet=src.slice(src.indexOf('function lbMarketRefresh(){'),src.indexOf('document.addEventListener(\'click\'',src.indexOf('function lbMarketRefresh(){')));
 assert.match(snippet,/LB_CATALOG\.services\.find/);
 assert.match(snippet,/lbMoney\(c\.price\)/);
 assert.match(snippet,/c\.online_checkout/);
 assert.match(src,/lbMarketRefresh\(\);/);
});
test('bank checkout does not request payment proof before valid details',()=>{
 assert.match(src,/const hasPaymentDetails=Boolean\(b\.upi_id\|\|\(b\.account_number&&b\.ifsc\)\)/);
 assert.match(src,/if\(!hasPaymentDetails\)return;/);
 assert.match(src,/Your LawBull order has been placed/);
 assert.match(src,/Do not transfer funds to an unverified account/);
});
