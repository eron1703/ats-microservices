const puppeteer = require('puppeteer');

const SERVER_IP = '91.98.159.56';
const ADMIN_UI_PORT = 30082;
const PUBLIC_PORTAL_PORT = 30081;

async function launchApps() {
    console.log('🚀 Launching ATS Applications...\n');

    // Launch Admin UI
    const adminBrowser = await puppeteer.launch({
        headless: false,
        defaultViewport: { width: 1400, height: 900 },
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            `--window-position=0,0`
        ]
    });

    const adminPage = await adminBrowser.newPage();
    await adminPage.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}`, {
        waitUntil: 'networkidle2',
        timeout: 10000
    });
    console.log('✅ Admin UI opened at http://' + SERVER_IP + ':' + ADMIN_UI_PORT);

    // Launch Public Portal
    const publicBrowser = await puppeteer.launch({
        headless: false,
        defaultViewport: { width: 1400, height: 900 },
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            `--window-position=1420,0`
        ]
    });

    const publicPage = await publicBrowser.newPage();
    await publicPage.goto(`http://${SERVER_IP}:${PUBLIC_PORTAL_PORT}`, {
        waitUntil: 'networkidle2',
        timeout: 10000
    });
    console.log('✅ Public Portal opened at http://' + SERVER_IP + ':' + PUBLIC_PORTAL_PORT);

    console.log('\n✅ Both applications launched successfully!');
    console.log('📌 Windows will remain open for interaction');
    console.log('⚠️  Press Ctrl+C to close all browser windows\n');

    // Keep the script running
    await new Promise(() => {});
}

launchApps().catch(error => {
    console.error('❌ Error launching apps:', error);
    process.exit(1);
});
