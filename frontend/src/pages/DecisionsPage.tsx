import { useState, useEffect } from 'react';
import { list_decisions } from '../api-client';
import type { DecisionResponse, DecisionListParams } from '../types';
import { DECISION_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DecisionsPage() {
  const [decisions, setDecisions] = useState<DecisionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DecisionListParams>({});

  const load = async (params: DecisionListParams) => {
    setLoading(true);
    try {
      const data = await list_decisions(params);
      setDecisions(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  const getDecisionPill = (type: string) => {
    const map: Record<string, string> = { approve: 'pill-green', reject: 'pill-red', request_info: 'pill-yellow' };
    return <span className={`pill ${map[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US');

  const columns: Column<DecisionResponse>[] = [
    { key: 'decision_type', header: 'Decision', render: v => getDecisionPill(v as string) },
    { key: 'decided_by_name', header: 'Decided By' },
    { key: 'notes', header: 'Notes', render: v => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'created_at', header: 'Date', render: v => formatDateTime(v as string) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Decisions</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Decision Type</label>
          <select
            value={filters.decision_type || ''}
            onChange={e => setFilters(f => ({ ...f, decision_type: e.target.value as DecisionListParams['decision_type'] || undefined }))}
          >
            <option value="">All</option>
            {DECISION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading decisions...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : (
          <DataTable data={decisions} columns={columns} />
        )}
      </div>
    </div>
  );
}