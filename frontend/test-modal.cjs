const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ 
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  const page = await browser.newPage();
  
  // Set desktop viewport
  await page.setViewportSize({ width: 1280, height: 800 });
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`PAGE ERROR: ${msg.text()}`);
    }
  });
  
  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  
  console.log('Page loaded');
  console.log('Title:', await page.title());
  
  // Navigate directly to transactions page
  console.log('\nNavigating to /transactions...');
  await page.goto('http://localhost:3000/transactions', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  
  // Check for buttons
  const buttons = await page.locator('button').all();
  console.log(`Found ${buttons.length} buttons:`);
  for (const btn of buttons) {
    const text = await btn.textContent();
    console.log(`  - "${text?.trim()}"`);
  }
  
  // Try clicking the first "记一笔" or "+" button
  const addBtn = page.locator('button').filter({ hasText: /记一笔|新增|添加|^[\+➕]$/ }).first();
  if (await addBtn.isVisible()) {
    console.log('\nClicking add button...');
    await addBtn.click();
    await page.waitForTimeout(2000);
    
    // Check for modal/dialog
    const dialogs = await page.locator('[role="dialog"], .modal, .fixed').all();
    console.log(`Found ${dialogs.length} dialogs/overlays`);
    
    const inputs = await page.locator('input').all();
    console.log(`Found ${inputs.length} inputs`);
    for (const input of inputs) {
      const placeholder = await input.getAttribute('placeholder');
      console.log(`  - placeholder: ${placeholder}`);
    }
  }
  
  await browser.close();
  console.log('\nTest completed');
})();
