/**
 * API utility with better error handling and retry logic
 */

// Use empty string to go through Vite proxy in development
const API_URL = import.meta.env.VITE_API_URL || '';

export async function fetchPaperTrail(address: string, signal?: AbortSignal): Promise<any> {
  const url = `${API_URL}/api/paper-trail/${address}`;
  
  try {
    const response = await fetch(url, {
      signal,
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new Error('Cannot connect to server. Please ensure the backend is running on port 3001.');
    }
    
    throw error;
  }
}

export async function checkServerHealth(): Promise<boolean> {
  try {
    // Use relative URL to go through Vite proxy
    const url = `${API_URL}/api/health`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      // Add timeout for health check
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });
    return response.ok;
  } catch (error) {
    console.error('Health check failed:', error);
    return false;
  }
}

