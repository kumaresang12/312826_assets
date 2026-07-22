import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { PricingRuleResponse, PricingRuleListParams, CreatePricingRuleRequest, UpdatePricingRuleRequest } from '../types';
import { RULE_TYPE_OPTIONS, SERVICE_TYPE_OPTIONS } from '../types';
import { get_pricing_rules, create_pricing_rule, update_pricing_rule, delete_pricing_rule } from '../api-client';

export default function PricingRulesPage() {
  const [pricingRules, setPricingRules] = useState<PricingRuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRuleResponse | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<PricingRuleListParams>({});
  const [createForm, setCreateForm] = useState<CreatePricingRuleRequest>({
    name: '',
    rule_type: 'BASE_RATE',
    service_type: 'ALL',
    rate: 0
  });
  const [editForm, setEditForm] = useState<UpdatePricingRuleRequest>({});

  useEffect(() => {
    loadPricingRules();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPricingRules = async () => {
    try {
      setLoading(true);
      const response = await get_pricing_rules(filters);
      setPricingRules(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rule = await create_pricing_rule(createForm);
      setPricingRules(prev => [rule, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        rule_type: 'BASE_RATE',
        service_type: 'ALL',
        rate: 0
      });
      setToast('Pricing rule created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    
    try {
      const updated = await update_pricing_rule(editingRule.id, editForm);
      setPricingRules(prev => prev.map(r => r.id === updated.id ? updated : r));
      setShowEditModal(false);
      setEditingRule(null);
      setEditForm({});
      setToast('Pricing rule updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pricing rule?')) return;
    
    try {
      setDeleting(id);
      await delete_pricing_rule(id);
      setPricingRules(prev => prev.filter(r => r.id !== id));
      setToast('Pricing rule deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleToggleActive = async (rule: PricingRuleResponse) => {
    try {
      setToggling(rule.id);
      const updated = await update_pricing_rule(rule.id, { is_active: !rule.is_active });
      setPricingRules(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast(`Pricing rule ${updated.is_active ? 'activated' : 'deactivated'} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const openEditModal = (rule: PricingRuleResponse) => {
    setEditingRule(rule);
    setEditForm({
      name: rule.name,
      description: rule.description,
      rate: rule.rate,
      unit: rule.unit,
      min_weight: rule.min_weight,
      max_weight: rule.max_weight,
      min_distance: rule.min_distance,
      max_distance: rule.max_distance,
      location_zone: rule.location_zone,
      effective_from: rule.effective_from,
      effective_until: rule.effective_until,
      is_active: rule.is_active
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string | undefined) => {
    return dateString ? new Date(dateString).toLocaleDateString() : 'N/A';
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const columns: Column<PricingRuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Rule Type' },
    { key: 'service_type', header: 'Service Type' },
    { key: 'rate', header: 'Rate', render: (value) => formatCurrency(Number(value)) },
    { key: 'unit', header: 'Unit' },
    {
      key: 'is_active',
      header: 'Active',
      render: (value, row) => (
        <label className="toggle">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={() => handleToggleActive(row)}
            disabled={toggling === row.id}
          />
          <span className="toggle-slider"></span>
        </label>
      )
    },
    { key: 'effective_from', header: 'Effective From', render: (value) => formatDate(String(value)) },
    { key: 'effective_until', header: 'Effective Until', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="icon-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="icon-btn danger"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pricing Rules</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn" onClick={() => setShowCreateModal(true)}>
            + New Rule
          </button>
          <button className="btn btn-secondary" onClick={loadPricingRules}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Rule Type</label>
          <select
            className="select"
            value={filters.rule_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, rule_type: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {RULE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Active Only</label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={filters.is_active === true}
              onChange={(e) => setFilters(prev => ({ ...prev, is_active: e.target.checked ? true : undefined }))}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      <DataTable
        data={pricingRules}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No pricing rules found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Pricing Rule</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Rule Type</label>
                  <select
                    className="form-input"
                    value={createForm.rule_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, rule_type: e.target.value as any }))}
                    required
                  >
                    {RULE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Service Type</label>
                  <select
                    className="form-input"
                    value={createForm.service_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, service_type: e.target.value as any }))}
                    required
                  >
                    {SERVICE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Rate</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={createForm.rate}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, rate: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.unit || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, unit: e.target.value || undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={createForm.min_weight || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, min_weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={createForm.max_weight || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, max_weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Distance (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={createForm.min_distance || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, min_distance: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Distance (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={createForm.max_distance || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, max_distance: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Location Zone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.location_zone || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, location_zone: e.target.value || undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Effective From</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={createForm.effective_from || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, effective_from: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Effective Until</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={createForm.effective_until || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, effective_until: e.target.value || undefined }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Create Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pricing Rule</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Rate</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={editForm.rate || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, rate: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.unit || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, unit: e.target.value || undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={editForm.min_weight || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, min_weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={editForm.max_weight || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Distance (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={editForm.min_distance || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, min_distance: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Distance (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      value={editForm.max_distance || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, max_distance: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Location Zone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.location_zone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, location_zone: e.target.value || undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Effective From</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editForm.effective_from || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, effective_from: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Effective Until</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editForm.effective_until || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, effective_until: e.target.value || undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Active</label>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={editForm.is_active || false}
                      onChange={(e) => setEditForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}