const hre = require("hardhat");

/**
 * Deploy GatewrxGate using the already-deployed GatewrxToken and GatewrxNFT addresses.
 *
 * Usage:
 *   npx hardhat run scripts/deployGatewrxGate.js --network baseSepolia
 *
 * Set GATE_TOKEN_ADDRESS and GATE_NFT_ADDRESS in your .env before running.
 */
async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying GatewrxGate with account: ${deployer.address}`);

  const gateTokenAddress = process.env.GATE_TOKEN_ADDRESS;
  const gateNFTAddress = process.env.GATE_NFT_ADDRESS;

  if (!gateTokenAddress || !gateNFTAddress) {
    throw new Error(
      "Missing GATE_TOKEN_ADDRESS or GATE_NFT_ADDRESS in environment. " +
      "Set both in your .env file before deploying."
    );
  }

  // 100 GATE tokens (18 decimals) — default ERC-20 access threshold
  const MIN_BALANCE = hre.ethers.parseEther("100");
  const USE_NFT_GATING = false; // start in ERC-20 mode

  console.log("Deploying GatewrxGate...");
  console.log(`  gateToken:       ${gateTokenAddress}`);
  console.log(`  gateNFT:         ${gateNFTAddress}`);
  console.log(`  minTokenBalance: ${hre.ethers.formatEther(MIN_BALANCE)} GATE`);
  console.log(`  useNFTGating:    ${USE_NFT_GATING}`);

  const Gate = await hre.ethers.getContractFactory("GatewrxGate");
  const gate = await Gate.deploy(
    gateTokenAddress,
    gateNFTAddress,
    MIN_BALANCE,
    USE_NFT_GATING
  );
  await gate.waitForDeployment();

  const gateAddress = await gate.getAddress();
  console.log(`\nGatewrxGate deployed to: ${gateAddress}`);
  console.log("\nNext steps:");
  console.log(`  1. Update GATE_CONTRACT_ADDRESS=${gateAddress} in your .env`);
  console.log(`  2. Verify on Basescan:`);
  console.log(
    `     npx hardhat verify --network baseSepolia ${gateAddress} ` +
    `${gateTokenAddress} ${gateNFTAddress} ${MIN_BALANCE.toString()} false`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
