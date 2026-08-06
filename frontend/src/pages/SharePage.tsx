import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_share_link } from '../api-client';
import type { ShareLinkResponse, CalculationType } from '../types';
export default function SharePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [shareData, setShareData] = useState<ShareLinkResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!code) return;
    const load = async () => {
      try {
        const data = await get_share_link(code);
        setShareData(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [code]);
  const handleOpenCalculator = () => {
    if (shareData) {
      navigate(`/calculator/${shareData.calculation_type}`);
    }
  };
  if (loading) {
    return (
      <div className="card">
        <div className="loading">Loading shared calculation...</div>
      </div>
    );
  }
  if (error || !shareData) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">❌</div>
          <div className="empty-state-text">{error || 'Share link not found'}</div>
          <button className="btn btn-primary" onClick={() => navigate('/calculator/age')}>
            Go to Calculator
          </button>
        </div>
      </div>
    );
  }
  const getCalculatorName = (type: CalculationType) => {
    const names = { age: 'Age Calculator', anniversary: 'Anniversary Calculator', elapsed: 'Elapsed Time Calculator' };
    return names[type];
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shared Calculation</h1>
        <p className="page-subtitle">Someone shared a calculation with you</p>
      </div>
      <div className="card">
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>🔗</div>
          <h2 style={{ marginBottom: 12 }}>{getCalculatorName(shareData.calculation_type)}</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
            Shared on {new Date(shareData.created_at).toLocaleDateString()}
          </p>
          <div style={{ background: 'var(--bg)', padding: 20, borderRadius: 8, marginBottom: 24, textAlign: 'left' }}>
            <h4 style={{ marginBottom: 12, fontSize: 14, color: 'var(--text-muted)' }}>Parameters</h4>
            <pre style={{ fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {JSON.stringify(shareData.parameters, null, 2)}
            </pre>
          </div>
          <button className="btn btn-primary" onClick={handleOpenCalculator}>
            Open in Calculator
          </button>
        </div>
      </div>
    </div>
  );
}