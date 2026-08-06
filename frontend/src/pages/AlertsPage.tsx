import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_alerts } from '../api-client';
import type { Alert, AlertListParams } from '../types';
export default function AlertsPage() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const loadAlerts = async (params: AlertListParams) => {
    setLoading(true);
    try {
      const res = await get_dashboard_alerts(params);
      setAlerts(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadAlerts({ page, page_size: 20 }); }, [page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Alerts</h1>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading alerts...</div> : alerts.length === 0 ? (
          <div className="empty-state">No active alerts</div>
        ) : (
          <>
            {alerts.map(alert => (
              <div key={alert.id} className="alert-item">
                <div className={`alert-severity ${alert.severity}`} />
                <div className="alert-content">
                  <div className="alert-message">{alert.message}</div>
                  <div className="alert-meta">
                    <span className="alert-link" onClick={() => navigate(`/workers/${alert.worker_id}`)}>{alert.worker_name}</span>
                    {' • '}
                    {alert.related_item_name}
                    {' • '}
                    {new Date(alert.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
            <div className="pagination">
              <span className="pagination-info">Showing {alerts.length} of {total} alerts</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}