import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
mkdirSync('tests/screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  ok ? pass++ : fail++;
};

/* --- viewport sweep: no page-level horizontal overflow --- */
for (const w of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(BASE, { waitUntil: 'load' });
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth, iw: innerWidth,
  }));
  check(`no horizontal overflow @${w}px`, m.sw <= m.iw, `scrollWidth=${m.sw}`);
  await page.close();
}

/* --- desktop behaviour --- */
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto(BASE, { waitUntil: 'networkidle' });

check('title', (await page.title()).includes('Chinmay Mandawat'));
for (const id of ['hero', 'about', 'skills', 'services', 'projects', 'contact']) {
  check(`section #${id} exists`, await page.locator(`#${id}`).count() === 1);
}
check('5 experience entries', await page.locator('#exp-track article').count() === 5);
check('4 skill cards', await page.locator('#skills .grid > div').count() >= 4);
check('5 services', await page.locator('#services .divide-y > div').count() === 5);
check('4 project cards', await page.locator('.branding-expand-card').count() === 4);

/* nav anchor */
await page.click('header nav a[href="#projects"]');
await page.waitForTimeout(900);
check('nav scrolls to projects', await page.evaluate(() => scrollY > 1000), 'scrollY=' + await page.evaluate(() => Math.round(scrollY)));

/* experience arrows */
await page.evaluate(() => document.getElementById('about').scrollIntoView());
await page.waitForTimeout(500);
const before = await page.evaluate(() => document.getElementById('exp-track').scrollLeft);
await page.click('#exp-next'); await page.waitForTimeout(700);
const after = await page.evaluate(() => document.getElementById('exp-track').scrollLeft);
check('experience next arrow scrolls', after > before, `${before} -> ${Math.round(after)}`);
await page.click('#exp-prev'); await page.waitForTimeout(700);
check('experience prev arrow scrolls back',
  await page.evaluate(() => document.getElementById('exp-track').scrollLeft) < after);

/* expand all x4 */
const expandBtns = page.locator('.toggle-expand-btn');
check('4 EXPAND ALL buttons', await expandBtns.count() === 4);
for (let i = 0; i < 4; i++) {
  const btn = expandBtns.nth(i);
  await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(350);
  await btn.click(); await page.waitForTimeout(1050);
  const label = (await btn.textContent()).trim();
  const h = await btn.evaluate(b => b.closest('.branding-expand-card')
    .querySelector('.branding-extra-grid').getBoundingClientRect().height);
  check(`project ${i + 1} expands (SHOW LESS, gallery ${Math.round(h)}px)`, label === 'SHOW LESS' && h > 60);
  await btn.click(); await page.waitForTimeout(1050);
  check(`project ${i + 1} collapses`, (await btn.textContent()).trim() === 'EXPAND ALL');
}

/* modals x4 + escape + outside click */
for (const key of ['dell', 'branding', 'uiux', 'haven']) {
  const btn = page.locator(`#projects .open-project-btn[data-project="${key}"]`).first();
  await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await btn.click(); await page.waitForTimeout(350);
  const open = await page.evaluate(() => document.getElementById('project-modal').open);
  const title = await page.textContent('#pm-title');
  const imgOk = await page.evaluate(() => {
    const i = document.getElementById('pm-image'); return i.complete && i.naturalWidth > 0;
  });
  check(`modal ${key} opens with image`, open && imgOk, title.trim());
  await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  check(`modal ${key} closes on Escape`,
    await page.evaluate(() => !document.getElementById('project-modal').open));
}
const dellBtn = page.locator('#projects .open-project-btn[data-project="dell"]').first();
await dellBtn.scrollIntoViewIfNeeded(); await dellBtn.click(); await page.waitForTimeout(350);
await page.mouse.click(30, 30); await page.waitForTimeout(300);
check('modal closes on outside click',
  await page.evaluate(() => !document.getElementById('project-modal').open));
await dellBtn.click(); await page.waitForTimeout(350);
await page.click('#pm-close'); await page.waitForTimeout(250);
check('modal close button works',
  await page.evaluate(() => !document.getElementById('project-modal').open));

/* links */
const hrefs = await page.evaluate(() => [...document.querySelectorAll('a')].map(a => a.href));
check('WhatsApp link', hrefs.some(h => h.includes('wa.me/919588812921')));
check('email link', hrefs.some(h => h.startsWith('mailto:chinmaymandawat25@gmail.com')));
check('Behance link', hrefs.some(h => h.includes('behance.net/chinmaymandawat25')));
check('LinkedIn link', hrefs.some(h => h.includes('linkedin.com/in/chinmay-mandawat')));
check('no broken local links', !hrefs.some(h => h.includes('dell-brochure-case-study')));

