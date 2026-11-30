const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Capture console logs
  page.on('console', msg => console.log(`CONSOLE [${msg.type()}]: ${msg.text()}`));
  page.on('pageerror', err => console.log(`PAGE ERROR: ${err.message}`));

  // Capture ALL network responses
  page.on('response', response => {
    if (response.url().includes('/api/')) {
      console.log(`NETWORK: ${response.url()} - ${response.status()}`);
    }
  });
  page.on('request', request => {
    if (request.url().includes('/api/')) {
      console.log(`REQUEST: ${request.method()} ${request.url()}`);
    }
  });

  console.log('=== Direct API login + set localStorage + RELOAD ===');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);

  // Login via API directly and set localStorage
  await page.evaluate(async () => {
    const response = await fetch('http://localhost:3002/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'lucas.andrade@gmail.com', senha: 'Corte@2026' })
    });
    const data = await response.json();
    console.log('API Login response:', data);
    if (data.token) {
      localStorage.setItem('cr_token', data.token);
      // Also set the user data exactly as useAuth expects
      localStorage.setItem('corte-rapido-usuario', JSON.stringify({
        papel: 'cliente',
        email: 'lucas.andrade@gmail.com',
        estabelecimentoId: undefined,
        nome: 'Lucas Andrade',
        id: '7af928ab-ec62-11f1-a64e-02509fabc8d4',
        senha: '',
        confirmado: true,
        lembretesWhatsapp: true,
        seguindo: [],
        inspiracõesSalvas: []
      }));
      localStorage.setItem('corte-rapido-token', data.token);
      console.log('localStorage set');
    }
  });

  await page.waitForTimeout(2000);

  // RELOAD the page to trigger useAuth initialization
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(5000);

  // Check localStorage
  const token = await page.evaluate(() => localStorage.getItem('cr_token'));
  const usuario = await page.evaluate(() => localStorage.getItem('corte-rapido-usuario'));
  console.log(`Token in localStorage: ${token ? 'YES' : 'NO'}`);
  console.log(`Usuario in localStorage: ${usuario ? 'YES' : 'NO'}`);

  // Check if useAuth was called
  const useAuthCalled = await page.evaluate(() => window.__USE_AUTH_CALLED__);
  const loginRendered = await page.evaluate(() => window.__LOGIN_RENDERED__);
  console.log(`useAuth hook called: ${useAuthCalled ? 'YES' : 'NO'}`);
  console.log(`Login component rendered: ${loginRendered ? 'YES' : 'NO'}`);

  // Check if we're on feed now
  const afterLoginUrl = page.url();
  console.log(`After reload URL: ${afterLoginUrl}`);

  // Wait a bit more for auth to initialize and check again
  await page.waitForTimeout(3000);
  const afterWaitUrl = page.url();
  console.log(`After wait URL: ${afterWaitUrl}`);

  console.log('\n=== Testing Feed page (/) ===');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 30000 });
  console.log('After goto / URL:', page.url());
  await page.waitForTimeout(5000);

  // Check for feed cards
  const feedCards = await page.locator('[data-testid^="feed-publicacao-"]').count();
  console.log(`Feed cards found: ${feedCards}`);

  // Check for empty state
  const emptyState = await page.locator('[data-testid="feed-vazio"]').count();
  console.log(`Feed empty state: ${emptyState > 0 ? 'YES' : 'NO'}`);

  // Check for skeleton
  const skeletons = await page.locator('[data-testid="feed-skeleton"]').count();
  console.log(`Feed skeletons: ${skeletons}`);

  // Get page content
  const bodyText = await page.locator('body').textContent();
  console.log(`Feed page text preview: ${bodyText?.substring(0, 500)}`);

  // Take screenshot
  await page.screenshot({ path: 'feed-screenshot.png', fullPage: true });
  console.log('Feed screenshot saved');

  console.log('\n=== Testing Explorar page (/explorar) ===');
  await page.goto('http://localhost:3000/explorar', { waitUntil: 'networkidle', timeout: 30000 });
  console.log('After goto /explorar URL:', page.url());
  await page.waitForTimeout(5000);

  // Check for estabelecimento cards
  const explorarCards = await page.locator('[data-testid^="explorar-card-"]').count();
  console.log(`Explorar cards found: ${explorarCards}`);

  // Check for empty state
  const explorarEmpty = await page.locator('[data-testid="explorar-vazio"]').count();
  console.log(`Explorar empty state: ${explorarEmpty > 0 ? 'YES' : 'NO'}`);

  // Check for skeletons
  const explorarSkeletons = await page.locator('[data-testid^="explorar-skeleton-"]').count();
  console.log(`Explorar skeletons: ${explorarSkeletons}`);

  // Get page content
  const explorarBodyText = await page.locator('body').textContent();
  console.log(`Explorar page text preview: ${explorarBodyText?.substring(0, 500)}`);

  // Take screenshot
  await page.screenshot({ path: 'explorar-screenshot.png', fullPage: true });
  console.log('Explorar screenshot saved');

  await browser.close();
  console.log('\nVisual test completed!');
})();