import React, { useState, useEffect } from 'react';

export default function App() {
  // Set initial state to false so it always checks storage first
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if the specific 'eco_authenticated' key exists
    const authStatus = localStorage.getItem('eco_authenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      setUserName(localStorage.getItem('eco_username') || 'User');
    }
    setLoading(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim()) {
      localStorage.setItem('eco_authenticated', 'true');
      localStorage.setItem('eco_username', userName);
      setIsAuthenticated(true);
    }
  };

  if (loading) return <div>Loading...</div>;

  // Keep track of the last 7 logs for the chart
const [history, setHistory] = useState<any[]>(() => {
  const saved = localStorage.getItem('eco_history');
  return saved ? JSON.parse(saved) : [];
});

  // If NOT authenticated, force the Login UI
  if (!isAuthenticated) {
    return (
      <div style={{ padding: '50px', textAlign: 'center' }}>
        <h1>🌲 ECOTRACK Login</h1>
        <form onSubmit={handleLogin}>
          <input 
            type="text" 
            placeholder="Enter your username" 
            value={userName}
            onChange={(e) => setUserName(e.target.value)} 
          />
          <button type="submit">Start Tracking</button>
        </form>
      </div>
    );
  }

  // If authenticated, show the Dashboard
  return (
    <div style={{ padding: '20px' }}>
      <h1>Welcome back, {userName}!</h1>
      <button onClick={() => {
        localStorage.clear();
        window.location.reload(); // Force full refresh to reset everything
      }}>
        Logout & Reset
      </button>
    </div>
  );
}