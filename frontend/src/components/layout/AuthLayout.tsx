import React from 'react';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Student Records</h1>
          <p>Management System</p>
        </div>
        {children}
      </div>
    </div>
  );
}
