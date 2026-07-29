import { useState, useEffect } from 'react'
import { get_remediation_actions, update_remediation_action, get_incidents } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { RemediationActionResponse, RemediationActionListParams, RemediationActionUpdate, IncidentResponse } from '../types'
import { REMEDIATION_STATUS_OPTIONS, ACTION_TYPE_OPTIONS } from '../types'

export default function RemediationActionsPage() {
  const [actions, setActions] = useState<RemediationActionResponse[]>([]);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RemediationActionListParams>({
    page: 1,
    page_size: 20
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  const loadActions = async (params: RemediationActionListParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_remediation_actions(params);
      setActions(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadIncidents = async () => {
    try {
      const data = await get_incidents({ page_size: 100 });
      setIncidents(data.items);
    } catch (err) {
      console.error('Failed to load incidents:', err);
    }
  };

  useEffect(() => {
    loadActions(filters);
    loadIncidents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleStatusUpdate = async (actionId: string, status: 'approved' | 'cancelled', approvalNotes?: string) => {
    try {
      const updateData: RemediationActionUpdate = {
        status,
        approval_notes: approvalNotes
      };
      const updated = await update_remediation_action(actionId, updateData);
      setActions(prev => prev.map(action => action.id === updated.id ? updated : action));
      setToast(`Action ${status} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getIncidentTitle = (incidentId: string) => {
    const incident = incidents.find(inc => inc.id === incidentId);
    return incident ? incident.title : 'Unknown Incident';
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString();
  };

  const formatRiskScore = (score: number | null | undefined) => {
    if (!score) return 'N/A';
    if (score <= 0.33) return <span className="status-pill" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>Low</span>;
    if (score <= 0.66) return <span className="status-pill" style={{ backgroundColor: '#fefce8', color: '#ca8a04' }}>Medium</span>;
    return <span className="status-pill" style={{ backgroundColor: '#fef2f2', color: '#dc2626' }}>High</span>;
  };

  const columns: Column<RemediationActionResponse>[] = [
    {
      key: 'action_type',
      header: 'Action Type',
      render: (value) => String(value).replace(/_/g, ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => {
        const canUpdate = ['pending'].includes(String(value));
        if (canUpdate) {
          return (
            <select
              className="form-select"
              value={String(value)}
              onChange={(e) => {
                const newStatus = e.target.value as 'approved' | 'cancelled';
                if (newStatus !== value) {
                  handleStatusUpdate(row.id, newStatus);
                }
              }}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="cancelled">Cancelled</option>
            </select>
          );
        }
        return <span className={`status-pill action-${String(value)}`}>{String(value)}</span>;
      }
    },
    {
      key: 'incident_id',
      header: 'Incident',
      render: (value) => getIncidentTitle(String(value))
    },
    {
      key: 'risk_score',
      header: 'Risk Score',
      render: (value, row) => formatRiskScore(row.risk_score)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'executed_at',
      header: 'Executed',
      render: (value, row) => formatDate(row.executed_at)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-secondary btn-sm">
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Remediation Actions</h1>
        <p className="page-subtitle">Monitor and approve automated remediation workflows</p>
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
          <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▶</span>
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                multiple 
                className="form-select"
                value={filters.status || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, status: values as any }));
                }}
              >
                {REMEDIATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Action Type</label>
              <select 
                multiple 
                className="form-select"
                value={filters.action_type || []}
                onChange={(e) => {
                  const values = Array.from(e.target.selectedOptions, option => option.value);
                  setFilters(prev => ({ ...prev, action_type: values as any }));
                }}
              >
                {ACTION_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Incident</label>
              <select
                className="form-select"
                value={filters.incident_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, incident_id: e.target.value || undefined }))}
              >
                <option value="">All Incidents</option>
                {incidents.map(incident => (
                  <option key={incident.id} value={incident.id}>
                    {incident.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Remediation Actions</h2>
          <button className="btn btn-secondary" onClick={() => loadActions(filters)}>
            Refresh
          </button>
        </div>
        <DataTable
          data={actions}
          columns={columns}
          loading={loading}
          emptyMessage="No remediation actions found"
        />
      </div>

      {error && (
        <div className="toast error">
          {error}
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}