/* images all load after scrolling through */
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    scrollTo(0, y); await new Promise(r => setTimeout(r, 120));
  }
  scrollTo(0, 0);
});
await page.waitForTimeout(1200);
const broken = await page.evaluate(() =>
  [...document.images].filter(i => !i.complete || i.naturalWidth === 0)
    .map(i => i.getAttribute('src')));
check('all images load', broken.length === 0, broken.join(', '));
check('no console errors (desktop)', errors.length === 0, errors.join(' | '));

/* lightbox: every project image clickable, high-res expand */
check('27 zoomable images (19 project + 8 featured)',
  await page.locator('img.zoomable').count() === 27);
const firstImg = page.locator('.branding-expand-card').first().locator('img').first();
await firstImg.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
await firstImg.click(); await page.waitForTimeout(700);
const lb = await page.evaluate(() => ({
  open: document.getElementById('lightbox').open,
  natural: document.getElementById('lb-image').naturalWidth,
  count: document.getElementById('lb-count').textContent,
}));
check('image click opens high-res lightbox', lb.open && lb.natural >= 1600, JSON.stringify(lb));
await page.click('#lb-next'); await page.waitForTimeout(500);
check('lightbox next works',
  (await page.textContent('#lb-count')).trim() === '2 / 6');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
check('lightbox closes on Escape',
  await page.evaluate(() => !document.getElementById('lightbox').open));


/* lightbox has no duplicate images in 02 */
const card2Img = page.locator('.branding-expand-card').nth(1).locator('img').first();
await card2Img.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
await card2Img.click(); await page.waitForTimeout(600);
const seenSrcs = [];
for (let i = 0; i < 3; i++) {
  seenSrcs.push(await page.evaluate(() =>
    document.getElementById('lb-image').getAttribute('src')));
  await page.click('#lb-next'); await page.waitForTimeout(450);
}
check('02 lightbox cycles 3 unique images, no duplicates',
  new Set(seenSrcs).size === 3 &&
  (await page.textContent('#lb-count')).trim() === '1 / 3',
  seenSrcs.join(', '));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

await page.screenshot({ path: 'tests/screenshots/desktop-1280-top.png' });
await page.evaluate(() => document.getElementById('projects').scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: 'tests/screenshots/desktop-1280-projects.png' });
await page.close();


/* --- mobile behaviour --- */
const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const mErrors = [];
mob.on('pageerror', e => mErrors.push(String(e)));
await mob.goto(BASE, { waitUntil: 'networkidle' });
check('mobile hamburger visible', await mob.locator('#mobile-menu-toggle').isVisible());
await mob.tap('#mobile-menu-toggle'); await mob.waitForTimeout(300);
check('mobile menu opens', await mob.locator('#mobile-nav-drawer').isVisible());
await mob.tap('.mobile-nav-link[href="#services"]'); await mob.waitForTimeout(900);
check('mobile menu closes after selecting section',
  !(await mob.locator('#mobile-nav-drawer').isVisible()));
check('mobile scrolled to services', await mob.evaluate(() => scrollY > 500));

/* form validation + honest mailto fallback */
await mob.evaluate(() => document.getElementById('contact').scrollIntoView());
await mob.waitForTimeout(600);
await mob.tap('#visitor-inquiry-form button[type="submit"]'); await mob.waitForTimeout(300);
let status = await mob.textContent('#inq-form-status');
check('empty form shows validation message', /name|email|brief/i.test(status), status.trim());
check('no fake success on invalid form',
  !(await mob.locator('#visitor-inquiry-success').isVisible()));
await mob.fill('#inq-name', 'Test Visitor');
await mob.fill('#inq-email', 'test@example.com');
await mob.fill('#inq-brief', 'A new brand identity project.');
await mob.tap('#visitor-inquiry-form button[type="submit"]'); await mob.waitForTimeout(500);
status = await mob.textContent('#inq-form-status');
check('valid form uses mailto fallback with honest message', /email app/i.test(status), status.trim().slice(0, 80));
check('no fake INQUIRY RECEIVED without endpoint',
  !(await mob.locator('#visitor-inquiry-success').isVisible()));
check('no page errors (mobile)', mErrors.length === 0, mErrors.join(' | '));

await mob.evaluate(() => scrollTo(0, 0)); await mob.waitForTimeout(500);
await mob.screenshot({ path: 'tests/screenshots/mobile-390-top.png' });
await mob.evaluate(() => document.getElementById('skills').scrollIntoView());
await mob.waitForTimeout(600);
await mob.screenshot({ path: 'tests/screenshots/mobile-390-skills.png' });
await mob.close();

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
