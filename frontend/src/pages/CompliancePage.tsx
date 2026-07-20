import { useEffect, useState } from 'react';
import { get_compliance_queue, verify_document, bulk_approve_documents } from '../api-client';
import { PRIORITY_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import type { ComplianceQueueResponse, ComplianceQueueItem, Priority, DocumentType, ComplianceQueueParams, CreateVerificationInput } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function CompliancePage() {
  const [data, setData] = useState<ComplianceQueueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showReasonModal, setShowReasonModal] = useState<{ id: string; action: 'reject' | 'flag' } | null>(null);
  const [reason, setReason] = useState('');

  const [filters, setFilters] = useState<ComplianceQueueParams>({
    page: 1,
    page_size: 20,
    priority: [],
    document_type: undefined
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const response = await get_compliance_queue(filters);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateFilters = (newFilters: Partial<ComplianceQueueParams>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handlePriorityChange = (priority: Priority, checked: boolean) => {
    const currentPriorities = filters.priority || [];
    if (checked) {
      updateFilters({ priority: [...currentPriorities, priority] });
    } else {
      updateFilters({ priority: currentPriorities.filter(p => p !== priority) });
    }
  };

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      const verificationData: CreateVerificationInput = {
        action: 'approve',
        reason: 'Document approved by compliance officer'
      };
      await verify_document(id, verificationData);
      setToast('Document approved successfully');
      
      if (data) {
        setData({
          ...data,
          items: data.items.map(item => 
            item.id === id ? { ...item, status: 'verified' } : item
          )
        });
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectOrFlag = async () => {
    if (!showReasonModal || !reason.trim()) return;
    
    setActionLoading(showReasonModal.id);
    try {
      const verificationData: CreateVerificationInput = {
        action: showReasonModal.action,
        reason: reason.trim()
      };
      await verify_document(showReasonModal.id, verificationData);
      setToast(`Document ${showReasonModal.action}ed successfully`);
      
      if (data) {
        const newStatus = showReasonModal.action === 'reject' ? 'rejected' : 'flagged';
        setData({
          ...data,
          items: data.items.map(item => 
            item.id === showReasonModal.id ? { ...item, status: newStatus } : item
          )
        });
      }
      
      setShowReasonModal(null);
      setReason('');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.size === 0) return;
    
    const confirmed = window.confirm(`Approve ${selectedIds.size} selected documents?`);
    if (!confirmed) return;

    setActionLoading('bulk');
    try {
      const result = await bulk_approve_documents({
        submission_ids: Array.from(selectedIds),
        reason: 'Bulk approved by compliance officer'
      });
      
      setToast(`${result.approved_count} documents approved successfully`);
      setSelectedIds(new Set());
      
      if (data) {
        setData({
          ...data,
          items: data.items.map(item => 
            selectedIds.has(item.id) ? { ...item, status: 'verified' } : item
          )
        });
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && data) {
      setSelectedIds(new Set(data.items.map(item => item.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const columns: Column<ComplianceQueueItem>[] = [
    {
      key: 'id',
      header: (
        <input
          type="checkbox"
          className="checkbox"
          checked={data?.items && data.items.length > 0 && selectedIds.size === data.items.length}
          onChange={(e) => handleSelectAll(e.target.checked)}
        />
      ) as any,
      render: (_, row) => (
        <input
          type="checkbox"
          className="checkbox"
          checked={selectedIds.has(row.id)}
          onChange={(e) => handleSelectItem(row.id, e.target.checked)}
        />
      )
    },
    { key: 'user_email', header: 'User Email' },
    {
      key: 'document_type',
      header: 'Document Type',
      render: (value) => String(value).replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
    },
    { key: 'days_pending', header: 'Days Pending' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`status-badge priority-${value}`}>{String(value)}</span>
      )
    },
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
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleApprove(row.id)}
            disabled={actionLoading === row.id || row.status === 'verified'}
          >
            {actionLoading === row.id ? 'Approving...' : 'Approve'}
          </button>
          <button
            className="btn btn-sm btn-error"
            onClick={() => setShowReasonModal({ id: row.id, action: 'reject' })}
            disabled={actionLoading === row.id || row.status === 'rejected'}
          >
            Reject
          </button>
          <button
            className="btn btn-sm btn-warning"
            onClick={() => setShowReasonModal({ id: row.id, action: 'flag' })}
            disabled={actionLoading === row.id || row.status === 'flagged'}
          >
            Flag
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Queue</h1>
        <p className="page-subtitle">Review and verify document submissions</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <div className="checkbox-group">
            {PRIORITY_OPTIONS.map((priority) => (
              <div key={priority} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={(filters.priority || []).includes(priority)}
                  onChange={(e) => handlePriorityChange(priority, e.target.checked)}
                />
                <label>{priority.replace(/\b\w/g, l => l.toUpperCase())}</label>
              </div>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => updateFilters({ document_type: e.target.value as DocumentType || undefined })}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {selectedIds.size > 0 && (
          <button
            className="btn btn-primary"
            onClick={handleBulkApprove}
            disabled={actionLoading === 'bulk'}
          >
            {actionLoading === 'bulk' ? 'Approving...' : `Bulk Approve (${selectedIds.size})`}
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading compliance queue...</p>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-content">
            <p className="form-error">Error: {error}</p>
          </div>
        </div>
      ) : (
        <DataTable data={data?.items || []} columns={columns} />
      )}

      {showReasonModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '400px', margin: '2rem' }}>
            <div className="card-header">
              <h2 className="card-title">
                {showReasonModal.action === 'reject' ? 'Reject Document' : 'Flag Document'}
              </h2>
            </div>
            <div className="card-content">
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea
                  className="form-textarea"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Please provide a reason..."
                  maxLength={1000}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowReasonModal(null);
                    setReason('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className={`btn ${showReasonModal.action === 'reject' ? 'btn-error' : 'btn-warning'}`}
                  onClick={handleRejectOrFlag}
                  disabled={!reason.trim() || actionLoading === showReasonModal.id}
                >
                  {actionLoading === showReasonModal.id ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}