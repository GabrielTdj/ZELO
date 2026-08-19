const { chromium } = require('@playwright/test');
const path = require('path');
const { spawn } = require('child_process');

(async () => {
  console.log('Testing favicon setup...');

  let port = 3005;
  let devProcess = null;

  const testPort = async (p) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`http://127.0.0.1:${p}`, { signal: controller.signal });
      clearTimeout(timeout);
      return res.ok || res.status < 500;
    } catch {
      return false;
    }
  };

  const is3005 = await testPort(3005);
  const is3000 = !is3005 && await testPort(3000);
  
  if (is3005) {
    port = 3005;
  } else if (is3000) {
    port = 3000;
  } else {
    console.log('Starting next dev on port 3005...');
    port = 3005;
    devProcess = spawn('npx', ['next', 'dev', '-H', '127.0.0.1', '-p', '3005'], {
      shell: true,
      stdio: 'ignore',
      cwd: path.join(__dirname, '..')
    });
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 1000));
      if (await testPort(3005)) break;
    }
  }

  console.log(`Connected to dev server on port ${port}.`);

  const endpoints = [
    `http://127.0.0.1:${port}/favicon.ico`,
    `http://127.0.0.1:${port}/icon.svg`,
    `http://127.0.0.1:${port}/icon-192.png`,
    `http://127.0.0.1:${port}/icon-512.png`,
    `http://127.0.0.1:${port}/apple-icon.png`,
    `http://127.0.0.1:${port}/apple-touch-icon.png`,
    `http://127.0.0.1:${port}/manifest.json`,
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep);
      const ct = res.headers.get('content-type') || '';
      const size = (await res.arrayBuffer()).byteLength;
      console.log(`[STATUS ${res.status}] ${ep} -> Content-Type: ${ct}, Size: ${size} bytes`);
      if (res.status !== 200 || size === 0) {
        console.error(`❌ FAILED: ${ep} status ${res.status}`);
        process.exit(1);
      }
    } catch (e) {
      console.error(`❌ ERROR fetching ${ep}:`, e.message);
      process.exit(1);
    }
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);

  const iconLinks = await page.$$eval('link[rel*="icon"]', elements => 
    elements.map(el => ({ rel: el.rel, href: el.href, type: el.type, sizes: el.sizes.value }))
  );
  console.log('Detected icon <link> tags in page head:');
  console.log(JSON.stringify(iconLinks, null, 2));

  if (iconLinks.length === 0) {
    console.error('❌ No icon link tags detected!');
    process.exit(1);
  }

  console.log('✅ ALL FAVICON AND URL/TAB LOGO TESTS PASSED PERFECTLY!');

  await browser.close();
  if (devProcess) devProcess.kill();
  process.exit(0);
})();
