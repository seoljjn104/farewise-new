const { chromium } = require('C:/Users/shane/AppData/Local/npm-cache/_npx/da7caeae9db9c589/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/shane/AppData/Local/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-win64/chrome-headless-shell.exe' });
  const p = await b.newPage({ viewport:{width:1280,height:900} });
  await p.goto('https://sites.google.com/view/cebubusspotters/cbs-virtual-library/cebu-jeepney-route-guide/cebu-city-jeepney-routes?authuser=0', { waitUntil:'networkidle', timeout:60000 });
  await p.waitForTimeout(2000);
  const text = await p.evaluate(() => document.body.innerText);
  console.log('===CEBU===');
  console.log(text.slice(0,20000));
  await b.close();
})().catch(e=>{ console.error(e.message); process.exit(1); });
