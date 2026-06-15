import { useEffect, useState } from 'react';
import { list_approval_rules, create_approval_rule, update_approval_rule, delete_approval_rule } from '../api-client';
import type { ApprovalRuleResponse, ApprovalRuleListResponse, ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest } from '../types';
import DataTable from '../components/DataTable';

export default function ApprovalRulesPage() {
  const [rules, setRules] = useState<ApprovalRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ApprovalRuleResponse | null>(null);
  const [form, setForm] = useState<ApprovalRuleCreateRequest>({ rule_name: '', min_amount: 0, max_amount: 0, required_approvals: 1, is_active: true });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data: ApprovalRuleListResponse = await list_approval_rules();
      setRules(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async () => {
    try {
      await create_approval_rule(form);
      setToast('Rule created');
      setShowModal(false);
      setForm({ rule_name: '', min_amount: 0, max_amount: 0, required_approvals: 1, is_active: true });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: ApprovalRuleUpdateRequest = { ...form };
      await update_approval_rule(editing.id, updateData);
      setToast('Rule updated');
      setShowModal(false);
      setEditing(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this rule?')) return;
    try {
      await delete_approval_rule(id);
      setToast('Rule deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (rule: ApprovalRuleResponse) => {
    setEditing(rule);
    setForm({ rule_name: rule.rule_name, min_amount: rule.min_amount, max_amount: rule.max_amount, required_approvals: rule.required_approvals, is_active: rule.is_active });
    setShowModal(true);
  };

  const columns = [
    { key: 'id' as keyof ApprovalRuleResponse, header: 'ID' },
    { key: 'rule_name' as keyof ApprovalRuleResponse, header: 'Name' },
    { key: 'min_amount' as keyof ApprovalRuleResponse, header: 'Min Amount' },
    { key: 'max_amount' as keyof ApprovalRuleResponse, header: 'Max Amount' },
    { key: 'is_active' as keyof ApprovalRuleResponse, header: 'Active', render: (v: unknown) => v ? 'Yes' : 'No' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>Approval Rules</h1>
        <button onClick={() => { setEditing(null); setForm({ rule_name: '', min_amount: 0, max_amount: 0, required_approvals: 1, is_active: true }); setShowModal(true); }} className="btn btn-primary">Add Rule</button>
      </div>
      {rules.length === 0 ? <p>No approval rules found.</p> : (
        <DataTable data={rules} columns={columns} onRowClick={openEdit} />
      )}
      <div className="actions-list">
        {rules.map(rule => (
          <button key={rule.id} onClick={() => handleDelete(rule.id)} className="btn btn-danger btn-sm">Delete {rule.rule_name}</button>
        ))}
      </div>
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>{editing ? 'Edit Rule' : 'Create Rule'}</h2>
            <label>Name<input value={form.rule_name} onChange={e => setForm({ ...form, rule_name: e.target.value })} /></label>
            <label>Min Amount<input type="number" value={form.min_amount} onChange={e => setForm({ ...form, min_amount: Number(e.target.value) })} /></label>
            <label>Max Amount<input type="number" value={form.max_amount} onChange={e => setForm({ ...form, max_amount: Number(e.target.value) })} /></label>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={editing ? handleUpdate : handleCreate} className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}