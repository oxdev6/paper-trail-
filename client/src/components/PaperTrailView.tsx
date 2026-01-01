import { useState, useMemo } from 'react';
import type { WalletPaperTrail } from '../types';
import PermissionCard from './PermissionCard';
import StatsDashboard from './StatsDashboard';
import FilterBar from './FilterBar';
import type { RiskFilter, TypeFilter, StatusFilter } from './FilterBar';
import { copyToClipboard, showCopyFeedback } from '../utils/copyToClipboard';

interface PaperTrailViewProps {
  paperTrail: WalletPaperTrail;
}

function PaperTrailView({ paperTrail }: PaperTrailViewProps) {
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleCopyAddress = async (address: string) => {
    const success = await copyToClipboard(address);
    if (success) {
      const element = document.querySelector('.address-copy-btn') as HTMLElement;
      if (element) showCopyFeedback(element);
    }
  };

  const filteredPermissions = useMemo(() => {
    let filtered = paperTrail.permissions;

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(p => {
        const perm = p.permission as any;
        const isActive = perm.type?.includes('PERMIT') 
          ? !perm.isExpired 
          : perm.isActive;
        return statusFilter === 'active' ? isActive : !isActive;
      });
    }

    // Filter by risk level
    if (riskFilter !== 'all') {
      filtered = filtered.filter(p => p.riskLevel === riskFilter);
    }

    // Filter by type
    if (typeFilter !== 'all') {
      filtered = filtered.filter(p => {
        const type = p.permission.type;
        if (typeFilter === 'ERC20') return type.includes('ERC20');
        if (typeFilter === 'ERC721') return type.includes('ERC721');
        if (typeFilter === 'ERC1155') return type.includes('ERC1155');
        if (typeFilter === 'OPERATOR') return type.includes('OPERATOR');
        if (typeFilter === 'PERMIT') return type.includes('PERMIT');
        return true;
      });
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p => {
        const perm = p.permission as any;
        return (
          p.summary.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          (perm.tokenName && perm.tokenName.toLowerCase().includes(query)) ||
          (perm.tokenSymbol && perm.tokenSymbol.toLowerCase().includes(query)) ||
          (perm.spenderName && perm.spenderName.toLowerCase().includes(query)) ||
          (perm.operatorName && perm.operatorName.toLowerCase().includes(query)) ||
          perm.tokenAddress.toLowerCase().includes(query) ||
          (perm.spender && perm.spender.toLowerCase().includes(query)) ||
          (perm.operator && perm.operator.toLowerCase().includes(query))
        );
      });
    }

    return filtered;
  }, [paperTrail.permissions, riskFilter, typeFilter, statusFilter, searchQuery]);

  const activePermissions = filteredPermissions.filter(p => {
    const perm = p.permission as any;
    if (perm.type?.includes('PERMIT')) {
      return !perm.isExpired;
    }
    return perm.isActive;
  });

  const revokedPermissions = filteredPermissions.filter(p => {
    const perm = p.permission as any;
    if (perm.type?.includes('PERMIT')) {
      return perm.isExpired;
    }
    return !perm.isActive;
  });

  return (
    <div className="paper-trail-view">
      <div className="trail-header">
        <div className="header-main">
          <div>
            <h2>Paper Trail</h2>
            <div className="address-display">
              <code className="address-code">{paperTrail.address}</code>
              <button
                onClick={() => handleCopyAddress(paperTrail.address)}
                className="address-copy-btn"
                title="Copy address"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeWidth="2"/>
                </svg>
              </button>
            </div>
          </div>
          <div className="trail-stats">
            <div className="stat">
              <span className="stat-label">Active</span>
              <span className="stat-value active">{paperTrail.totalActive}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Revoked</span>
              <span className="stat-value revoked">{paperTrail.totalRevoked}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Total</span>
              <span className="stat-value">{paperTrail.permissions.length}</span>
            </div>
          </div>
        </div>
      </div>

      <StatsDashboard paperTrail={paperTrail} />

      <FilterBar
        onRiskFilterChange={setRiskFilter}
        onTypeFilterChange={setTypeFilter}
        onStatusFilterChange={setStatusFilter}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
        riskFilter={riskFilter}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        resultCount={filteredPermissions.length}
      />

      {filteredPermissions.length === 0 ? (
        <div className="empty-state">
          <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="11" cy="11" r="8" strokeWidth="2"/>
            <path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <p>No permissions match your filters.</p>
          <p className="empty-subtitle">Try adjusting your search or filter criteria.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setRiskFilter('all');
              setTypeFilter('all');
              setStatusFilter('all');
            }}
            className="clear-filters-btn"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          {activePermissions.length > 0 && (
            <section className="permissions-section">
              <h3>Active Permissions ({activePermissions.length})</h3>
              <p className="section-description">
                These permissions are currently active and allow others to act on your behalf.
              </p>
              <div className="permissions-grid">
                {activePermissions.map((permission, idx) => (
                  <PermissionCard key={`active-${idx}`} permission={permission} />
                ))}
              </div>
            </section>
          )}

          {revokedPermissions.length > 0 && (
            <section className="permissions-section">
              <h3>Revoked Permissions ({revokedPermissions.length})</h3>
              <p className="section-description">
                These permissions have been revoked or are no longer active.
              </p>
              <div className="permissions-grid">
                {revokedPermissions.map((permission, idx) => (
                  <PermissionCard key={`revoked-${idx}`} permission={permission} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {paperTrail.permissions.length === 0 && (
        <div className="empty-state">
          <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M9 12l2 2 4-4" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="12" cy="12" r="10" strokeWidth="2"/>
          </svg>
          <p>No permissions found for this wallet.</p>
          <p className="empty-subtitle">This wallet has no active approvals or operator permissions.</p>
        </div>
      )}
    </div>
  );
}

export default PaperTrailView;

