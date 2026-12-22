import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome', args:['--no-sandbox'] });
for (const [name,w,h] of [['desktop1280',1280,900],['mobile390',390,844]]) {
  const page = await browser.newPage({ viewport:{width:w,height:h} });
  await page.goto('http://localhost:4173/',{waitUntil:'networkidle'});
  const stats = await page.evaluate(async () => {
    const frames=[]; let last=performance.now(); let running=true;
    const loop=t=>{ frames.push(t-last); last=t; if(running) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const H=document.documentElement.scrollHeight-innerHeight;
    const t0=performance.now();
    await new Promise(res=>{
      const step=()=>{ const p=(performance.now()-t0)/3500;
        if(p>=1){scrollTo(0,H);res();return;}
        scrollTo(0,H*p); requestAnimationFrame(step); };
      step();
    });
    await new Promise(r=>setTimeout(r,600)); running=false;
    const f=frames.slice(5).sort((a,b)=>a-b);
    return {frames:f.length, avgMs:+(f.reduce((a,b)=>a+b,0)/f.length).toFixed(2),
      p95Ms:+f[Math.floor(f.length*0.95)].toFixed(2), worstMs:+f[f.length-1].toFixed(1),
      over25ms:f.filter(x=>x>25).length};
  });
  console.log(name, JSON.stringify(stats), '≈', Math.round(1000/stats.avgMs), 'fps avg');
  await page.close();
}
await browser.close();
