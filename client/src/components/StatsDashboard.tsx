import type { WalletPaperTrail } from '../types';

interface StatsDashboardProps {
  paperTrail: WalletPaperTrail;
}

function StatsDashboard({ paperTrail }: StatsDashboardProps) {
  const highRisk = paperTrail.permissions.filter(p => p.riskLevel === 'high' && (p.permission as any).isActive).length;
  const mediumRisk = paperTrail.permissions.filter(p => p.riskLevel === 'medium' && (p.permission as any).isActive).length;
  const lowRisk = paperTrail.permissions.filter(p => p.riskLevel === 'low' && (p.permission as any).isActive).length;

  const erc20Count = paperTrail.permissions.filter(p => p.permission.type.includes('ERC20')).length;
  const erc721Count = paperTrail.permissions.filter(p => p.permission.type.includes('ERC721')).length;
  const erc1155Count = paperTrail.permissions.filter(p => p.permission.type.includes('ERC1155')).length;

  return (
    <div className="stats-dashboard">
      <div className="stats-grid">
        <div className="stat-card risk-high">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" strokeWidth="2"/>
              <line x1="12" y1="9" x2="12" y2="13" strokeWidth="2" strokeLinecap="round"/>
              <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-number">{highRisk}</div>
            <div className="stat-label">High Risk</div>
          </div>
        </div>
        
        <div className="stat-card risk-medium">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeWidth="2"/>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-number">{mediumRisk}</div>
            <div className="stat-label">Medium Risk</div>
          </div>
        </div>
        
        <div className="stat-card risk-low">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <polyline points="20 6 9 17 4 12" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-number">{lowRisk}</div>
            <div className="stat-label">Low Risk</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <line x1="18" y1="20" x2="18" y2="10" strokeWidth="2"/>
              <line x1="12" y1="20" x2="12" y2="4" strokeWidth="2"/>
              <line x1="6" y1="20" x2="6" y2="14" strokeWidth="2"/>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-number">{paperTrail.totalActive}</div>
            <div className="stat-label">Active Total</div>
          </div>
        </div>
      </div>

      <div className="token-breakdown">
        <h4>Permission Types</h4>
        <div className="breakdown-items">
          <div className="breakdown-item">
            <span className="breakdown-label">ERC-20</span>
            <span className="breakdown-value">{erc20Count}</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">ERC-721</span>
            <span className="breakdown-value">{erc721Count}</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">ERC-1155</span>
            <span className="breakdown-value">{erc1155Count}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StatsDashboard;

