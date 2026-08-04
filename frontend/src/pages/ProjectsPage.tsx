import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse } from '../types';
import { get_projects } from '../api-client';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_projects();
      setProjects(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number | null) => 
    amount !== null ? `$${amount.toFixed(2)}` : 'N/A';

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    { key: 'budget', header: 'Budget', render: (value) => formatCurrency(Number(value)) },
    { key: 'spent', header: 'Spent', render: (value) => formatCurrency(Number(value)) },
    { key: 'created_at', header: 'Created', render: (value) => formatDate(String(value)) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Available projects for expense allocation</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found."
      />
    </div>
  );
}