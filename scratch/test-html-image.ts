// Test script for HTML to PNG rendering using Puppeteer
// Run with: npx tsx scratch/test-html-image.ts

import puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

async function testHtmlToImage() {
  console.log('--- STARTING HTML-TO-IMAGE RENDER TEST ---');

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&family=Plus+Jakarta+Sans:wght@400;500;700&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      width: 1080px;
      height: 1080px;
      background: radial-gradient(circle at 10% 20%, #0f172a 0%, #020617 90%);
      color: #f8fafc;
      font-family: 'Outfit', sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 90px;
      position: relative;
      overflow: hidden;
    }
    body::before {
      content: '';
      position: absolute;
      width: 600px;
      height: 600px;
      top: -150px;
      right: -150px;
      background: #ec4899;
      filter: blur(160px);
      opacity: 0.15;
      border-radius: 50%;
      pointer-events: none;
      z-index: 1;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 26px;
      font-weight: 500;
      color: #94a3b8;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 24px;
      z-index: 2;
    }
    .header .brand-name {
      text-transform: uppercase;
      letter-spacing: 2px;
      font-weight: 700;
      background: linear-gradient(135deg, #ffffff 0%, #ec4899 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .content-box {
      flex-grow: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      margin: 60px 0;
      z-index: 2;
    }
    .title {
      font-size: 64px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 36px;
      letter-spacing: -1.5px;
    }
    .title span {
      color: #ec4899;
    }
    .body-text {
      font-size: 34px;
      font-weight: 400;
      line-height: 1.6;
      color: #cbd5e1;
    }
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 24px;
      color: #64748b;
      z-index: 2;
    }
    .footer .page-number {
      font-weight: 700;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 8px 18px;
      border-radius: 30px;
      backdrop-filter: blur(10px);
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand-name">Clinica Viva</div>
    <div>Marketing Automático</div>
  </div>
  <div class="content-box">
    <div class="title">Como ter uma <span>pele perfeita</span> no inverno</div>
    <div class="body-text">Manter a hidratação diária com produtos específicos evita descamação e ressecamento profundo.</div>
  </div>
  <div class="footer">
    <div>👉 Arraste para o lado</div>
    <div class="page-number">1/5</div>
  </div>
</body>
</html>
  `;

  try {
    console.log('1. Launching Headless Puppeteer Browser...');
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1080 });
    
    console.log('2. Setting HTML Content...');
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

    console.log('3. Capturing Screenshot...');
    const buffer = await page.screenshot({ type: 'png' });
    await browser.close();

    const outputDir = path.join(__dirname, '../scratch');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'test-slide.png');
    fs.writeFileSync(outputPath, buffer);

    console.log(`✅ Success! Rendered PNG saved to: ${outputPath}`);
  } catch (error) {
    console.error('❌ Rendering failed:', error);
  }

  console.log('\n--- HTML-TO-IMAGE RENDER TEST COMPLETED ---');
}

testHtmlToImage().catch(console.error);
