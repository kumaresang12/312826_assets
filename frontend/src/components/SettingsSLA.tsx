import { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Clock
} from 'lucide-react';
import { getSLARules, createSLARule, updateSLARule, deleteSLARule, getCategories } from '../api-client';
import type { SLARule, SLARuleCreate, SLARuleUpdate, Category, Priority } from '../types';

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical'];

interface SLAFormData {
  name: string;
  description: string;
  is_active: boolean;
  priorities: Priority[];
  category_ids: string[];
  response_time_minutes: number;
  resolution_time_minutes: number;
  business_hours_enabled: boolean;
  escalation_enabled: boolean;
}

const initialFormData: SLAFormData = {
  name: '',
  description: '',
  is_active: true,
  priorities: [],
  category_ids: [],
  response_time_minutes: 60,
  resolution_time_minutes: 480,
  business_hours_enabled: false,
  escalation_enabled: false,
};

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}

export default function SettingsSLA() {
  const [rules, setRules] = useState<SLARule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<SLARule | null>(null);
  const [formData, setFormData] = useState<SLAFormData>(initialFormData);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<SLARule | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [rulesData, categoriesData] = await Promise.all([
        getSLARules(),
        getCategories(),
      ]);
      setRules(rulesData);
      setCategories(categoriesData.filter(c => !c.parent_id));
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingRule(null);
    setFormData(initialFormData);
    setFormError('');
    setShowModal(true);
  }

  function openEditModal(rule: SLARule) {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      description: rule.description || '',
      is_active: rule.is_active,
      priorities: rule.priorities,
      category_ids: rule.category_ids,
      response_time_minutes: rule.response_time_minutes,
      resolution_time_minutes: rule.resolution_time_minutes,
      business_hours_enabled: rule.business_hours_enabled,
      escalation_enabled: rule.escalation_enabled,
    });
    setFormError('');
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!formData.name) {
      setFormError('Please provide a rule name');
      return;
    }

    setSubmitting(true);
    try {
      if (editingRule) {
        const updateData: SLARuleUpdate = {
          name: formData.name,
          description: formData.description || undefined,
          is_active: formData.is_active,
          priorities: formData.priorities,
          category_ids: formData.category_ids,
          response_time_minutes: formData.response_time_minutes,
          resolution_time_minutes: formData.resolution_time_minutes,
          business_hours_enabled: formData.business_hours_enabled,
          escalation_enabled: formData.escalation_enabled,
        };
        await updateSLARule(editingRule.id, updateData);
      } else {
        const createData: SLARuleCreate = {
          name: formData.name,
          description: formData.description || undefined,
          is_active: formData.is_active,
          priorities: formData.priorities,
          category_ids: formData.category_ids,
          response_time_minutes: formData.response_time_minutes,
          resolution_time_minutes: formData.resolution_time_minutes,
          business_hours_enabled: formData.business_hours_enabled,
          escalation_enabled: formData.escalation_enabled,
        };
        await createSLARule(createData);
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save rule');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteConfirm) return;

    try {
      await deleteSLARule(deleteConfirm.id);
      setDeleteConfirm(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete rule:', error);
    }
  }

  function togglePriority(priority: Priority) {
    const current = formData.priorities;
    if (current.includes(priority)) {
      setFormData({ ...formData, priorities: current.filter(p => p !== priority) });
    } else {
      setFormData({ ...formData, priorities: [...current, priority] });
    }
  }

  function toggleCategory(categoryId: string) {
    const current = formData.category_ids;
    if (current.includes(categoryId)) {
      setFormData({ ...formData, category_ids: current.filter(c => c !== categoryId) });
    } else {
      setFormData({ ...formData, category_ids: [...current, categoryId] });
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">SLA Configuration</h1>
            <p className="page-subtitle">Define service level agreements for requests</p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={18} />
            Add SLA Rule
          </button>
        </div>
      </div>

      {/* SLA Rules List */}
      <div className="card">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" />
          </div>
        ) : rules.length === 0 ? (
          <div className="empty-state">
            <Clock size={48} />
            <p className="empty-state-title">No SLA rules defined</p>
            <p className="empty-state-description">Create SLA rules to set response and resolution time targets.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Create SLA Rule</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Applies To</th>
                  <th>Response Time</th>
                  <th>Resolution Time</th>
                  <th>Status</th>
                  <th style={{ width: '100px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.map(rule => (
                  <tr key={rule.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{rule.name}</div>
                      {rule.description && (
                        <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                          {rule.description}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {rule.priorities.map(p => (
                          <span key={p} className={`priority-badge ${p}`}>{p}</span>
                        ))}
                        {rule.priorities.length === 0 && (
                          <span style={{ color: 'var(--color-text-tertiary)' }}>All priorities</span>
                        )}
                      </div>
                    </td>
                    <td>{formatDuration(rule.response_time_minutes)}</td>
                    <td>{formatDuration(rule.resolution_time_minutes)}</td>
                    <td>
                      <span className={`badge ${rule.is_active ? 'badge-success' : 'badge-gray'}`}>
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEditModal(rule)}
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteConfirm(rule)}
                          title="Delete"
                          style={{ color: 'var(--color-error-600)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay open" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{editingRule ? 'Edit SLA Rule' : 'Create SLA Rule'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="toast error" style={{ marginBottom: '16px' }}>
                    <AlertCircle size={20} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label required">Rule Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Critical Issues SLA"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe when this rule applies"
                    rows={2}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Applies to Priorities</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {PRIORITIES.map(p => (
                      <label
                        key={p}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-lg)',
                          cursor: 'pointer',
                          background: formData.priorities.includes(p) ? 'var(--color-primary-50)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.priorities.includes(p)}
                          onChange={() => togglePriority(p)}
                        />
                        <span className={`priority-badge ${p}`}>{p}</span>
                      </label>
                    ))}
                  </div>
                  <span className="form-helper">Leave empty to apply to all priorities</span>
                </div>

                <div className="form-group">
                  <label className="form-label">Applies to Categories</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {categories.map(cat => (
                      <label
                        key={cat.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-lg)',
                          cursor: 'pointer',
                          background: formData.category_ids.includes(cat.id) ? 'var(--color-primary-50)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.category_ids.includes(cat.id)}
                          onChange={() => toggleCategory(cat.id)}
                        />
                        <span>{cat.name}</span>
                      </label>
                    ))}
                  </div>
                  <span className="form-helper">Leave empty to apply to all categories</span>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Response Time (minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.response_time_minutes}
                      onChange={(e) => setFormData({ ...formData, response_time_minutes: parseInt(e.target.value) || 0 })}
                      min={1}
                    />
                    <span className="form-helper">{formatDuration(formData.response_time_minutes)}</span>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resolution Time (minutes)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.resolution_time_minutes}
                      onChange={(e) => setFormData({ ...formData, resolution_time_minutes: parseInt(e.target.value) || 0 })}
                      min={1}
                    />
                    <span className="form-helper">{formatDuration(formData.resolution_time_minutes)}</span>
                  </div>
                </div>

                <div className="toggle-row">
                  <div>
                    <span className="toggle-label">Business Hours Only</span>
                    <div className="toggle-description">Only count time during business hours</div>
                  </div>
                  <div
                    className={`toggle-switch ${formData.business_hours_enabled ? 'on' : ''}`}
                    onClick={() => setFormData({ ...formData, business_hours_enabled: !formData.business_hours_enabled })}
                  />
                </div>

                <div className="toggle-row">
                  <div>
                    <span className="toggle-label">Enable Escalation</span>
                    <div className="toggle-description">Automatically escalate when SLA is at risk</div>
                  </div>
                  <div
                    className={`toggle-switch ${formData.escalation_enabled ? 'on' : ''}`}
                    onClick={() => setFormData({ ...formData, escalation_enabled: !formData.escalation_enabled })}
                  />
                </div>

                <div className="toggle-row">
                  <div>
                    <span className="toggle-label">Active</span>
                    <div className="toggle-description">Rule is currently active</div>
                  </div>
                  <div
                    className={`toggle-switch ${formData.is_active ? 'on' : ''}`}
                    onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <div className="spinner" /> : editingRule ? 'Save Changes' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay open" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Delete SLA Rule</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to delete <strong>{deleteConfirm.name}</strong>?
                This will not affect existing requests.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
