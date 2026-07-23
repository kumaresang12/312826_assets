import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">SA</div>
          <h1 className="auth-title">Student Attendance</h1>
          <p className="auth-subtitle">Tracking System</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
