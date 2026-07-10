/**
 * Deployed contract addresses on Base Sepolia (chainId: 84532).
 * Update GATE_CONTRACT_ADDRESS after running:
 *   npx hardhat run scripts/deployGatewrxGate.js --network baseSepolia
 */
export const deployedContracts = {
  baseSepolia: {
    GatewrxToken: {
      address: "0x287183D430448d45821bcaeedF605BaE874B4628" as `0x${string}`,
    },
    GatewrxNFT: {
      address: "0x8866a9B7F06ece4F4a7830f30dCdEd0F7E7A1655" as `0x${string}`,
    },
    GatewrxGate: {
      address: "0xD1AA9B4287933b99DfB32F799e7a43F8d8fbc90f" as `0x${string}`,
    },
  },
} as const;
