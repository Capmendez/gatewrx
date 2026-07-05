'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { checkTokenGate, checkNFTGate } from '../../lib/gating';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { useSearchParams } from 'next/navigation';

interface TokenGateResult {
  success: boolean;
  balance: string;
  meetsGate: boolean;
  error?: string;
}

interface NFTGateResult {
  success: boolean;
  balance: number;
  meetsGate: boolean;
  error?: string;
}

function TestGatePageContent() {
  const [mounted, setMounted] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [tokenAddress, setTokenAddress] = useState('0x287183D430448d45821bcaeedF605BaE874B4628');
  const [nftAddress, setNftAddress] = useState('0x8866a9B7F06ece4F4a7830f30dCdEd0F7E7A1655');
  const [minAmount, setMinAmount] = useState('10');

  const [loading, setLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [tokenResult, setTokenResult] = useState<TokenGateResult | null>(null);
  const [nftResult, setNftResult] = useState<NFTGateResult | null>(null);

  // Wagmi Hooks
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  // Search parameters for loading external configs
  const searchParams = useSearchParams();

  // Prevent SSR hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const runGatingChecks = useCallback(async (targetAddress: string) => {
    if (!targetAddress) return;
    setLoading(true);
    setHasRun(true);

    try {
      const [tokenRes, nftRes] = await Promise.all([
        checkTokenGate(targetAddress.trim(), tokenAddress.trim(), minAmount.trim()),
        checkNFTGate(targetAddress.trim(), nftAddress.trim()),
      ]);

      setTokenResult(tokenRes);
      setNftResult(nftRes);
    } catch (err) {
      console.error('Failed to query gates:', err);
    } finally {
      setLoading(false);
    }
  }, [tokenAddress, nftAddress, minAmount]);

  // Load configuration from URL parameters if present
  useEffect(() => {
    const tokenParam = searchParams.get('token');
    const typeParam = searchParams.get('type');
    const minParam = searchParams.get('min');

    if (tokenParam) {
      if (typeParam === 'erc20') {
        setTokenAddress(tokenParam);
        if (minParam) {
          setMinAmount(minParam);
        }
      } else if (typeParam === 'erc721') {
        setNftAddress(tokenParam);
      }
    }
  }, [searchParams]);

  // Automatically update input field and trigger gating checks when wallet is connected
  useEffect(() => {
    if (isConnected && address) {
      setWalletAddress(address);
      runGatingChecks(address);
    }
  }, [isConnected, address, runGatingChecks]);

  const handleCheckGates = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress) return;
    runGatingChecks(walletAddress);
  };

  const handleConnectWallet = () => {
    const injectedConnector = connectors.find((c) => c.id === 'injected');
    if (injectedConnector) {
      connect({ connector: injectedConnector });
    } else if (connectors.length > 0) {
      connect({ connector: connectors[0] });
    } else {
      alert('No Web3 wallet detected. Please install MetaMask.');
    }
  };

  const formatAddress = (addr?: string) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  return (
    <main className="gatewrx-container">
      <div className="gatewrx-glow-1"></div>
      <div className="gatewrx-glow-2"></div>
      
      <header className="gatewrx-header">
        <h1 className="gatewrx-logo">GATEWRX</h1>
        <p className="gatewrx-subtitle">Token-Gated Access Checker</p>
      </header>

      {/* Wallet Connection Bar */}
      {mounted && (
        <div className="wallet-connection-bar">
          {isConnected && address ? (
            <div className="connection-info">
              <div className="status-indicator">
                <span className="status-dot connected"></span>
                <span className="status-label">Base Sepolia</span>
              </div>
              <span className="address-display font-mono">{formatAddress(address)}</span>
              <button type="button" onClick={() => disconnect()} className="btn-disconnect">
                Disconnect
              </button>
            </div>
          ) : (
            <div className="connection-info">
              <div className="status-indicator">
                <span className="status-dot disconnected"></span>
                <span className="status-label">Disconnected</span>
              </div>
              <span className="address-display">Connect your wallet to check automatically</span>
              <button type="button" onClick={handleConnectWallet} className="btn-connect">
                Connect Wallet
              </button>
            </div>
          )}
        </div>
      )}

      <section className="gatewrx-card">
        <h2 className="card-title">Verify Access Gating</h2>
        <form onSubmit={handleCheckGates} className="gatewrx-form">
          <div className="form-group">
            <label htmlFor="walletAddress">Wallet Address to Check</label>
            <input
              id="walletAddress"
              type="text"
              placeholder="0x..."
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              required
              className="form-input"
            />
            {mounted && isConnected && (
              <span className="helper-text font-mono">
                Currently locked to connected wallet. You can manually edit to override.
              </span>
            )}
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tokenAddress">ERC-20 Token Address</label>
              <input
                id="tokenAddress"
                type="text"
                value={tokenAddress}
                onChange={(e) => setTokenAddress(e.target.value)}
                required
                className="form-input"
              />
            </div>
            <div className="form-group min-amount-group">
              <label htmlFor="minAmount">Min ERC-20 Amount</label>
              <input
                id="minAmount"
                type="number"
                min="0"
                step="any"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                required
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="nftAddress">ERC-721 NFT Address</label>
            <input
              id="nftAddress"
              type="text"
              value={nftAddress}
              onChange={(e) => setNftAddress(e.target.value)}
              required
              className="form-input"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? (
              <span className="spinner-loader">Checking...</span>
            ) : (
              'Verify Access Gating'
            )}
          </button>
        </form>
      </section>

      {hasRun && (
        <div className="results-wrapper">
          {/* ERC-20 Gating Result */}
          <div className="result-card">
            <div className="result-header">
              <div className="badge-wrapper">
                <span className="token-type-badge">ERC-20 Gate</span>
              </div>
              <h3 className="result-title">Token Gated Access</h3>
            </div>
            
            {loading ? (
              <div className="result-skeleton">Loading balance...</div>
            ) : tokenResult ? (
              <div className="result-details">
                {tokenResult.success ? (
                  <>
                    <div className="metric-row">
                      <span className="metric-label">Your Balance:</span>
                      <span className="metric-value font-mono">{parseFloat(tokenResult.balance).toLocaleString()} GATE</span>
                    </div>
                    <div className="metric-row">
                      <span className="metric-label">Required Min:</span>
                      <span className="metric-value font-mono">{parseFloat(minAmount).toLocaleString()} GATE</span>
                    </div>
                    <div className={`gate-status-banner ${tokenResult.meetsGate ? 'status-passed' : 'status-failed'}`}>
                      {tokenResult.meetsGate ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                    </div>
                  </>
                ) : (
                  <div className="error-banner">
                    Error reading contract: {tokenResult.error}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* ERC-721 Gating Result */}
          <div className="result-card">
            <div className="result-header">
              <div className="badge-wrapper">
                <span className="token-type-badge nft-badge">ERC-721 Gate</span>
              </div>
              <h3 className="result-title">NFT Gated Access</h3>
            </div>

            {loading ? (
              <div className="result-skeleton">Loading balance...</div>
            ) : nftResult ? (
              <div className="result-details">
                {nftResult.success ? (
                  <>
                    <div className="metric-row">
                      <span className="metric-label">Your NFTs Owned:</span>
                      <span className="metric-value font-mono">{nftResult.balance}</span>
                    </div>
                    <div className="metric-row">
                      <span className="metric-label">Required Min:</span>
                      <span className="metric-value font-mono">1 GWXNFT</span>
                    </div>
                    <div className={`gate-status-banner ${nftResult.meetsGate ? 'status-passed' : 'status-failed'}`}>
                      {nftResult.meetsGate ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                    </div>
                  </>
                ) : (
                  <div className="error-banner">
                    Error reading contract: {nftResult.error}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}

export default function TestGatePage() {
  return (
    <Suspense fallback={
      <main className="gatewrx-container">
        <div className="gatewrx-glow-1"></div>
        <div className="gatewrx-glow-2"></div>
        <header className="gatewrx-header">
          <h1 className="gatewrx-logo">GATEWRX</h1>
          <p className="gatewrx-subtitle">Token-Gated Access Checker</p>
        </header>
        <div className="result-skeleton">Loading parameters...</div>
      </main>
    }>
      <TestGatePageContent />
    </Suspense>
  );
}
