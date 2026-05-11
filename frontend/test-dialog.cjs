const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  
  console.log('Navigating to transactions...');
  await page.goto('http://localhost:3000/transactions', { waitUntil: 'networkidle' });
  
  // Click "记一笔" button
  const addBtn = page.locator('button').filter({ hasText: /记一笔/ }).first();
  await addBtn.click();
  await page.waitForTimeout(1000);
  
  // Get dialog info
  const dialog = await page.locator('[role="dialog"]').first();
  const isVisible = await dialog.isVisible();
  console.log('Dialog visible:', isVisible);
  
  // Get overlay info
  const overlay = await page.locator('[data-state="open"]').first();
  const overlayHtml = await overlay.evaluate(el => {
    const style = window.getComputedStyle(el);
    return {
      tag: el.tagName,
      class: el.className,
      background: style.background,
      opacity: style.opacity,
      zIndex: style.zIndex,
      position: style.position
    };
  });
  console.log('Overlay info:', JSON.stringify(overlayHtml, null, 2));
  
  // Get all fixed positioned elements
  const fixedElements = await page.evaluate(() => {
    const els = document.querySelectorAll('*');
    const result = [];
    els.forEach(el => {
      const style = window.getComputedStyle(el);
      if (style.position === 'fixed' || style.position === 'absolute') {
        result.push({
          tag: el.tagName,
          class: el.className.substring(0, 100),
          background: style.background,
          opacity: style.opacity,
          zIndex: style.zIndex
        });
      }
    });
    return result;
  });
  console.log('\nFixed/Absolute elements:', JSON.stringify(fixedElements.slice(0, 5), null, 2));
  
  await browser.close();
  console.log('\nDone');
})();
