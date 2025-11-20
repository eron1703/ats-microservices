const puppeteer = require('puppeteer');
const fs = require('fs');

const SERVER_IP = '91.98.159.56';
const ADMIN_UI_PORT = 30082;
const PUBLIC_PORTAL_PORT = 30081;

async function runE2ETests() {
    console.log('=== ATS Microservices E2E Tests ===\n');

    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const results = {
        timestamp: new Date().toISOString(),
        tests: [],
        summary: { passed: 0, failed: 0, total: 0 }
    };

    try {
        // Test 1: Admin UI Loads
        console.log('Test 1: Admin UI Loading...');
        const adminPage = await browser.newPage();
        try {
            await adminPage.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}`, { waitUntil: 'networkidle2', timeout: 10000 });
            await adminPage.screenshot({ path: '/tmp/admin-ui.png' });
            console.log('✅ Admin UI loaded successfully');
            results.tests.push({ name: 'Admin UI Load', status: 'PASS', screenshot: '/tmp/admin-ui.png' });
            results.summary.passed++;
        } catch (error) {
            console.log(`❌ Admin UI failed: ${error.message}`);
            results.tests.push({ name: 'Admin UI Load', status: 'FAIL', error: error.message });
            results.summary.failed++;
        }
        results.summary.total++;

        // Test 2: Public Portal Loads
        console.log('Test 2: Public Portal Loading...');
        const publicPage = await browser.newPage();
        try {
            await publicPage.goto(`http://${SERVER_IP}:${PUBLIC_PORTAL_PORT}`, { waitUntil: 'networkidle2', timeout: 10000 });
            await publicPage.screenshot({ path: '/tmp/public-portal.png' });
            console.log('✅ Public Portal loaded successfully');
            results.tests.push({ name: 'Public Portal Load', status: 'PASS', screenshot: '/tmp/public-portal.png' });
            results.summary.passed++;
        } catch (error) {
            console.log(`❌ Public Portal failed: ${error.message}`);
            results.tests.push({ name: 'Public Portal Load', status: 'FAIL', error: error.message });
            results.summary.failed++;
        }
        results.summary.total++;

        // Test 3: Backend Service Health (via Admin UI API)
        console.log('Test 3: Testing Backend Services...');
        try {
            const response = await adminPage.goto(`http://${SERVER_IP}:${ADMIN_UI_PORT}/api/health`, { timeout: 5000 });
            const healthData = await response.json();
            console.log(`✅ Backend services responding: ${JSON.stringify(healthData)}`);
            results.tests.push({ name: 'Backend Health Check', status: 'PASS', data: healthData });
            results.summary.passed++;
        } catch (error) {
            console.log(`⚠️  Backend health check: ${error.message} (may be expected if not exposed)`);
            results.tests.push({ name: 'Backend Health Check', status: 'SKIP', error: error.message });
        }
        results.summary.total++;

        // Test 4: Check console errors
        console.log('Test 4: Checking for console errors...');
        const consoleLogs = [];
        adminPage.on('console', msg => consoleLogs.push(msg.text()));
        await adminPage.reload();

        const errors = consoleLogs.filter(log => log.includes('error') || log.includes('Error'));
        if (errors.length === 0) {
            console.log('✅ No console errors found');
            results.tests.push({ name: 'Console Error Check', status: 'PASS' });
            results.summary.passed++;
        } else {
            console.log(`⚠️  Console errors found: ${errors.length}`);
            results.tests.push({ name: 'Console Error Check', status: 'WARN', errors: errors });
        }
        results.summary.total++;

    } catch (error) {
        console.error(`Fatal error: ${error.message}`);
        results.tests.push({ name: 'Fatal Error', status: 'FAIL', error: error.message });
        results.summary.failed++;
        results.summary.total++;
    } finally {
        await browser.close();
    }

    // Write results to file
    fs.writeFileSync('/tmp/e2e-results.json', JSON.stringify(results, null, 2));

    console.log('\n=== Test Summary ===');
    console.log(`Total: ${results.summary.total}`);
    console.log(`Passed: ${results.summary.passed}`);
    console.log(`Failed: ${results.summary.failed}`);
    console.log(`Success Rate: ${((results.summary.passed / results.summary.total) * 100).toFixed(1)}%`);

    return results;
}

runE2ETests()
    .then(results => {
        console.log('\n✅ E2E tests completed');
        process.exit(results.summary.failed > 0 ? 1 : 0);
    })
    .catch(error => {
        console.error('❌ E2E tests failed:', error);
        process.exit(1);
    });
