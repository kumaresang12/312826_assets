import { useState, useEffect } from 'react';
import { verify_company } from '../api-client';
import type { CompanyResponse } from '../types';

export default function VerifyPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleVerify = async (companyId: string, status: 'verified' | 'rejected', notes?: string) => {
    setLoading(true);
    setError(null);
    try {
      await verify_company(companyId, { verification_status: status, notes });
      setToast(`Company ${status} successfully`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Company Verification</h1>
        <p className="page-subtitle">Verify or reject company registrations</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <div className="card">
        <div className="card-content">
          <div className="empty-state">
            <p>Use the Companies page to verify company registrations</p>
          </div>
        </div>
      </div>
    </div>
  );
}