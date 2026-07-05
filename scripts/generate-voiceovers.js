const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config();

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
if (!ELEVENLABS_API_KEY) {
  console.error("Error: ELEVENLABS_API_KEY is not defined in .env file.");
  process.exit(1);
}

// Voice ID: Matilda - Knowledgable, Professional (premade)
const VOICE_ID = 'XrExE9yKIg1WjnnlVkGX';

// List of voiceover scripts matching the walkthrough step-by-step
const voiceovers = {
  intro: "Welcome to Gatewrx. The ultimate token-gated access checker for your Web3 application.",
  admin_intro: "First, navigate to your admin panel dashboard where you can configure custom token gating parameters.",
  erc20_config: "We will start by configuring an ERC-20 token gate. Set the contract address and minimum required balance.",
  nft_config: "Next, we will configure an ERC-721 NFT gate. The form dynamically adapts to support NFT collections.",
  configs_list: "Both configurations populate below, ready to verify access immediately.",
  test_intro: "Testing rules is frictionless. Share links contain all pre-filled configurations automatically.",
  verification_check: "Balances are verified on-chain directly from Base Sepolia. Gating checks are fast, secure, and require zero wallet signatures.",
  access_result: "Access verified! Instantly evaluate assets and unlock exclusive premium features.",
  outro: "Secure your application today with Gatewrx. Visit github.com/gatewrx to get started."
};

const outputDir = path.resolve(__dirname, '../frontend/public/audio');

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

function synthesizeSpeech(filename, text) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      text: text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75
      }
    });

    const options = {
      hostname: 'api.elevenlabs.io',
      path: `/v1/text-to-speech/${VOICE_ID}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      if (res.statusCode !== 200) {
        let errData = '';
        res.on('data', (chunk) => errData += chunk);
        res.on('end', () => {
          reject(new Error(`ElevenLabs API returned status code ${res.statusCode}: ${errData}`));
        });
        return;
      }

      const fileStream = fs.createWriteStream(path.join(outputDir, `${filename}.mp3`));
      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close();
        console.log(`✓ Generated ${filename}.mp3`);
        resolve();
      });

      fileStream.on('error', (err) => {
        reject(err);
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log("Generating premium voiceovers via ElevenLabs...");
  for (const [key, text] of Object.entries(voiceovers)) {
    console.log(`Generating speech for [${key}]...`);
    try {
      await synthesizeSpeech(key, text);
    } catch (error) {
      console.error(`Error generating [${key}]:`, error.message);
      process.exit(1);
    }
  }
  console.log("All voiceovers generated successfully!");
}

main();
