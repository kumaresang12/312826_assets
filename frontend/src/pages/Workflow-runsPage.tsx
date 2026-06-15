import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_workflow_runs } from '../api-client';
import type { WorkflowRunResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function WorkflowRunsPage() {
  const navigate = useNavigate();
  const [runs, setRuns] = useState<WorkflowRunResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_workflow_runs();
      setRuns(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRuns(); }, []);

  const columns: Column<WorkflowRunResponse>[] = [
    { key: 'id', header: 'ID', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'workflow_id', header: 'Workflow ID', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'started_at', header: 'Started', render: (v) => v ? String(v) : '-' },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/workflow-runs/${row.id}`)}>View</button>
    )}
  ];

  if (loading) return <div className="loading">Loading workflow runs...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Workflow Runs</h1>
      </div>
      {runs.length === 0 ? (
        <div className="empty">No workflow runs found.</div>
      ) : (
        <DataTable<WorkflowRunResponse> data={runs} columns={columns} />
      )}
    </div>
  );
}