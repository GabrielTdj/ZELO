const { chromium } = require('@playwright/test');
const path = require('path');
const { spawn } = require('child_process');

(async () => {
  // Check if dev server is running on 3000, if not start on 3005
  let port = 3000;
  let devProcess = null;

  const testPort = async (p) => {
    try {
      const res = await fetch(`http://127.0.0.1:${p}`);
      return res.ok || res.status < 500;
    } catch {
      return false;
    }
  };

  const is3000Running = await testPort(3000);
  if (!is3000Running) {
    console.log('Starting next dev on port 3005...');
    port = 3005;
    devProcess = spawn('npx', ['next', 'dev', '-p', '3005'], {
      shell: true,
      stdio: 'ignore',
      cwd: path.join(__dirname, '..')
    });
    // Wait for server to boot
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 1000));
      if (await testPort(3005)) break;
    }
  }

  const browser = await chromium.launch({ headless: true });
  
  // Desktop
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({
    content: `
      nextjs-portal, [data-nextjs-toast], #__next-build-watcher, [data-nextjs-dev-overlay] {
        display: none !important;
      }
    `
  });
  await page.waitForTimeout(2000);

  const desktopPath = path.join(__dirname, '..', 'tests', 'screenshots', 'desktop-navbar-audit.png');
  await page.screenshot({ path: desktopPath });
  console.log('Desktop Screenshot saved:', desktopPath);

  // Click Niche 2: Imóveis de Luxo
  const realtyBtn = await page.getByRole('button', { name: 'Imóveis de Luxo' });
  if (realtyBtn) {
    await realtyBtn.click();
    await page.waitForTimeout(600);
    const realtyPath = path.join(__dirname, '..', 'tests', 'screenshots', 'desktop-niche-realty.png');
    await page.screenshot({ path: realtyPath });
    console.log('Realty Niche Screenshot saved:', realtyPath);
  }

  // Click Niche 3: Odontologia Prime
  const dentalBtn = await page.getByRole('button', { name: 'Odontologia Prime' });
  if (dentalBtn) {
    await dentalBtn.click();
    await page.waitForTimeout(600);
    const dentalPath = path.join(__dirname, '..', 'tests', 'screenshots', 'desktop-niche-dental.png');
    await page.screenshot({ path: dentalPath });
    console.log('Dental Niche Screenshot saved:', dentalPath);
  }

  const testimonialsEl = await page.$('#depoimentos');
  if (testimonialsEl) {
    await testimonialsEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    const testPath = path.join(__dirname, '..', 'tests', 'screenshots', 'desktop-testimonials-audit.png');
    await testimonialsEl.screenshot({ path: testPath });
    console.log('Testimonials Screenshot saved:', testPath);
  }

  // Mobile
  const mobileContext = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded' });
  await mobilePage.evaluate(() => document.fonts.ready);
  await mobilePage.addStyleTag({
    content: `
      nextjs-portal, [data-nextjs-toast], #__next-build-watcher, [data-nextjs-dev-overlay] {
        display: none !important;
      }
    `
  });
  await mobilePage.waitForTimeout(2000);

  const mobilePath = path.join(__dirname, '..', 'tests', 'screenshots', 'mobile-navbar-audit.png');
  await mobilePage.screenshot({ path: mobilePath });
  console.log('Mobile Screenshot saved:', mobilePath);

  await browser.close();
  if (devProcess) {
    devProcess.kill();
  }
})();
