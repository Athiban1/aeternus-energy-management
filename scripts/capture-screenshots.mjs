import 'dotenv/config';
import {chromium} from '@playwright/test';
import {mkdirSync} from 'node:fs';
mkdirSync('docs/screenshots',{recursive:true});
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL??'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5173/login');
await page.getByLabel('Email address').fill(process.env.DEMO_ADMIN_EMAIL);
await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_ADMIN_PASSWORD);
await page.getByRole('button',{name:'Sign in',exact:true}).click();
await page.getByRole('heading',{name:'Portfolio overview'}).waitFor();
for(const [path,file,heading] of [['/dashboard','dashboard','Portfolio overview'],['/plants','plants','Solar plant list'],['/plants/demo-plant-01','plant-overview','Sunshine Ridge Array'],['/plants/demo-plant-01?tab=assets','plant-assets','Sunshine Ridge Array'],['/performance','performance','Performance & insights']]){
 await page.goto('http://127.0.0.1:5173'+path);await page.getByRole('heading',{name:heading,exact:true}).waitFor();await page.locator('[role="status"]').waitFor({state:'hidden'}).catch(()=>{});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(600);await page.screenshot({path:'docs/screenshots/'+file+'.png',fullPage:true});
}
await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:5173/plants');await page.getByRole('heading',{name:'Solar plant list',exact:true}).waitFor();await page.waitForTimeout(400);await page.screenshot({path:'docs/screenshots/mobile-plants.png',fullPage:true});
console.log(JSON.stringify({screenshots:6,pageErrors:errors}));
await browser.close();
