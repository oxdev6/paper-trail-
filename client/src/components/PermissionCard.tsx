import { useState } from 'react';
import type { InterpretedPermission } from '../types';
import { copyToClipboard, showCopyFeedback } from '../utils/copyToClipboard';

interface PermissionCardProps {
  permission: InterpretedPermission;
}

function PermissionCard({ permission }: PermissionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { summary, description, riskLevel, revocationSteps, currentStatus, permission: perm } = permission;
  
  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const handleCopy = async (text: string, label: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      const button = document.querySelector(`[data-copy="${label}"]`) as HTMLElement;
      if (button) showCopyFeedback(button);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high':
        return '#ef4444';
      case 'medium':
        return '#f59e0b';
      case 'low':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };

  const getTransactionLink = (txHash: string) => {
    return `https://etherscan.io/tx/${txHash}`;
  };

  const permData = perm as any;

  return (
    <div className={`permission-card ${riskLevel} ${isExpanded ? 'expanded' : ''}`}>
      <div className="card-header">
        <h4>{summary}</h4>
        <div className="header-actions">
          <span 
            className="risk-badge" 
            style={{ backgroundColor: getRiskColor(riskLevel) }}
          >
            {riskLevel.toUpperCase()}
          </span>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="expand-btn"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor"
              className={isExpanded ? 'rotated' : ''}
            >
              <polyline points="6 9 12 15 18 9" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="card-body">
        <p className="description">{description}</p>
        
        <div className="permission-details">
          <div className="detail-row">
            <span className="detail-label">Status:</span>
            <span className={`detail-value ${permData.isActive && !permData.isExpired ? 'active' : 'inactive'}`}>
              {currentStatus}
            </span>
          </div>
          
          {permData.tokenAddress && (
            <div className="detail-row">
              <span className="detail-label">Token:</span>
              <span className="detail-value">
                {permData.tokenName || permData.tokenSymbol || formatAddress(permData.tokenAddress)}
              </span>
              <button
                onClick={() => handleCopy(permData.tokenAddress, 'token')}
                className="copy-btn"
                data-copy="token"
                title="Copy token address"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeWidth="2"/>
                </svg>
              </button>
            </div>
          )}
          
          {permData.spender && (
            <div className="detail-row">
              <span className="detail-label">Spender:</span>
              <span className="detail-value">
                {permData.spenderName || formatAddress(permData.spender)}
              </span>
              <button
                onClick={() => handleCopy(permData.spender, 'spender')}
                className="copy-btn"
                data-copy="spender"
                title="Copy spender address"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeWidth="2"/>
                </svg>
              </button>
            </div>
          )}
          
          {permData.operator && (
            <div className="detail-row">
              <span className="detail-label">Operator:</span>
              <span className="detail-value">
                {permData.operatorName || formatAddress(permData.operator)}
              </span>
              <button
                onClick={() => handleCopy(permData.operator, 'operator')}
                className="copy-btn"
                data-copy="operator"
                title="Copy operator address"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeWidth="2"/>
                </svg>
              </button>
            </div>
          )}
          
          {permData.amount && (
            <div className="detail-row">
              <span className="detail-label">Amount:</span>
              <span className="detail-value">{permData.amount}</span>
            </div>
          )}
          
          {permData.tokenId && (
            <div className="detail-row">
              <span className="detail-label">Token ID:</span>
              <span className="detail-value">#{permData.tokenId}</span>
            </div>
          )}
        </div>

        {isExpanded && revocationSteps.length > 0 && (
          <div className="revocation-steps">
            <h5>How to Revoke:</h5>
            <ol>
              {revocationSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="card-footer">
          <a 
            href={getTransactionLink(permData.transactionHash)} 
            target="_blank" 
            rel="noopener noreferrer"
            className="tx-link"
          >
            View Transaction on Etherscan →
          </a>
          <span className="timestamp">
            {new Date(permData.timestamp * 1000).toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
}

export default PermissionCard;

