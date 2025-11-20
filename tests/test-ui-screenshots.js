const puppeteer = require('puppeteer');

const SERVER_IP = '91.98.159.56';
const ADMIN_UI_PORT = 30082;

(async () => {
  console.log('Capturing UI screenshots...\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1400, height: 900 }
  });

  try {
    const page = await browser.newPage();

    // Screenshot Jobs page
    console.log('Capturing Jobs page...');
    await page.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}/jobs`, {
      waitUntil: 'networkidle0',
      timeout: 15000
    });
    await page.screenshot({ path: '/Volumes/Ben/Development/ats-microservices/tests/screenshots/jobs-page.png', fullPage: true });
    console.log('✅ Jobs page screenshot saved');

    // Screenshot Candidates page
    console.log('\nCapturing Candidates page...');
    await page.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}/candidates`, {
      waitUntil: 'networkidle0',
      timeout: 15000
    });
    await page.screenshot({ path: '/Volumes/Ben/Development/ats-microservices/tests/screenshots/candidates-page.png', fullPage: true });
    console.log('✅ Candidates page screenshot saved');

    // Screenshot Applications page
    console.log('\nCapturing Applications page...');
    await page.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}/applications`, {
      waitUntil: 'networkidle0',
      timeout: 15000
    });
    await page.screenshot({ path: '/Volumes/Ben/Development/ats-microservices/tests/screenshots/applications-page.png', fullPage: true });
    console.log('✅ Applications page screenshot saved');

    console.log('\n========== SCREENSHOTS CAPTURED ==========');
    console.log('View screenshots in tests/screenshots/');
    console.log('==========================================\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
