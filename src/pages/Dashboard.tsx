import React from 'react';

// ✅ Add this interface definition
interface DashboardProps {
  userEmail: string;
}

export default function Dashboard({ userEmail }: DashboardProps) {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'rgba(0, 0, 0, 0.4)', // dark overlay
    }}>
      <div className="dashboard-layout">
        <div className="user-profile">
          <p className="username">{userEmail ? userEmail.split('@')[0] : 'Guest User'}</p>
          <p className="role">Sustainability Member</p>
        </div>
      </div>
    </div>
  );
}