const { chromium } = require('playwright');
const path = require('path');

// Helper to play an MP3 file via browser Audio API and wait for it to complete
async function playAudioAndWait(page, filename) {
  console.log(`Playing voiceover: ${filename}.mp3...`);
  await page.evaluate(async (file) => {
    // Stop any existing walkthrough audio
    if (window.__walkthroughAudio) {
      try {
        window.__walkthroughAudio.pause();
      } catch (e) {}
    }
    return new Promise((resolve) => {
      const audio = new Audio(`http://localhost:3000/audio/${file}.mp3`);
      window.__walkthroughAudio = audio;
      
      let resolved = false;
      let durationTimeout = null;
      
      const safeResolve = () => {
        if (!resolved) {
          resolved = true;
          if (durationTimeout) clearTimeout(durationTimeout);
          resolve();
        }
      };

      // Set an initial absolute safety fallback timeout of 12 seconds
      const fallbackTimeout = setTimeout(() => {
        console.warn("Audio playback fallback timeout triggered for:", file);
        safeResolve();
      }, 12000);

      audio.onloadedmetadata = () => {
        // If metadata loads, we know the exact duration. Set a precise timeout: duration + 3s margin
        clearTimeout(fallbackTimeout);
        durationTimeout = setTimeout(() => {
          console.warn("Audio duration timeout triggered for:", file);
          safeResolve();
        }, (audio.duration * 1000) + 3000);
      };

      audio.play()
        .then(() => {
          audio.onended = () => {
            if (fallbackTimeout) clearTimeout(fallbackTimeout);
            safeResolve();
          };
        })
        .catch((err) => {
          console.error("Audio playback error:", err);
          if (fallbackTimeout) clearTimeout(fallbackTimeout);
          safeResolve();
        });
    });
  }, filename);
}

// Helper to inject and display the floating marketing banner, plus read voiceover aloud
async function speakAndShow(page, heading, subheading, audioFile) {
  // Show visual banner
  await page.evaluate(({ h, s }) => {
    const banner = document.getElementById('ad-marketing-banner');
    if (banner) {
      banner.innerHTML = `
        <div style="font-size: 1.3rem; font-weight: 800; color: #06b6d4; text-transform: uppercase; letter-spacing: 0.05rem; margin-bottom: 0.25rem;">${h}</div>
        <div style="font-size: 1rem; font-weight: 500; color: #e2e8f0; line-height: 1.4;">${s}</div>
      `;
      banner.classList.add('visible');
    }
  }, { h: heading, s: subheading });

  if (audioFile) {
    await playAudioAndWait(page, audioFile);
  } else {
    await page.waitForTimeout(5000);
  }
}

async function hideBanner(page) {
  await page.evaluate(() => {
    const banner = document.getElementById('ad-marketing-banner');
    if (banner) {
      banner.classList.remove('visible');
    }
  });
  await page.waitForTimeout(600);
}

// Camera Zooms using CSS scale/transitions targeting only the .gatewrx-container to preserve cursor and banner placement
async function zoomTo(page, selector, scale = 1.25) {
  console.log(`Zooming in on ${selector}...`);
  await page.evaluate(({ sel, s }) => {
    const container = document.querySelector('.gatewrx-container');
    const el = document.querySelector(sel);
    if (container && el) {
      const rect = el.getBoundingClientRect();
      const crect = container.getBoundingClientRect();
      // Calculate coordinates relative to the container itself
      const cx = (rect.left + rect.width / 2) - crect.left;
      const cy = (rect.top + rect.height / 2) - crect.top;
      container.style.transformOrigin = `${cx}px ${cy}px`;
      container.style.transform = `scale(${s})`;
    }
  }, { sel: selector, s: scale });
  await page.waitForTimeout(1000); // wait for transitions
}

async function resetZoom(page) {
  console.log('Resetting camera zoom...');
  await page.evaluate(() => {
    const container = document.querySelector('.gatewrx-container');
    if (container) {
      container.style.transform = 'scale(1)';
    }
  });
  await page.waitForTimeout(1000);
}

