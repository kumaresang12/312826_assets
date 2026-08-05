import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_formulas, create_formula, update_formula, delete_formula } from '../api-client'
import DataTable from '../components/DataTable'
import type { FormulaResponse, FormulaListParams, CreateFormulaInput, UpdateFormulaInput } from '../types'

export default function FormulasPage() {
  const navigate = useNavigate();
  const [formulas, setFormulas] = useState<FormulaResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingFormula, setEditingFormula] = useState<FormulaResponse | null>(null);
  
  const [filters, setFilters] = useState<FormulaListParams>({
    page: 1,
    page_size: 20
  });

  const [form, setForm] = useState<CreateFormulaInput>({
    name: '',
    formula: '',
    description: '',
    variables: []
  });

  const loadFormulas = async (params: FormulaListParams = filters) => {
    try {
      setLoading(true);
      const data = await get_formulas(params);
      setFormulas(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFormulas();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateFormula = () => {
    setEditingFormula(null);
    setForm({ name: '', formula: '', description: '', variables: [] });
    setShowModal(true);
  };

  const handleEditFormula = (formula: FormulaResponse) => {
    setEditingFormula(formula);
    setForm({
      name: formula.name,
      formula: formula.formula,
      description: formula.description || '',
      variables: formula.variables || []
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = {
        ...form,
        variables: typeof form.variables === 'string' 
          ? JSON.parse(form.variables as string) 
          : form.variables
      };

      if (editingFormula) {
        const updated = await update_formula(editingFormula.id, formData as UpdateFormulaInput);
        setFormulas(prev => prev.map(f => f.id === editingFormula.id ? updated : f));
        setToast('Formula updated successfully');
      } else {
        const created = await create_formula(formData);
        setFormulas(prev => [created, ...prev]);
        setToast('Formula created successfully');
      }
      
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDeleteFormula = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this formula?')) return;

    try {
      await delete_formula(id);
      setFormulas(prev => prev.filter(f => f.id !== id));
      setToast('Formula deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleUseFormula = (formula: FormulaResponse) => {
    navigate('/calculator');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const columns = [
    {
      key: 'name' as keyof FormulaResponse,
      header: 'Name'
    },
    {
      key: 'formula' as keyof FormulaResponse,
      header: 'Formula',
      render: (value: string | number | string[] | null) => <code>{value}</code>
    },
    {
      key: 'usage_count' as keyof FormulaResponse,
      header: 'Usage Count'
    },
    {
      key: 'created_at' as keyof FormulaResponse,
      header: 'Created',
      render: (value: string | number | string[] | null) => formatDate(value as string)
    },
    {
      key: 'id' as keyof FormulaResponse,
      header: 'Actions',
      render: (_: string | number | string[] | null, row: FormulaResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => handleUseFormula(row)}
          >
            Use
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleEditFormula(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-error btn-sm"
            onClick={() => handleDeleteFormula(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Formulas</h1>
        <p className="page-subtitle">Save and manage your mathematical formulas</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search formulas..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>
        
        <button className="btn btn-primary" onClick={handleCreateFormula}>
          + Add Formula
        </button>
      </div>

      <DataTable
        data={formulas}
        columns={columns}
        loading={loading}
        emptyMessage="No formulas saved"
      />

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingFormula ? 'Edit Formula' : 'Create Formula'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Formula *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.formula}
                    onChange={(e) => setForm({ ...form, formula: e.target.value })}
                    placeholder="e.g., a + b * c"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional description..."
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Variables (JSON array)</label>
                  <textarea
                    className="form-textarea"
                    value={typeof form.variables === 'string' ? form.variables : JSON.stringify(form.variables || [])}
                    onChange={(e) => setForm({ ...form, variables: Array.isArray(form.variables) ? JSON.parse(e.target.value) : e.target.value })}
                    placeholder='["a", "b", "c"]'
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingFormula ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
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