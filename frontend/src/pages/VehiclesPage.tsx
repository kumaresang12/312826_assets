import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { VehicleResponse, VehicleListParams } from '../types';
import { get_vehicles } from '../api-client';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<VehicleListParams>({});
  const [total, setTotal] = useState(0);

  const loadVehicles = async (params: VehicleListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_vehicles(params);
      setVehicles(response.items);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles(filters);
  }, [filters]);

  const handleFilterChange = (field: keyof VehicleListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const columns: Column<VehicleResponse>[] = [
    { key: 'make', header: 'Make' },
    { key: 'model', header: 'Model' },
    { key: 'year', header: 'Year' },
    { key: 'engine_type', header: 'Engine Type' },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <p className="page-subtitle">Browse vehicle catalog</p>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Make</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by make"
              value={filters.make || ''}
              onChange={(e) => handleFilterChange('make', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Model</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by model"
              value={filters.model || ''}
              onChange={(e) => handleFilterChange('model', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Year</label>
            <input
              type="number"
              className="form-input"
              placeholder="Filter by year"
              min="1900"
              value={filters.year || ''}
              onChange={(e) => handleFilterChange('year', Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="error-message">
          Error loading vehicles: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Vehicle Catalog ({total} total)</h2>
        </div>
        <DataTable
          data={vehicles}
          columns={columns}
          loading={loading}
          emptyMessage="No vehicles found. Try adjusting your filters."
        />
      </div>
    </div>
  );
}