// Smooth scrolling to center elements properly before cursor moves
async function smoothScrollTo(page, selector) {
  console.log(`Scrolling to ${selector}...`);
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, selector);
  await page.waitForTimeout(1000); // wait for scroll to finish
}

// Virtual Cursor movement helpers
async function moveVirtualCursor(page, x, y) {
  await page.evaluate(({ cx, cy }) => {
    const cursor = document.getElementById('virtual-cursor');
    if (cursor) {
      cursor.style.left = `${cx}px`;
      cursor.style.top = `${cy}px`;
    }
  }, { cx: x, cy: y });
}

async function animateMoveTo(page, selector) {
  const element = await page.$(selector);
  if (element) {
    const box = await element.boundingBox();
    if (box) {
      const targetX = box.x + box.width / 2;
      const targetY = box.y + box.height / 2;
      
      await page.mouse.move(targetX, targetY, { steps: 18 });
      await moveVirtualCursor(page, targetX, targetY);
      await page.waitForTimeout(200);
    }
  }
}

async function animateClick(page, selector) {
  await animateMoveTo(page, selector);
  
  await page.evaluate(() => {
    const cursor = document.getElementById('virtual-cursor');
    if (cursor) {
      cursor.style.transform = 'translate(-50%, -50%) scale(0.6)';
      cursor.style.backgroundColor = 'rgba(168, 85, 247, 0.8)';
      cursor.style.borderColor = '#a855f7';
      cursor.style.boxShadow = '0 0 15px #a855f7';
    }
  });

  await page.click(selector);
  await page.waitForTimeout(200);

  await page.evaluate(() => {
    const cursor = document.getElementById('virtual-cursor');
    if (cursor) {
      cursor.style.transform = 'translate(-50%, -50%) scale(1)';
      cursor.style.backgroundColor = 'rgba(6, 182, 212, 0.5)';
      cursor.style.borderColor = '#06b6d4';
      cursor.style.boxShadow = '0 0 10px rgba(6, 182, 212, 0.5)';
    }
  });
  await page.waitForTimeout(300);
}

// Injects the camera transitions stylesheet and virtual cursor HTML
async function injectProductionUtilities(page) {
  await page.evaluate(() => {
    // 1. Zoom Transition Style
    const style = document.createElement('style');
    style.innerHTML = `
      .gatewrx-container {
        transition: transform 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform-origin 0.8s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .ad-banner {
        position: fixed;
        bottom: 2.5rem;
        left: 50%;
        transform: translateX(-50%) translateY(40px);
        background: rgba(13, 15, 23, 0.92);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(6, 182, 212, 0.4);
        padding: 1.25rem 2.25rem;
        border-radius: 1rem;
        z-index: 99999;
        box-shadow: 0 20px 40px rgba(0,0,0,0.65), 0 0 25px rgba(6, 182, 212, 0.25);
        text-align: center;
        transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
        width: 85%;
        max-width: 600px;
        pointer-events: none;
      }
      .ad-banner.visible {
        transform: translateX(-50%) translateY(0);
        opacity: 1;
      }
      #virtual-cursor {
        position: fixed;
        width: 22px;
        height: 22px;
        background-color: rgba(6, 182, 212, 0.5);
        border: 2px solid #06b6d4;
        border-radius: 50%;
        pointer-events: none;
        z-index: 999999;
        transform: translate(-50%, -50%);
        transition: transform 0.12s ease-out, background-color 0.15s, border-color 0.15s, box-shadow 0.15s;
        box-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
        left: -100px;
        top: -100px;
      }
    `;
    document.head.appendChild(style);

    // 2. Cursor element (appended to documentElement to avoid container scale distortions)
    const cursor = document.createElement('div');
    cursor.id = 'virtual-cursor';
    document.documentElement.appendChild(cursor);

    // 3. Banner element (appended to documentElement)
    const banner = document.createElement('div');
    banner.id = 'ad-marketing-banner';
    banner.className = 'ad-banner';
    document.documentElement.appendChild(banner);
  });
}

