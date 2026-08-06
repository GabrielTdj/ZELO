const { chromium } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = 3009;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '../tests/screenshots');

async function isPortOpen(port) {
  const net = require('net');
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

async function main() {
  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  let devServer = null;
  const running = await isPortOpen(PORT);
  if (!running) {
    console.log(`Iniciando servidor Next.js na porta ${PORT}...`);
    devServer = spawn('npx', ['next', 'dev', '-p', String(PORT)], {
      cwd: path.join(__dirname, '..'),
      shell: true,
      stdio: 'ignore'
    });

    // Wait for server to start
    let attempts = 0;
    while (attempts < 30) {
      await new Promise(r => setTimeout(r, 1000));
      if (await isPortOpen(PORT)) {
        console.log(`Servidor ativo na porta ${PORT}!`);
        break;
      }
      attempts++;
    }
  } else {
    console.log(`Servidor já rodando na porta ${PORT}`);
  }

  const browser = await chromium.launch();

  try {
    // Test 1: Desktop Viewport (1280px)
    console.log('Capturando página no viewport Desktop (1280px)...');
    const desktopPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desktopPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await desktopPage.evaluate(() => document.fonts.ready);
    await desktopPage.waitForTimeout(1000);

    const desktopScreenshot = path.join(SCREENSHOT_DIR, 'roi-comparison-desktop-1280.png');
    await desktopPage.screenshot({ path: desktopScreenshot, fullPage: false });
    console.log(`Screenshot Desktop salvo em: ${desktopScreenshot}`);

    // Test 2: Mobile Viewport (375px)
    console.log('Capturando página no viewport Mobile (375px)...');
    const mobilePage = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await mobilePage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await mobilePage.evaluate(() => document.fonts.ready);
    await mobilePage.waitForTimeout(1000);

    const mobileScreenshot = path.join(SCREENSHOT_DIR, 'roi-comparison-mobile-375.png');
    await mobilePage.screenshot({ path: mobileScreenshot, fullPage: false });
    console.log(`Screenshot Mobile salvo em: ${mobileScreenshot}`);

    console.log('Verificação visual Playwright concluída com Sucesso!');
  } finally {
    await browser.close();
    if (devServer) {
      devServer.kill();
    }
  }
}

main().catch(err => {
  console.error('Erro na verificação visual:', err);
  process.exit(1);
});
