import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_submission_history } from '../api-client';
import type { IdentitySubmissionResponse, SubmissionHistoryResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function DashboardPage() {
  const [data, setData] = useState<SubmissionHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await get_submission_history({ page: 1, page_size: 5 });
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const getStatusCounts = () => {
    if (!data) return {};
    const counts = data.items.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return counts;
  };

  const handleStatusClick = (status: string) => {
    navigate(`/history?status=${status}`);
  };

  const handleRowClick = (item: IdentitySubmissionResponse) => {
    navigate(`/history/${item.id}`);
  };

  const columns: Column<IdentitySubmissionResponse>[] = [
    { key: 'document_type', header: 'Type' },
    { key: 'file_name', header: 'File' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="form-error">Error: {error}</p>
      </div>
    );
  }

  const statusCounts = getStatusCounts();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of document submissions</p>
      </div>

      <div className="stats-grid">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div
            key={status}
            className="stat-card"
            onClick={() => handleStatusClick(status)}
          >
            <div className="stat-value">{count}</div>
            <div className="stat-label">{status.replace('_', ' ')}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Submissions</h2>
        </div>
        <div className="card-content">
          {data && data.items.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={String(col.key)}>{col.header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => handleRowClick(item)}
                    style={{ cursor: 'pointer' }}
                  >
                    {columns.map((col) => (
                      <td key={String(col.key)}>
                        {col.render ? col.render(item[col.key], item) : String(item[col.key] || '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <p>No submissions found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}