const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Minter account (deployer): ${deployer.address}`);

  const nftAddress = "0x8866a9B7F06ece4F4a7830f30dCdEd0F7E7A1655";
  console.log(`Connecting to GatewrxNFT at: ${nftAddress}`);

  // Fetch the contract instance using the deployed address and artifact
  const nft = await hre.ethers.getContractAt("GatewrxNFT", nftAddress);

  console.log("Sending mint transaction...");
  const tx = await nft.mint(deployer.address);
  console.log(`Transaction hash: ${tx.hash}`);

  console.log("Waiting for block confirmation...");
  const receipt = await tx.wait();

  // Find and parse the Transfer event to extract the minted token ID
  let tokenIdStr = "unknown";
  for (const log of receipt.logs) {
    try {
      const parsedLog = nft.interface.parseLog(log);
      if (parsedLog && parsedLog.name === "Transfer") {
        tokenIdStr = parsedLog.args.tokenId.toString();
        break;
      }
    } catch (e) {
      // Ignore logs that belong to other contracts or don't match the ABI
    }
  }

  console.log(`\n🎉 Success! Mint Confirmed.`);
  console.log(`Minted Token ID: ${tokenIdStr}`);
  console.log(`Transaction Hash: ${receipt.hash}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
