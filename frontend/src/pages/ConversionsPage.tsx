import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_conversions, delete_conversion, clear_conversions } from '../api-client';
import type { ConversionResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getSessionId(): string {
  return localStorage.getItem('tz_session_id') || '';
}
export default function ConversionsPage() {
  const navigate = useNavigate();
  const sessionId = getSessionId();
  const [conversions, setConversions] = useState<ConversionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize] = useState(10);
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    const load = async () => {
      setLoading(true);
      try {
        const data = await list_conversions({ session_id: sessionId, page, page_size: pageSize });
        setConversions(data.items);
        setTotal(data.total);
      } catch (e) {
        setToast((e as Error).message);
        setTimeout(() => setToast(null), 3000);
      }
      setLoading(false);
    };
    load();
  }, [sessionId, page, pageSize]);
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this conversion from history?')) return;
    setDeleting(id);
    try {
      await delete_conversion(id);
      setConversions(prev => prev.filter(c => c.id !== id));
      setTotal(prev => prev - 1);
      setToast('Conversion deleted');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
    setDeleting(null);
  };
  const handleClearAll = async () => {
    if (!window.confirm('Clear all conversion history? This cannot be undone.')) return;
    setClearing(true);
    try {
      await clear_conversions(sessionId);
      setConversions([]);
      setTotal(0);
      setToast('History cleared');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
    setClearing(false);
  };
  const handleUseAgain = (conv: ConversionResponse) => {
    navigate(`/convert?source=${encodeURIComponent(conv.source_timezone)}&target=${encodeURIComponent(conv.target_timezone)}&datetime=${encodeURIComponent(conv.input_datetime)}`);
  };
  const columns: Column<ConversionResponse>[] = [
    { key: 'input_datetime', header: 'Input', render: (_, row) => (
      <div>
        <div style={{ fontWeight: 500 }}>{row.input_datetime}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{row.source_timezone} ({row.source_abbreviation})</div>
      </div>
    )},
    { key: 'converted_datetime', header: 'Converted', render: (_, row) => (
      <div>
        <div style={{ fontWeight: 500 }}>{row.converted_datetime}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{row.target_timezone} ({row.target_abbreviation})</div>
      </div>
    )},
    { key: 'time_difference', header: 'Difference', render: (v) => (
      <span className={Number(v) >= 0 ? 'offset-positive' : 'offset-negative'}>{String(v)}</span>
    )},
    { key: 'created_at', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleUseAgain(row)} title="Use Again">🔄</button>
        <button
          className="btn btn-ghost btn-sm btn-icon"
          onClick={() => handleDelete(row.id)}
          disabled={deleting === row.id}
          title="Delete"
        >
          {deleting === row.id ? '⏳' : '🗑️'}
        </button>
      </div>
    )},
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Conversion History</h1>
            <p className="page-subtitle">View and manage your past conversions</p>
          </div>
          {conversions.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={handleClearAll} disabled={clearing}>
              {clearing ? '⏳ Clearing...' : '🗑️ Clear All'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <DataTable
          data={conversions}
          columns={columns}
          loading={loading}
          emptyMessage="No conversions yet. Start by converting a time above."
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
            >
              ← Prev
            </button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button
              className="pagination-btn"
              onClick={() => setPage(p => p + 1)}
              disabled={page === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}