import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_approval_rules, create_approval_rule, update_approval_rule, delete_approval_rule } from '../api-client';
import type { ApprovalRuleResponse, ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest, ApprovalRuleListParams } from '../types';
export default function ApprovalRulesPage() {
  const [rules, setRules] = useState<ApprovalRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalRuleListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<ApprovalRuleResponse | null>(null);
  const [form, setForm] = useState<ApprovalRuleCreateRequest>({ name: '', min_amount: 0, max_amount: null, approval_level: '', is_active: true });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadRules();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadRules = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_approval_rules(filters);
      setRules(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = () => {
    setEditingRule(null);
    setForm({ name: '', min_amount: 0, max_amount: null, approval_level: '', is_active: true });
    setShowModal(true);
  };
  const handleEdit = (rule: ApprovalRuleResponse) => {
    setEditingRule(rule);
    setForm({ name: rule.name, min_amount: rule.min_amount, max_amount: rule.max_amount, approval_level: rule.approval_level, is_active: rule.is_active });
    setShowModal(true);
  };
  const handleDelete = async (rule: ApprovalRuleResponse) => {
    if (!window.confirm(`Delete approval rule "${rule.name}"?`)) return;
    try {
      await delete_approval_rule(rule.id);
      setRules(prev => prev.filter(r => r.id !== rule.id));
      setToast('Approval rule deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingRule) {
        const updateData: ApprovalRuleUpdateRequest = { name: form.name, min_amount: form.min_amount, max_amount: form.max_amount, approval_level: form.approval_level, is_active: form.is_active };
        const updated = await update_approval_rule(editingRule.id, updateData);
        setRules(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Approval rule updated');
      } else {
        const created = await create_approval_rule(form);
        setRules(prev => [created, ...prev]);
        setToast('Approval rule created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const columns: Column<ApprovalRuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'min_amount', header: 'Min Amount', render: v => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'max_amount', header: 'Max Amount', render: v => v !== null ? <span className="amount">{formatCurrency(Number(v))}</span> : 'No limit' },
    { key: 'approval_level', header: 'Approval Level' },
    { key: 'is_active', header: 'Active', render: v => <span className={`status-pill ${v ? 'status-verified' : 'status-failed'}`}>{v ? 'Yes' : 'No'}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-icon" onClick={() => handleEdit(row)}>✏️</button>
        <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Rules</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Rule</button>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={rules} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {rules.length} of {total} rules</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRule ? 'Edit Approval Rule' : 'Add Approval Rule'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="required">Name</label>
                  <input type="text" required maxLength={100} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Min Amount</label>
                  <input type="number" required min="0" step="0.01" value={form.min_amount} onChange={e => setForm(f => ({ ...f, min_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Max Amount (leave empty for no limit)</label>
                  <input type="number" min="0" step="0.01" value={form.max_amount ?? ''} onChange={e => setForm(f => ({ ...f, max_amount: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label className="required">Approval Level</label>
                  <input type="text" required maxLength={100} value={form.approval_level} onChange={e => setForm(f => ({ ...f, approval_level: e.target.value }))} placeholder="e.g., Manager, Director, VP" />
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : editingRule ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}