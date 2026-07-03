import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_page_views } from '../api-client';
import { PageViewResponse, PageViewsParams } from '../types';

export default function PageViewsPage() {
  const [data, setData] = useState<PageViewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagePath, setPagePath] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const pagePathOptions = ['/', '/features', '/testimonials'];

  const loadPageViews = async () => {
    try {
      setLoading(true);
      const params: PageViewsParams = {};
      if (pagePath) params.page_path = pagePath;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const response = await get_page_views(params);
      setData(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPageViews();
  }, [pagePath, dateFrom, dateTo]);

  const columns: Column<PageViewResponse>[] = [
    {
      key: 'page_path',
      header: 'Page Path',
    },
    {
      key: 'views',
      header: 'Views',
    },
    {
      key: 'unique_visitors',
      header: 'Unique Visitors',
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Page Views Analytics</h1>
        <p className="page-subtitle">Track page performance and visitor metrics</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Page Path</label>
            <select
              className="select"
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
            >
              <option value="">All pages</option>
              {pagePathOptions.map(path => (
                <option key={path} value={path}>{path}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              className="input"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              className="input"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary" onClick={loadPageViews}>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable data={data} columns={columns} />
        )}
      </div>
    </div>
  );
}