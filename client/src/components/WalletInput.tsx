import { useState } from 'react';

interface WalletInputProps {
  onAnalyze: (address: string) => void;
  disabled: boolean;
}

function WalletInput({ onAnalyze, disabled }: WalletInputProps) {
  const [address, setAddress] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (address.trim()) {
      onAnalyze(address.trim());
    }
  };

  const isValidAddress = (addr: string): boolean => {
    return /^0x[a-fA-F0-9]{40}$/.test(addr);
  };

  // Example addresses for quick testing
  const exampleAddresses = [
    '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', // Example address
  ];

  return (
    <div className="wallet-input">
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter Ethereum wallet address (0x...)"
            disabled={disabled}
            className={address && !isValidAddress(address) ? 'invalid' : ''}
          />
          <button type="submit" disabled={disabled || !isValidAddress(address)}>
            {disabled ? 'Analyzing...' : 'Analyze Wallet'}
          </button>
        </div>
        {address && !isValidAddress(address) && (
          <p className="error-text">Please enter a valid Ethereum address</p>
        )}
      </form>
      
      <div className="input-hint">
        <p><strong>Tip:</strong> For faster results, the scan starts from recent blocks. For complete history, this may take 1-2 minutes.</p>
      </div>
    </div>
  );
}

export default WalletInput;
