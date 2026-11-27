const { chromium } = require('./chat-app/frontend/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');

async function generatePDF() {
  console.log('Launching headless Chromium to render presentation slides to PDF...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const htmlPath = path.resolve(__dirname, 'chat-app', 'presentation_pdf.html');
  console.log('Loading HTML template from:', htmlPath);
  
  await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle' });
  
  // Wait a moment for fonts to load
  await page.waitForTimeout(2000);
  
  const outputRoot = path.resolve(__dirname, 'Peerly_Presentation_RRSIMT.pdf');
  const outputChat = path.resolve(__dirname, 'chat-app', 'Peerly_Presentation_RRSIMT.pdf');
  
  console.log('Generating 16:9 widescreen PDF...');
  await page.pdf({
    path: outputRoot,
    width: '1920px',
    height: '1080px',
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 }
  });
  
  fs.copyFileSync(outputRoot, outputChat);
  
  await browser.close();
  console.log('PDF successfully created at:');
  console.log('  1.', outputRoot);
  console.log('  2.', outputChat);
  
  const stats = fs.statSync(outputRoot);
  console.log('File size:', (stats.size / 1024).toFixed(2), 'KB');
}

generatePDF().catch(err => {
  console.error('Error generating PDF:', err);
  process.exit(1);
});
