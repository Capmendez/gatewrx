'use client';

import { useState, useEffect } from 'react';
import { isAddress } from 'viem';
import Link from 'next/link';

interface GateConfig {
  id: string;
  name: string;
  tokenType: 'erc20' | 'erc721';
  contractAddress: string;
  minAmount: string;
}

export default function AdminPage() {
  const [mounted, setMounted] = useState(false);
  const [gates, setGates] = useState<GateConfig[]>([]);

  // Form states
  const [name, setName] = useState('');
  const [tokenType, setTokenType] = useState<'erc20' | 'erc721'>('erc20');
  const [contractAddress, setContractAddress] = useState('');
  const [minAmount, setMinAmount] = useState('10');

  // Control/Status states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load configurations from LocalStorage
  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('gatewrx_gates');
    if (saved) {
      try {
        setGates(JSON.parse(saved));
      } catch (err) {
        console.error('Failed to parse saved gates:', err);
      }
    }
  }, []);

  const saveGates = (updatedGates: GateConfig[]) => {
    setGates(updatedGates);
    localStorage.setItem('gatewrx_gates', JSON.stringify(updatedGates));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation 1: Contract Address format
    const cleanAddress = contractAddress.trim();
    if (!isAddress(cleanAddress)) {
      setError('Invalid contract address. Must be a valid 40-character Ethereum address (e.g. 0x...)');
      return;
    }

    // Validation 2: Positive quantity for ERC-20
    let minAmountValue = '1';
    if (tokenType === 'erc20') {
      const amt = parseFloat(minAmount);
      if (isNaN(amt) || amt <= 0) {
        setError('Minimum token amount must be a positive number greater than 0.');
        return;
      }
      minAmountValue = minAmount.trim();
    }

    if (editingId) {
      // Update existing gate configuration
      const updated = gates.map((gate) =>
        gate.id === editingId
          ? {
              ...gate,
              name: name.trim(),
              tokenType,
              contractAddress: cleanAddress,
              minAmount: minAmountValue,
            }
          : gate
      );
      saveGates(updated);
      setEditingId(null);
    } else {
      // Create new gate configuration
      const newGate: GateConfig = {
        id: Date.now().toString(),
        name: name.trim(),
        tokenType,
        contractAddress: cleanAddress,
        minAmount: minAmountValue,
      };
      saveGates([...gates, newGate]);
    }

    // Reset Form fields
    setName('');
    setContractAddress('');
    setMinAmount('10');
    setTokenType('erc20');
  };

  const handleEdit = (gate: GateConfig) => {
    setEditingId(gate.id);
    setName(gate.name);
    setTokenType(gate.tokenType);
    setContractAddress(gate.contractAddress);
    setMinAmount(gate.minAmount);
    setError(null);
  };

  const handleDelete = (id: string) => {
    const filtered = gates.filter((g) => g.id !== id);
    saveGates(filtered);
    
    // Clear form if editing item was deleted
    if (editingId === id) {
      setEditingId(null);
      setName('');
      setContractAddress('');
      setMinAmount('10');
      setTokenType('erc20');
    }
  };

  const getTestUrl = (gate: GateConfig) => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    return `${origin}/test-gate?token=${gate.contractAddress}&type=${gate.tokenType}&min=${gate.minAmount}`;
  };

  const handleCopyLink = (gate: GateConfig) => {
    const url = getTestUrl(gate);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(gate.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const formatAddressShort = (addr: string) => {
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  return (
    <main className="gatewrx-container">
      <div className="gatewrx-glow-1"></div>
      <div className="gatewrx-glow-2"></div>

      <header className="gatewrx-header">
        <h1 className="gatewrx-logo">GATEWRX</h1>
        <p className="gatewrx-subtitle">Admin Gate Configuration Panel</p>
      </header>

      {/* Form Card */}
      <section className="gatewrx-card">
        <h2 className="card-title">
          {editingId ? 'Edit Gate Configuration' : 'Create Gating Configuration'}
        </h2>
        
        {error && <div className="error-banner style-error-banner">{error}</div>}

        <form onSubmit={handleSubmit} className="gatewrx-form">
          <div className="form-group">
            <label htmlFor="gateName">Gate Label / Name</label>
            <input
              id="gateName"
              type="text"
              placeholder="e.g. Beta Access Token Gate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="form-input"
            />
          </div>

          <div className="form-grid-type-address">
            <div className="form-group">
              <label htmlFor="tokenType">Token Standard</label>
              <select
                id="tokenType"
                value={tokenType}
                onChange={(e) => setTokenType(e.target.value as 'erc20' | 'erc721')}
                className="form-input select-input"
              >
                <option value="erc20">ERC-20 Fungible</option>
                <option value="erc721">ERC-721 NFT</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="contractAddress">Contract Address</label>
              <input
                id="contractAddress"
                type="text"
                placeholder="0x..."
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
                required
                className="form-input"
              />
            </div>
          </div>

          {tokenType === 'erc20' && (
            <div className="form-group">
              <label htmlFor="minAmount">Minimum Token Amount</label>
              <input
                id="minAmount"
                type="number"
                min="0.000001"
                step="any"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                required
                className="form-input"
              />
            </div>
          )}

          <div className="form-actions-buttons">
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Create Configuration'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setContractAddress('');
                  setMinAmount('10');
                  setTokenType('erc20');
                  setError(null);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Saved Configurations List */}
      {mounted && (
        <section className="gatewrx-card config-list-card">
          <h2 className="card-title">Saved Gate Configurations</h2>
          {gates.length === 0 ? (
            <p className="no-configs-message">No gating configurations saved. Create one above!</p>
          ) : (
            <div className="config-grid-layout">
              {gates.map((gate) => (
                <div key={gate.id} className="config-item-card">
                  <div className="config-item-header">
                    <span className={`token-type-badge ${gate.tokenType === 'erc721' ? 'nft-badge' : ''}`}>
                      {gate.tokenType === 'erc20' ? 'ERC-20' : 'ERC-721'}
                    </span>
                    <h3 className="config-item-name">{gate.name}</h3>
                  </div>

                  <div className="config-item-body font-mono">
                    <div className="config-info-row">
                      <span className="info-label">Address:</span>
                      <span className="info-val">{formatAddressShort(gate.contractAddress)}</span>
                    </div>
                    <div className="config-info-row">
                      <span className="info-label">Requirement:</span>
                      <span className="info-val">
                        &gt;= {gate.tokenType === 'erc20' ? `${parseFloat(gate.minAmount).toLocaleString()} tokens` : '1 NFT'}
                      </span>
                    </div>
                  </div>

                  <div className="config-item-actions">
                    <Link href={getTestUrl(gate)} className="action-btn test-link-btn">
                      Test Gate
                    </Link>
                    <button
                      onClick={() => handleCopyLink(gate)}
                      className={`action-btn copy-link-btn ${copiedId === gate.id ? 'link-copied' : ''}`}
                    >
                      {copiedId === gate.id ? 'Copied!' : 'Copy Share URL'}
                    </button>
                    <button onClick={() => handleEdit(gate)} className="action-btn edit-btn">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(gate.id)} className="action-btn delete-btn">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