// Injects a procedural Web Audio background music loop
async function playBackgroundMusic(page) {
  await page.evaluate(() => {
    // Avoid double instantiation on hot reload or redirects
    if (window.__musicInitialized) return;
    window.__musicInitialized = true;

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    window.__audioCtx = audioCtx;
    
    // Lowpass filter for smooth synth feel
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, audioCtx.currentTime);
    
    // Master volume (keep low so speech remains clear)
    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    
    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    
    function playNote(freq, startTime, duration) {
      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      
      oscGain.gain.setValueAtTime(0, startTime);
      oscGain.gain.linearRampToValueAtTime(0.2, startTime + 1.0);
      oscGain.gain.setValueAtTime(0.2, startTime + duration - 1.0);
      oscGain.gain.linearRampToValueAtTime(0, startTime + duration);
      
      osc.connect(oscGain);
      oscGain.connect(filter);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    }

    // Synthwave ambient loops (A minor progression)
    const playLoop = () => {
      const now = audioCtx.currentTime;
      playNote(110.00, now, 8.5); // A2
      playNote(130.81, now, 8.5); // C3
      playNote(164.81, now, 8.5); // E3
    };

    playLoop();
    setInterval(playLoop, 8000);
  });
}

async function main() {
  console.log('Starting automated pro-edited ad recording...');

  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 100,
    args: ['--start-fullscreen']
  });

  const context = await browser.newContext({
    recordVideo: {
      dir: path.join(__dirname, '../recordings/'),
      size: { width: 1920, height: 1080 },
    },
    viewport: { width: 1920, height: 1080 },
  });

  const page = await context.newPage();

  // --- INTRO SLIDE ---
  console.log('Rendering Intro Card...');
  const introHtml = `
    <html>
      <head>
        <style>
          body {
            background-color: #08090d;
            color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            overflow: hidden;
            position: relative;
          }
          canvas {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 1;
          }
          .content {
            z-index: 2;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .title {
            font-size: 5.5rem;
            font-weight: 900;
            letter-spacing: 0.4rem;
            background: linear-gradient(135deg, #06b6d4 0%, #a855f7 50%, #ec4899 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 0.5rem;
          }
          .subtitle {
            font-size: 1.8rem;
            color: #94a3b8;
            font-weight: 600;
            letter-spacing: 0.15rem;
            text-transform: uppercase;
            border-top: 1px solid rgba(255,255,255,0.08);
            padding-top: 1rem;
            margin-top: 0.5rem;
            width: 320px;
          }
        </style>
      </head>
      <body>
        <canvas id="particles"></canvas>
        <div class="content">
          <div class="title">GATEWRX</div>
          <div class="subtitle">Next-Gen Web3 Gating</div>
        </div>
        <script>
          const canvas = document.getElementById('particles');
          const ctx = canvas.getContext('2d');
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
          const particles = [];
          
          for (let i = 0; i < 60; i++) {
            particles.push({
              x: Math.random() * canvas.width,
              y: Math.random() * canvas.height,
              vx: (Math.random() - 0.5) * 0.8,
              vy: (Math.random() - 0.5) * 0.8,
              radius: Math.random() * 2 + 1,
              alpha: Math.random() * 0.5 + 0.2
            });
          }

          function animate() {
            ctx.fillStyle = '#08090d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const gradient = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 50, canvas.width/2, canvas.height/2, 400);
            gradient.addColorStop(0, 'rgba(124, 58, 237, 0.12)');
            gradient.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = 'rgba(6, 182, 212, 0.6)';
            particles.forEach(p => {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = \`rgba(6, 182, 212, \${p.alpha})\`;
              ctx.fill();

              p.x += p.vx;
              p.y += p.vy;

              if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
              if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
            });
            requestAnimationFrame(animate);
          }
          animate();
        </script>
      </body>
    </html>
  `;
  await page.setContent(introHtml);
  await playAudioAndWait(page, 'intro');

  // --- GO TO APP ---
  console.log('Navigating to Admin Panel...');
  await page.goto('http://localhost:3000/admin', { timeout: 60000 });
  await page.waitForLoadState('networkidle');

  // Inject UI production utilities & background loops
  await injectProductionUtilities(page);
  await playBackgroundMusic(page);

  // 1. Intro Step
  await speakAndShow(
    page, 
    'Step 1: Admin Gate Configurations', 
    'Configure custom token gating rules inside your admin dashboard in seconds.',
    'admin_intro'
  );
  await hideBanner(page);

  // 2. Zoom in on Form & fill ERC-20 Gate
  await zoomTo(page, '.gatewrx-form', 1.25);
  
  await animateClick(page, '#gateName');
  await page.fill('#gateName', 'VIP Token Gate');
  await page.waitForTimeout(400);

  await animateClick(page, '#tokenType');
  await page.selectOption('#tokenType', 'erc20');
  await page.waitForTimeout(400);

  await animateClick(page, '#contractAddress');
  await page.fill('#contractAddress', '0x287183D430448d45821bcaeedF605BaE874B4628');
  await page.waitForTimeout(400);
  
  await animateClick(page, '#minAmount');
  await page.focus('#minAmount');
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Backspace');
  await page.fill('#minAmount', '500000');
  await page.waitForTimeout(400);

  await speakAndShow(
    page, 
    'Standard ERC-20 Gating', 
    'Specify contract addresses and minimum balance amounts for standard fungible tokens.',
    'erc20_config'
  );
  await hideBanner(page);

  // 3. Create ERC-20 Configuration
  await animateClick(page, 'button[type="submit"]');
  await page.waitForTimeout(1200);

  // 4. Fill ERC-721 NFT Gate
  await animateClick(page, '#gateName');
  await page.fill('#gateName', 'VIP NFT Gate');
  await page.waitForTimeout(400);

  await animateClick(page, '#tokenType');
  await page.selectOption('#tokenType', 'erc721');
  await page.waitForTimeout(1000); // Wait for form to dynamically adapt

  await animateClick(page, '#contractAddress');
  await page.fill('#contractAddress', '0x8866a9B7F06ece4F4a7830f30dCdEd0F7E7A1655');
  await page.waitForTimeout(400);

  await speakAndShow(
    page, 
    'Flexible Gating Standards', 
    'The form dynamically adapts to support ERC-721 NFT collections instantly.',
    'nft_config'
  );
  await hideBanner(page);

  // 5. Create ERC-721 Configuration
  await animateClick(page, 'button[type="submit"]');
  await page.waitForTimeout(1200);

  // Zoom out to show saved config list
  await resetZoom(page);
  
  // Smooth scroll to the config table card
  await smoothScrollTo(page, '.config-list-card');
  await zoomTo(page, '.config-list-card', 1.15);

  await speakAndShow(
    page, 
    'Stored & Persisted configs', 
    'Saved configurations are preserved and ready for immediate deployment and testing.',
    'configs_list'
  );
  await hideBanner(page);

  // Stop and close the audio contexts before navigating to the test page
  await page.evaluate(async () => {
    if (window.__walkthroughAudio) {
      try {
        window.__walkthroughAudio.pause();
        window.__walkthroughAudio.src = '';
        window.__walkthroughAudio = null;
      } catch (e) {}
    }
    if (window.__audioCtx) {
      try {
        await window.__audioCtx.close();
      } catch (e) {}
    }
  });
  await page.waitForTimeout(500);

  // 6. Click 'Test Gate' on the first config item
  await animateClick(page, '.test-link-btn');
  await page.waitForLoadState('networkidle');

  // Re-inject on redirect
  await injectProductionUtilities(page);
  await playBackgroundMusic(page);

  // 7. Test Gate Intro
  await speakAndShow(
    page, 
    'Step 2: Gating Verification Check', 
    'Verification links pre-fill parameters automatically, creating a frictionless user experience.',
    'test_intro'
  );
  await hideBanner(page);

  // Zoom in on Gating check form
  await zoomTo(page, '.gatewrx-form', 1.25);

  // Input verification address
  await animateClick(page, '#walletAddress');
  await page.fill('#walletAddress', '0x87da12e65F2d853B2E573779eBb37E2fdD6E6752');
  await page.waitForTimeout(1000);

  // Submit gating check
  await animateClick(page, 'button[type="submit"]');
  await page.waitForTimeout(1500);

  // Zoom out and focus on results wrapper (requires smoothScrollTo to keep centered)
  await resetZoom(page);
  await smoothScrollTo(page, '.results-wrapper');
  await zoomTo(page, '.results-wrapper', 1.25);

  await speakAndShow(
    page, 
    'Secure, Read-Only lookups', 
    'Performs direct blockchain read calls from Base Sepolia. Zero login or wallet signatures required.',
    'verification_check'
  );
  await hideBanner(page);

  // Access status display
  await speakAndShow(
    page, 
    'Access Gates Evaluated! 🚀', 
    'Instantly check balances and grant secure access for token and NFT holders simultaneously.',
    'access_result'
  );
  await hideBanner(page);

  // Zoom out to default
  await resetZoom(page);

  // Stop and close the audio contexts before loading the outro page
  await page.evaluate(async () => {
    if (window.__walkthroughAudio) {
      try {
        window.__walkthroughAudio.pause();
        window.__walkthroughAudio.src = '';
        window.__walkthroughAudio = null;
      } catch (e) {}
    }
    if (window.__audioCtx) {
      try {
        await window.__audioCtx.close();
      } catch (e) {}
    }
  });
  await page.waitForTimeout(500);

  // --- OUTRO SLIDE ---
  console.log('Rendering Outro Card...');
  const outroHtml = `
    <html>
      <head>
        <style>
          body {
            background-color: #08090d;
            color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            overflow: hidden;
            position: relative;
          }
          canvas {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 1;
          }
          .content {
            z-index: 2;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .title {
            font-size: 4.5rem;
            font-weight: 900;
            letter-spacing: 0.25rem;
            background: linear-gradient(135deg, #06b6d4 0%, #a855f7 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 1rem;
          }
          .slogan {
            font-size: 1.7rem;
            color: #e2e8f0;
            font-weight: 600;
            margin-bottom: 2rem;
            text-align: center;
            max-width: 600px;
            line-height: 1.4;
          }
          .cta {
            font-size: 1.1rem;
            color: #94a3b8;
            letter-spacing: 0.05rem;
            text-transform: uppercase;
            border: 1px solid rgba(255,255,255,0.1);
            padding: 0.75rem 1.75rem;
            border-radius: 9999px;
            background: rgba(255,255,255,0.02);
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          }
        </style>
      </head>
      <body>
        <canvas id="particles"></canvas>
        <div class="content">
          <div class="title">GATEWRX</div>
          <div class="slogan">Secure your content and power up Web3 gates. Built on Base.</div>
          <div class="cta">github.com/gatewrx</div>
        </div>
        <script>
          const canvas = document.getElementById('particles');
          const ctx = canvas.getContext('2d');
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
          const particles = [];
          
          for (let i = 0; i < 60; i++) {
            particles.push({
              x: Math.random() * canvas.width,
              y: Math.random() * canvas.height,
              vx: (Math.random() - 0.5) * 0.8,
              vy: (Math.random() - 0.5) * 0.8,
              radius: Math.random() * 2 + 1,
              alpha: Math.random() * 0.5 + 0.2
            });
          }

          function animate() {
            ctx.fillStyle = '#08090d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const gradient = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 50, canvas.width/2, canvas.height/2, 400);
            gradient.addColorStop(0, 'rgba(168, 85, 247, 0.12)');
            gradient.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = 'rgba(6, 182, 212, 0.6)';
            particles.forEach(p => {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = \`rgba(6, 182, 212, \${p.alpha})\`;
              ctx.fill();

              p.x += p.vx;
              p.y += p.vy;

              if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
              if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
            });
            requestAnimationFrame(animate);
          }
          animate();
        </script>
      </body>
    </html>
  `;
  await page.setContent(outroHtml);
  await playAudioAndWait(page, 'outro');

  // Cancel speech and close audio contexts before closing browser to prevent hanging
  await page.evaluate(async () => {
    if (window.__walkthroughAudio) {
      try {
        window.__walkthroughAudio.pause();
        window.__walkthroughAudio.src = '';
        window.__walkthroughAudio = null;
      } catch (e) {}
    }
    if (window.__audioCtx) {
      try {
        await window.__audioCtx.close();
      } catch (e) {
        console.error(e);
      }
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  });
  await page.waitForTimeout(500);

  // Close context to finalize and save the video file
  await context.close();
  await browser.close();
  console.log('Pro ad video walkthrough completed successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
