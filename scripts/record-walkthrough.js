const { chromium } = require('playwright');
const path = require('path');

async function main() {
  console.log('Starting automated walkthrough recording...');

  // Launch browser (headed so the screen capture takes place, with a slight delay for realism)
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 300 // Adds a small delay between actions for a natural viewing experience
  });

  // Enable video recording and set layout size
  const context = await browser.newContext({
    recordVideo: {
      dir: path.join(__dirname, '../recordings/'),
      size: { width: 1280, height: 720 },
    },
    viewport: { width: 1280, height: 720 },
  });

  const page = await context.newPage();

  try {
    // 1. Visit the Admin Panel
    console.log('1. Navigating to Admin Panel...');
    await page.goto('http://localhost:3000/admin');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // 2. Fill out the gating configuration form
    console.log('2. Configuring the ERC-20 Token Gate...');
    await page.fill('#gateName', 'Gatewrx ERC-20 Token Gate');
    await page.selectOption('#tokenType', 'erc20');
    await page.fill('#contractAddress', '0x287183D430448d45821bcaeedF605BaE874B4628');
    
    // Select all and overwrite default minAmount
    await page.focus('#minAmount');
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await page.fill('#minAmount', '500000');
    await page.waitForTimeout(1500);

    // 3. Submit form to create configuration
    console.log('3. Submitting the configuration...');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);

    // 4. Click 'Test Gate' on the newly generated config item
    console.log('4. Navigating to /test-gate using pre-filled link...');
    await page.click('.test-link-btn');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // 5. Input the mock wallet address that holds tokens
    console.log('5. Entering verification address...');
    await page.fill('#walletAddress', '0x87da12e65F2d853B2E573779eBb37E2fdD6E6752');
    await page.waitForTimeout(1500);

    // 6. Submit gating verification check
    console.log('6. Verifying access criteria...');
    await page.click('button[type="submit"]');

    // 7. Wait to display the 'ACCESS GRANTED' results clearly in the video
    console.log('7. Displaying gating results...');
    await page.waitForTimeout(6000);

    console.log('Walkthrough completed successfully!');
  } catch (error) {
    console.error('Error during automated walkthrough:', error);
  } finally {
    // Close context to save and finalize the video file
    await context.close();
    await browser.close();
    console.log('Recording finalized. Video saved in "recordings/" folder.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
