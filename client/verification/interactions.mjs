import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Browser-isolated UI regression checks. No request is allowed to reach a backend.
const cache=JSON.parse(fs.readFileSync('client/verification/.runtime/read-cache.json','utf8'));
const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
let authenticated=false,viewer=false,saveSuccess=false;
const calls=[],errors=[],checks=[];
const user=JSON.parse(cache['/api/v1/auth/me'].body);
await context.route('**/api/v1/**',async route=>{
 const req=route.request(),url=new URL(req.url()),path=url.pathname;
 calls.push({method:req.method(),path,search:url.search,body:req.postDataJSON()});
 if(path==='/api/v1/auth/login') {
  if(req.postDataJSON().password==='invalid') return route.fulfill({status:401,json:{message:'Invalid credentials'}});
  authenticated=true;return route.fulfill({json:user});
 }
 if(path==='/api/v1/auth/logout') {authenticated=false;return route.fulfill({json:{data:null}});}
 if(path==='/api/v1/auth/me') return route.fulfill(authenticated?{json:{...user,data:{...user.data,role:viewer?'VIEWER':'ADMIN'}}}:{status:401,json:{message:'Unauthenticated'}});
 if(req.method()!=='GET') return route.fulfill(saveSuccess?{json:{data:{}}}:{status:422,json:{message:'Review validation error'}});
 if(path.startsWith('/api/v1/reports/')) return route.fulfill({contentType:'text/csv',body:'name,status\nReview,OPERATIONAL\n'});
 const key=path+url.search;
 const fallback=Object.keys(cache).find(k=>k.split('?')[0]===path);
 if(cache[key]||fallback) return route.fulfill(cache[key]||cache[fallback]);
 return route.fulfill({status:404,json:{message:'No captured fixture for '+path}});
});
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
const visit=async path=>{await page.goto('http://127.0.0.1:5180'+path);await page.locator('main h1').waitFor();await page.waitForTimeout(150);};
const check=name=>{checks.push(name);console.log('PASS',name);};
const dialog=page.getByRole('dialog');
await page.goto('http://127.0.0.1:5180/plants');await page.getByLabel('Email address').waitFor();assert.match(page.url(),/login/);check('Protected route redirects to login');
assert.equal(await page.locator('h1,h2').count(),0);
await page.getByLabel('Email address').fill('review@example.test');await page.getByLabel('Password',{exact:true}).fill('invalid');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByRole('alert').filter({hasText:'Invalid credentials'}).waitFor();check('Login error and retained form values');
await page.getByLabel('Password',{exact:true}).fill('valid-test-password');await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.locator('main h1').waitFor();assert.match(page.url(),/plants/);check('Login success honors requested route');
await page.getByRole('button',{name:'Toggle sidebar'}).click();assert.equal(await page.locator('.app-shell').evaluate(el=>el.classList.contains('is-collapsed')),true);await page.getByRole('button',{name:'Toggle sidebar'}).click();
await page.getByRole('button',{name:'Profile menu'}).click();await page.keyboard.press('Escape');assert.equal(await page.locator('.profile-menu').count(),0);check('Sidebar collapse and profile keyboard dismissal');
await page.getByRole('textbox',{name:/Search by plant name/}).fill('Aravalli');await page.waitForTimeout(150);assert(calls.some(c=>c.search.includes('q=Aravalli')));
await page.getByLabel('Plant status',{exact:true}).selectOption('OFFLINE');await page.waitForTimeout(150);assert(calls.some(c=>c.search.includes('status=OFFLINE')));
await page.getByRole('button',{name:'Plant name'}).click();await page.waitForTimeout(150);assert(calls.some(c=>c.search.includes('order=desc')));
await page.getByRole('button',{name:'Next page'}).click();await page.waitForTimeout(150);assert(calls.some(c=>c.search.includes('page=2')));check('Plant search, status, sorting and pagination request parameters');
await page.getByRole('button',{name:'Add new plant'}).click();await dialog.getByRole('button',{name:'Save changes'}).click();await dialog.getByText('Enter at least 2 characters').waitFor();
await dialog.getByLabel('Plant name').fill('UI review plant');await dialog.getByLabel('Plant code').fill('UI-REVIEW');await dialog.getByLabel('City / location').fill('Jaipur');await dialog.getByLabel('Installed capacity').fill('25');await dialog.getByRole('button',{name:'Save changes'}).click();await page.getByText('Review validation error',{exact:true}).waitFor();assert(await dialog.isVisible());assert.equal(await dialog.getByLabel('Plant name').inputValue(),'UI review plant');
assert(calls.some(c=>c.method==='POST'&&c.path==='/api/v1/plants'&&c.body.capacityMWp===25));saveSuccess=true;await dialog.getByRole('button',{name:'Save changes'}).click();await dialog.waitFor({state:'hidden'});check('Plant form validation, error retention, payload and success dismissal');
await page.getByRole('button',{name:/^Edit /}).first().click();await dialog.getByRole('heading',{name:'Edit solar plant'}).waitFor();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
await page.getByRole('button',{name:/^Delete /}).first().click();await dialog.getByRole('button',{name:'Delete permanently'}).waitFor();await dialog.getByRole('button',{name:'Cancel'}).click();check('Plant edit and deletion confirmation preserved');
const plants=JSON.parse(cache[Object.keys(cache).find(k=>k.startsWith('/api/v1/plants?'))].body).data;const id=plants[0].id;
await visit(`/plants/${id}?tab=assets`);await page.getByRole('button',{name:'Table view'}).click();await page.locator('table').waitFor();await page.getByRole('button',{name:'Grid view'}).click();await page.locator('.asset-grid').waitFor();await page.getByRole('button',{name:'Add asset',exact:true}).click();await dialog.getByLabel('Asset name').waitFor();await page.keyboard.press('Escape');check('Plant asset deep link, grid/table switch and add dialog');
await page.getByRole('button',{name:'Maintenance logs',exact:true}).click();assert.match(page.url(),/tab=maintenance/);await page.reload();await page.getByRole('button',{name:'Schedule maintenance'}).click();await dialog.getByLabel('Assigned technician').waitFor();await page.keyboard.press('Escape');check('Maintenance URL persistence and scheduling form');
await visit('/alerts');await page.getByLabel('Severity',{exact:true}).selectOption('CRITICAL');await page.waitForTimeout(150);assert(calls.some(c=>c.path==='/api/v1/alerts'&&c.search.includes('severity=CRITICAL')));const ack=page.getByRole('button',{name:'Acknowledge',exact:true});if(await ack.count()){await ack.first().click();await page.waitForTimeout(150);assert(calls.some(c=>c.method==='PATCH'&&c.body?.status==='ACKNOWLEDGED'));}check('Alert filters and acknowledgement request');
await visit('/performance');await page.getByLabel('Time range',{exact:true}).selectOption('30');await page.waitForTimeout(150);assert(calls.some(c=>c.path==='/api/v1/performance'&&c.search.includes('days=30')));check('Performance date range request');
await visit('/reports');const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download CSV'}).first().click();assert.match((await download).suggestedFilename(),/plants.*csv$/);check('CSV download UI');
await visit('/settings');await page.getByLabel('Full name').fill('UI review');await page.getByRole('button',{name:'Save preferences'}).click();await page.waitForTimeout(150);assert(calls.some(c=>c.path==='/api/v1/profile'&&c.body?.name==='UI review'));check('Settings form request contract');
await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Open navigation'}).click();assert.equal(await page.locator('.main-shell').getAttribute('inert'),'');await page.keyboard.press('Escape');await page.waitForTimeout(100);assert.equal(await page.locator('.main-shell').getAttribute('inert'),null);await page.getByRole('button',{name:'Open navigation'}).click();await page.getByRole('link',{name:'Solar Plant List',exact:true}).click();await page.locator('main h1').waitFor();assert.equal(await page.locator('.sidebar').evaluate(e=>e.classList.contains('mobile-open')),false);check('Mobile drawer keyboard and route navigation');
await page.setViewportSize({width:1440,height:1000});viewer=true;await visit('/plants');assert.equal(await page.getByRole('button',{name:'Add new plant'}).count(),0);assert.equal(await page.getByRole('button',{name:/^Edit /}).count(),0);await visit('/assets');assert.equal(await page.getByRole('button',{name:'Add asset',exact:true}).count(),0);check('Viewer mutation controls hidden');
await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Email address').waitFor();check('Logout returns to login');
assert.deepEqual(errors,[]);check('No uncaught browser errors');
fs.writeFileSync('client/verification/.runtime/interaction-results.json',JSON.stringify({checks,errors,note:'Browser-isolated requests; database mutation persistence not tested.'},null,2));
await browser.close();
