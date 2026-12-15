import { chromium, request } from '@playwright/test';
import fs from 'node:fs';
const root = 'client/verification/.runtime';
const mode = process.argv[2] || 'before';
const upstream = await request.newContext({ baseURL: 'https://aeternus-energy-management-production.up.railway.app', extraHTTPHeaders: { 'X-Requested-With': 'XMLHttpRequest' } });
const response = await upstream.post('/api/v1/auth/login', { data: { email: process.env.REVIEW_EMAIL, password: process.env.REVIEW_PASSWORD } });
if (!response.ok()) throw Error(`Review login failed ${response.status()}`);
const browser = await chromium.launch({channel:'chrome'});
const context = await browser.newContext({ viewport:{width:1440,height:1000} });
let authenticated = false;
const errors=[];
const cacheFile=`${root}/read-cache.json`;
const cache=fs.existsSync(cacheFile)?JSON.parse(fs.readFileSync(cacheFile,'utf8')):{};
let pending=0;
await context.route('**/api/v1/**', async route => {
  const url = new URL(route.request().url());
  if (url.pathname.endsWith('/auth/me') && !authenticated) return route.fulfill({status:401,json:{error:{message:'Unauthenticated'}}});
  if (route.request().method() !== 'GET') return route.fulfill({status:403,json:{error:{message:'Read-only review session'}}});
  const key=url.pathname+url.search;
  pending++;
  try {
    if (!cache[key]) {
      const r=await upstream.get(key);
      cache[key]={status:r.status(),contentType:r.headers()['content-type'] || 'application/json',body:await r.text()};
      fs.writeFileSync(cacheFile,JSON.stringify(cache));
    }
    await route.fulfill(cache[key]);
  } finally { pending--; }
});
const page=await context.newPage();
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5180/login');
await page.getByLabel('Email address').waitFor();
await page.screenshot({path:`${root}/${mode}-login.png`,fullPage:true});
authenticated=true;
const plants=await upstream.get('/api/v1/plants?limit=10');
const id=(await plants.json()).data[0].id;
const pages={dashboard:'/dashboard',plants:'/plants',overview:`/plants/${id}`,performance:'/performance',assets:'/assets',alerts:'/alerts'};
for(const [name,path] of Object.entries(pages)) {
 await page.goto('http://127.0.0.1:5180'+path);
 await page.locator('main h1').waitFor({timeout:60000});
 await page.waitForTimeout(300);
 while(pending) await page.waitForTimeout(200);
 await page.waitForTimeout(900);
 await page.screenshot({path:`${root}/${mode}-${name}.png`,fullPage:true});
 console.log(name,await page.locator('main h1').innerText());
}
if (mode === 'after') {
  Object.assign(pages,{consumption:'/consumption',sites:'/sites',users:'/users',reports:'/reports',settings:'/settings',help:'/help',maintenance:`/plants/${id}?tab=maintenance`,plantAssets:`/plants/${id}?tab=assets`,plantPerformance:`/plants/${id}?tab=performance`,plantAlerts:`/plants/${id}?tab=alerts`});
  const overflow=[];
  for(const width of [1920,1440,1366,1280,1024,768,390]) {
    await page.setViewportSize({width,height:1000});
    for(const [name,path] of Object.entries(pages)) {
      await page.goto('http://127.0.0.1:5180'+path);
      await page.locator('main h1').waitFor({timeout:60000});
      await page.waitForTimeout(250);
      while(pending) await page.waitForTimeout(200);
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) overflow.push({width,name});
      if(width===390 || width===1440) await page.screenshot({path:`${root}/after-${name}-${width}.png`,fullPage:true});
    }
    console.log('Verified width',width);
  }
  fs.writeFileSync(`${root}/layout-results.json`,JSON.stringify({errors,overflow},null,2));
  console.log(JSON.stringify({errors,overflow}));
} else console.log(JSON.stringify({errors}));
await browser.close(); await upstream.dispose();
