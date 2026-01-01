import { useState, useCallback, useEffect } from 'react';
import './App.css';
import WalletInput from './components/WalletInput';
import PaperTrailView from './components/PaperTrailView';
import ErrorBoundary from './components/ErrorBoundary';
import type { WalletPaperTrail } from './types';
import { parseApiError, isRateLimitError } from './utils/errorHandler';
import { fetchPaperTrail, checkServerHealth } from './utils/api';

interface ErrorState {
  message: string;
  code?: string;
  retryAfter?: number;
}

function App() {
  const [paperTrail, setPaperTrail] = useState<WalletPaperTrail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  // Check server health on mount
  useEffect(() => {
    checkServerHealth().then(setServerOnline);
  }, []);

  const handleAnalyze = useCallback(async (address: string) => {
    setLoading(true);
    setError(null);
    setPaperTrail(null);

    // Check server health first
    const isOnline = await checkServerHealth();
    if (!isOnline) {
      setError({
        message: 'Backend server is not responding. Please ensure it is running on port 3001.',
        code: 'SERVER_OFFLINE',
      });
      setLoading(false);
      setServerOnline(false);
      return;
    }
    setServerOnline(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 180000); // 3 minute timeout

      const data = await fetchPaperTrail(address, controller.signal);
      clearTimeout(timeoutId);

      setPaperTrail(data);
      setError(null);
    } catch (err: any) {
      const errorMessage = err.message || parseApiError(err);
      setError({
        message: errorMessage,
        code: err.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <ErrorBoundary>
      <div className="app">
        <header className="app-header">
          <h1>Paper Trail</h1>
          <p className="subtitle">A Human-Readable Memory Layer for Ethereum Wallets</p>
        </header>

        <main className="app-main">
          {serverOnline === false && (
            <div className="server-warning">
              <p>Backend server appears to be offline. Please start it with: <code>npm run dev:server</code></p>
            </div>
          )}
          
          <WalletInput onAnalyze={handleAnalyze} disabled={loading} />
          
          {loading && (
            <div className="loading">
              <div className="spinner"></div>
              <p>Analyzing wallet history...</p>
              <p className="loading-hint">Scanning blockchain events. This may take 30-60 seconds for active wallets.</p>
              <div className="loading-steps">
                <div className="loading-step">Scanning approval events...</div>
                <div className="loading-step">Checking operator permissions...</div>
                <div className="loading-step">Analyzing permissions...</div>
              </div>
            </div>
          )}

          {error && (
            <div className={`error ${error.code ? `error-${error.code.toLowerCase()}` : ''}`}>
              <div className="error-content">
                <svg className="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                  <line x1="12" y1="8" x2="12" y2="12" strokeWidth="2" strokeLinecap="round"/>
                  <line x1="12" y1="16" x2="12.01" y2="16" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                <div className="error-text">
                  <p className="error-message">{error.message}</p>
                  {error.retryAfter && (
                    <p className="error-retry">
                      Please try again in {Math.ceil(error.retryAfter)} seconds.
                    </p>
                  )}
                  {isRateLimitError({ error: { code: error.code } }) && (
                    <p className="error-hint">
                      You've made too many requests. Please wait a moment before trying again.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {paperTrail && (
            <PaperTrailView paperTrail={paperTrail} />
          )}
        </main>

        <footer className="app-footer">
          <p>
            Paper Trail is an open-source public good. 
            <a href="https://github.com" target="_blank" rel="noopener noreferrer"> View on GitHub</a>
          </p>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
