import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_calculations, delete_calculation, batch_delete_calculations } from '../api-client'
import type { Calculation, CalculationListParams, CalculationType } from '../types'
import { CALCULATION_TYPE_OPTIONS } from '../types'

function BatchDeletePage() {
  const navigate = useNavigate();
  const [calculations, setCalculations] = useState<Calculation[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<CalculationListParams>({
    page: 1,
    page_size: 20
  });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadCalculations();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCalculations = async () => {
    setLoading(true);
    try {
      const data = await get_calculations(filters);
      setCalculations(data.calculations);
      setTotal(data.total);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (search: string) => {
    setFilters(prev => ({ ...prev, search, page: 1 }));
  };

  const handleTypeFilter = (calculationType: string) => {
    const type = calculationType === 'all' ? undefined : calculationType as CalculationType;
    setFilters(prev => ({ ...prev, calculation_type: type, page: 1 }));
  };

  const handleDateFilter = (field: 'start_date' | 'end_date', value: string) => {
    setFilters(prev => ({ ...prev, [field]: value || undefined, page: 1 }));
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === calculations.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(calculations.map(c => c.id)));
    }
  };

  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;
    
    if (!window.confirm(`Delete ${selectedIds.size} selected calculations?`)) return;

    setLoading(true);
    try {
      await batch_delete_calculations(Array.from(selectedIds));
      setSelectedIds(new Set());
      await loadCalculations();
      setToast(`${selectedIds.size} calculations deleted`);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const deleteCalculation = async (id: string) => {
    if (!window.confirm('Delete this calculation?')) return;

    setLoading(true);
    try {
      await delete_calculation(id);
      await loadCalculations();
      setToast('Calculation deleted');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const copyToCalculator = (expression: string) => {
    navigate('/', { state: { expression } });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getTypeBadgeClass = (type: CalculationType) => {
    return `badge ${type}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-description">View and manage your calculation history</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search expressions or results..."
                onChange={e => handleSearch(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Type</label>
              <select
                className="form-select"
                onChange={e => handleTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                {CALCULATION_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                onChange={e => handleDateFilter('start_date', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">End Date</label>
              <input
                type="date"
                className="form-input"
                onChange={e => handleDateFilter('end_date', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="card-content">
          {selectedIds.size > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <button 
                className="button danger" 
                onClick={deleteSelected}
                disabled={loading}
              >
                Delete Selected ({selectedIds.size})
              </button>
            </div>
          )}

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : calculations.length === 0 ? (
            <div className="empty-state">
              <p>No calculations found</p>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '1rem' }}>
                <label className="checkbox-group">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedIds.size === calculations.length && calculations.length > 0}
                    onChange={toggleSelectAll}
                  />
                  Select All
                </label>
              </div>

              {calculations.map(calc => (
                <div key={calc.id} className="history-item">
                  <label className="checkbox-group">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={selectedIds.has(calc.id)}
                      onChange={() => toggleSelection(calc.id)}
                    />
                  </label>
                  
                  <div 
                    style={{ flex: 1, cursor: 'pointer' }}
                    onClick={() => copyToCalculator(calc.expression)}
                  >
                    <div className="history-expression">{calc.expression}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                      <span className={getTypeBadgeClass(calc.calculation_type)}>
                        {calc.calculation_type}
                      </span>
                      <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        {formatDate(calc.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="history-result">{calc.result}</div>

                  <button
                    className="icon-button danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteCalculation(calc.id);
                    }}
                    disabled={loading}
                  >
                    🗑️
                  </button>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Showing {calculations.length} of {total} calculations
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="button secondary"
                    disabled={filters.page === 1}
                    onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}
                  >
                    Previous
                  </button>
                  <button
                    className="button secondary"
                    disabled={calculations.length < (filters.page_size || 20)}
                    onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default BatchDeletePage