import { publicClient } from '../wagmi';
import { parseUnits, isAddress } from 'viem';

const erc20Abi = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
  },
] as const;

const erc721Abi = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

/**
 * Checks if a wallet meets the ERC-20 token balance requirement.
 * 
 * @param walletAddress The user wallet address to check.
 * @param contractAddress The ERC-20 contract address.
 * @param minAmount The minimum required balance of tokens (as string, e.g. "10").
 */
export async function checkTokenGate(
  walletAddress: string,
  contractAddress: string,
  minAmount: string
): Promise<{ success: boolean; balance: string; meetsGate: boolean; error?: string }> {
  if (!isAddress(walletAddress)) {
    return { success: false, balance: '0', meetsGate: false, error: 'Invalid wallet address format' };
  }
  if (!isAddress(contractAddress)) {
    return { success: false, balance: '0', meetsGate: false, error: 'Invalid ERC-20 contract address format' };
  }

  try {
    const [balance, decimals] = await Promise.all([
      publicClient.readContract({
        address: contractAddress,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [walletAddress],
      }),
      publicClient.readContract({
        address: contractAddress,
        abi: erc20Abi,
        functionName: 'decimals',
      }),
    ]);

    const minAmountBI = parseUnits(minAmount, decimals);
    const meetsGate = balance >= minAmountBI;
    const formattedBalance = (Number(balance) / 10 ** decimals).toString();

    return { success: true, balance: formattedBalance, meetsGate };
  } catch (err: any) {
    console.error('Error in checkTokenGate:', err);
    return { success: false, balance: '0', meetsGate: false, error: err.message || 'Contract read failed' };
  }
}

/**
 * Checks if a wallet meets the ERC-721 NFT gating requirement (owns at least 1 NFT).
 * 
 * @param walletAddress The user wallet address to check.
 * @param contractAddress The ERC-721 contract address.
 */
export async function checkNFTGate(
  walletAddress: string,
  contractAddress: string
): Promise<{ success: boolean; balance: number; meetsGate: boolean; error?: string }> {
  if (!isAddress(walletAddress)) {
    return { success: false, balance: 0, meetsGate: false, error: 'Invalid wallet address format' };
  }
  if (!isAddress(contractAddress)) {
    return { success: false, balance: 0, meetsGate: false, error: 'Invalid ERC-721 contract address format' };
  }

  try {
    const balance = await publicClient.readContract({
      address: contractAddress,
      abi: erc721Abi,
      functionName: 'balanceOf',
      args: [walletAddress],
    });

    const meetsGate = balance >= BigInt(1);
    return { success: true, balance: Number(balance), meetsGate };
  } catch (err: any) {
    console.error('Error in checkNFTGate:', err);
    return { success: false, balance: 0, meetsGate: false, error: err.message || 'Contract read failed' };
  }
}
