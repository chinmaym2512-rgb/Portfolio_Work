import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome', args:['--no-sandbox'] });
const page = await browser.newPage({ viewport:{width:1280,height:900} });
const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
await page.goto('http://localhost:4173/',{waitUntil:'networkidle'});
const counts = await page.evaluate(()=>({
  zoomable: document.querySelectorAll('img.zoomable').length,
  project: document.querySelectorAll('#projects img.zoomable').length,
  marquee: document.querySelectorAll('[data-marquee] img.zoomable').length,
}));
console.log(counts);
// expand project 3 then click an extra gallery image
const cards = page.locator('.branding-expand-card');
await cards.nth(2).locator('.toggle-expand-btn').scrollIntoViewIfNeeded();
await cards.nth(2).locator('.toggle-expand-btn').click();
await page.waitForTimeout(1100);
const extra = cards.nth(2).locator('.branding-extra-grid img').first();
await extra.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
await extra.click(); await page.waitForTimeout(800);
console.log('lightbox', await page.evaluate(()=>({
  open: document.getElementById('lightbox').open,
  src: document.getElementById('lb-image').getAttribute('src'),
  natural: document.getElementById('lb-image').naturalWidth,
  caption: document.getElementById('lb-caption').textContent,
  project: document.getElementById('lb-project').textContent,
  count: document.getElementById('lb-count').textContent,
})));
await page.screenshot({path:'/tmp/lightbox.png'});
await page.click('#lb-next'); await page.waitForTimeout(600);
console.log('after next', await page.evaluate(()=>document.getElementById('lb-count').textContent + ' ' + document.getElementById('lb-caption').textContent));
await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(400);
console.log('after ArrowLeft', await page.evaluate(()=>document.getElementById('lb-count').textContent));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
console.log('closed on Escape', await page.evaluate(()=>!document.getElementById('lightbox').open));
// Dell main image click opens lightbox, not modal
const dellImg = cards.nth(0).locator('img').first();
await dellImg.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
await dellImg.click(); await page.waitForTimeout(700);
console.log('dell img', await page.evaluate(()=>({
  lightbox: document.getElementById('lightbox').open,
  modal: document.getElementById('project-modal').open,
  caption: document.getElementById('lb-caption').textContent,
  count: document.getElementById('lb-count').textContent,
})));
await page.mouse.click(20,20); await page.waitForTimeout(300);
console.log('closed on outside click', await page.evaluate(()=>!document.getElementById('lightbox').open));
console.log('errors', errors);
await browser.close();
