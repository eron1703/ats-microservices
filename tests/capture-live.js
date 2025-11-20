const puppeteer = require('puppeteer');

async function captureLive() {
    console.log('📸 Capturing live screenshots...\n');
    
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    // Capture Admin UI
    const adminPage = await browser.newPage();
    await adminPage.setViewport({ width: 1400, height: 900 });
    await adminPage.goto('http://91.98.159.56:30082', { 
        waitUntil: 'networkidle2',
        timeout: 10000 
    });
    await adminPage.screenshot({ 
        path: '/tmp/admin-ui-live.png',
        fullPage: false
    });
    console.log('✅ Admin UI screenshot: /tmp/admin-ui-live.png');

    // Capture Public Portal
    const publicPage = await browser.newPage();
    await publicPage.setViewport({ width: 1400, height: 900 });
    await publicPage.goto('http://91.98.159.56:30081', { 
        waitUntil: 'networkidle2',
        timeout: 10000 
    });
    await publicPage.screenshot({ 
        path: '/tmp/public-portal-live.png',
        fullPage: false
    });
    console.log('✅ Public Portal screenshot: /tmp/public-portal-live.png');

    await browser.close();
    console.log('\n✅ Live screenshots captured successfully');
}

captureLive().catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
});
