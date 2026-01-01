import { useState } from 'react';

export type RiskFilter = 'all' | 'high' | 'medium' | 'low';
export type TypeFilter = 'all' | 'ERC20' | 'ERC721' | 'ERC1155' | 'OPERATOR' | 'PERMIT';
export type StatusFilter = 'all' | 'active' | 'revoked';

interface FilterBarProps {
  onRiskFilterChange: (filter: RiskFilter) => void;
  onTypeFilterChange: (filter: TypeFilter) => void;
  onStatusFilterChange: (filter: StatusFilter) => void;
  onSearchChange: (query: string) => void;
  searchQuery: string;
  riskFilter: RiskFilter;
  typeFilter: TypeFilter;
  statusFilter: StatusFilter;
  resultCount: number;
}

function FilterBar({
  onRiskFilterChange,
  onTypeFilterChange,
  onStatusFilterChange,
  onSearchChange,
  searchQuery,
  riskFilter,
  typeFilter,
  statusFilter,
  resultCount,
}: FilterBarProps) {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div className="filter-bar">
      <div className="filter-header">
        <div className="search-box">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="11" cy="11" r="8" strokeWidth="2"/>
            <path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Search permissions..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="clear-search"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
        
        <div className="filter-controls">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`filter-toggle ${showFilters ? 'active' : ''}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" strokeWidth="2"/>
            </svg>
            Filters
          </button>
          <div className="result-count">{resultCount} result{resultCount !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {showFilters && (
        <div className="filter-panel">
          <div className="filter-group">
            <label>Risk Level</label>
            <div className="filter-buttons">
              {(['all', 'high', 'medium', 'low'] as RiskFilter[]).map((risk) => (
                <button
                  key={risk}
                  onClick={() => onRiskFilterChange(risk)}
                  className={`filter-btn ${riskFilter === risk ? 'active' : ''} risk-${risk}`}
                >
                  {risk.charAt(0).toUpperCase() + risk.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label>Permission Type</label>
            <div className="filter-buttons">
              {(['all', 'ERC20', 'ERC721', 'ERC1155', 'OPERATOR', 'PERMIT'] as TypeFilter[]).map((type) => (
                <button
                  key={type}
                  onClick={() => onTypeFilterChange(type)}
                  className={`filter-btn ${typeFilter === type ? 'active' : ''}`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label>Status</label>
            <div className="filter-buttons">
              {(['all', 'active', 'revoked'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  onClick={() => onStatusFilterChange(status)}
                  className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FilterBar;

