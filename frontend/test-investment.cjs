const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });

  console.log('=== 测试投资功能：创建 + 删除 + 记账联动 ===\n');

  // Step 1: 访问投资页面
  console.log('1. 访问投资页面...');
  await page.goto('http://localhost:3000/investments', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Step 2: 记录删除前的账户余额
  console.log('2. 记录证券账户初始余额...');
  await page.goto('http://localhost:3000/accounts', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const accountRows = await page.locator('table tbody tr').all();
  let securitiesBalance = null;
  for (const row of accountRows) {
    const name = await row.locator('td').nth(0).textContent();
    if (name && name.includes('证券')) {
      const balanceText = await row.locator('td').nth(1).textContent();
      securitiesBalance = parseFloat(balanceText.replace(/[^\d.-]/g, ''));
      console.log(`   证券账户余额: ${securitiesBalance}`);
      break;
    }
  }

  // Step 3: 点击新增投资
  console.log('3. 点击新增投资...');
  await page.goto('http://localhost:3000/investments', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const addBtn = page.locator('button').filter({ hasText: '新增投资' }).first();
  await addBtn.click();
  await page.waitForTimeout(800);

  // Step 4: 填写投资表单
  console.log('4. 填写表单...');
  // 产品名称
  await page.fill('input[placeholder*="易方达"]', '比亚迪');
  // 选择类型为股票
  await page.selectOption('select', 'stock');
  // 数量
  await page.fill('input[type="number"]', '50');
  // 价格
  const priceInput = page.locator('input[type="number"]').nth(1);
  await priceInput.fill('270');
  // 日期
  const dateInput = page.locator('input[type="date"]');
  await dateInput.fill('2026-05-12');
  // 手续费率
  const feeInput = page.locator('input[type="number"]').nth(2);
  await feeInput.fill('0.15');

  // Step 5: 提交
  console.log('5. 提交表单...');
  const submitBtn = page.locator('button[type="submit"]').filter({ hasText: /确认买入/ });
  await submitBtn.click();
  await page.waitForTimeout(2000);

  // Step 6: 检查持仓列表是否有新记录
  console.log('6. 检查持仓列表...');
  const holdingRows = await page.locator('table tbody tr').count();
  console.log(`   持仓记录数: ${holdingRows}`);

  // Step 7: 检查记账页面是否有对应记录
  console.log('7. 检查记账页面...');
  await page.goto('http://localhost:3000/transactions', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const txRows = await page.locator('table tbody tr').count();
  console.log(`   记账记录数: ${txRows}`);

  // Step 8: 检查账户余额变化
  console.log('8. 检查账户余额变化...');
  await page.goto('http://localhost:3000/accounts', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const newAccountRows = await page.locator('table tbody tr').all();
  for (const row of newAccountRows) {
    const name = await row.locator('td').nth(0).textContent();
    if (name && name.includes('证券')) {
      const balanceText = await row.locator('td').nth(1).textContent();
      const newBalance = parseFloat(balanceText.replace(/[^\d.-]/g, ''));
      console.log(`   新证券账户余额: ${newBalance}`);
      const expectedDelta = 50 * 270 * (1 + 0.0015);
      const actualDelta = securitiesBalance - newBalance;
      console.log(`   预期减少: ${expectedDelta.toFixed(2)}, 实际减少: ${actualDelta.toFixed(2)}`);
      if (Math.abs(actualDelta - expectedDelta) < 1) {
        console.log('   ✅ 余额变化正确！');
      } else {
        console.log('   ❌ 余额变化不符');
      }
      break;
    }
  }

  // Step 9: 测试删除投资
  console.log('9. 测试删除投资...');
  await page.goto('http://localhost:3000/investments', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // 找到比亚迪行，点击删除
  const deleteBtn = page.locator('button').filter({ hasText: '删除' }).first();
  if (await deleteBtn.isVisible()) {
    // 先点详情
    const detailBtn = page.locator('button').filter({ hasText: '详情' }).first();
    await detailBtn.click();
    await page.waitForTimeout(500);

    // 在详情弹窗里点删除
    const deleteInModal = page.locator('[role="dialog"] button').filter({ hasText: '删除' });
    if (await deleteInModal.isVisible()) {
      page.on('dialog', dialog => dialog.accept());
      await deleteInModal.click();
      await page.waitForTimeout(2000);
      console.log('   删除成功');
    }
  }

  // Step 10: 验证余额回滚
  console.log('10. 验证余额回滚...');
  await page.goto('http://localhost:3000/accounts', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const finalRows = await page.locator('table tbody tr').all();
  for (const row of finalRows) {
    const name = await row.locator('td').nth(0).textContent();
    if (name && name.includes('证券')) {
      const balanceText = await row.locator('td').nth(1).textContent();
      const finalBalance = parseFloat(balanceText.replace(/[^\d.-]/g, ''));
      console.log(`   最终证券账户余额: ${finalBalance}`);
      if (Math.abs(finalBalance - securitiesBalance) < 1) {
        console.log('   ✅ 删除后余额已回滚！');
      } else {
        console.log(`   ❌ 余额未回滚，差值: ${Math.abs(finalBalance - securitiesBalance).toFixed(2)}`);
      }
      break;
    }
  }

  console.log('\n=== 测试完成 ===');
  await browser.close();
})();
