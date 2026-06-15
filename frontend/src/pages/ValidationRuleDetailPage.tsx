import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_validation_rule } from '../api-client';
import type { ValidationRuleResponse } from '../types';

export default function ValidationRuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [rule, setRule] = useState<ValidationRuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_validation_rule(id);
        setRule(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading validation rule...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!rule) return <div className="empty">Validation rule not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Validation Rule Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {rule.id}</div>
        <div className="detail-row"><strong>Name:</strong> {rule.name}</div>
        <div className="detail-row"><strong>Rule Type:</strong> {rule.rule_type}</div>
        <div className="detail-row"><strong>Active:</strong> {rule.is_active ? 'Yes' : 'No'}</div>
        <div className="detail-row"><strong>Description:</strong> {rule.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {rule.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {rule.updated_at}</div>
        {rule.error_message && (
          <div className="detail-row"><strong>Error Message Template:</strong> {rule.error_message}</div>
        )}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}