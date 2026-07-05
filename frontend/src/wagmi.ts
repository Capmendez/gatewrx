import { http, createConfig } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { createPublicClient } from 'viem';
import { injected } from 'wagmi/connectors';

// Wagmi configuration for Base Sepolia
export const config = createConfig({
  chains: [baseSepolia],
  connectors: [injected()],
  ssr: true, // Recommended for Next.js App Router
  transports: {
    [baseSepolia.id]: http(),
  },
});

// Viem public client for read-only actions on Base Sepolia
export const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(),
});
