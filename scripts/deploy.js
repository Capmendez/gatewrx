const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying contracts with the account: ${deployer.address}`);

  // Deploy GatewrxToken (ERC-20)
  console.log("Deploying GatewrxToken...");
  const token = await hre.ethers.deployContract("GatewrxToken");
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`GatewrxToken (ERC-20) deployed to: ${tokenAddress}`);

  // Deploy GatewrxNFT (ERC-721)
  console.log("Deploying GatewrxNFT...");
  const nft = await hre.ethers.deployContract("GatewrxNFT");
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  console.log(`GatewrxNFT (ERC-721) deployed to: ${nftAddress}`);

  console.log("Deployment completed successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
