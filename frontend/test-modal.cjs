const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ 
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text());
  });
  
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  try {
    await page.goto('http://localhost:3000/transactions', { waitUntil: 'networkidle', timeout: 15000 });
    console.log('Page loaded');
    
    const title = await page.title();
    console.log('Title:', title);
    
    const addBtn = await page.$('button:has-text("记一笔")');
    if (addBtn) {
      console.log('Found add button, clicking...');
      await addBtn.click();
      await page.waitForTimeout(1500);
      
      const modal = await page.$('text=记一笔');
      console.log('Modal visible:', !!modal);
    } else {
      console.log('Add button not found');
    }
    
    const body = await page.textContent('body');
    console.log('Body preview:', body.substring(0, 800));
    
  } catch (err) {
    console.log('Error:', err.message);
  }
  
  await browser.close();
})();
