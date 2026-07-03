import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { PartResponse, PartSearchParams, PART_CATEGORY_OPTIONS } from '../types';
import { search_parts } from '../api-client';

export default function SearchPage() {
  const [parts, setParts] = useState<PartResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Omit<PartSearchParams, 'query'>>({});
  const [total, setTotal] = useState(0);

  const searchParts = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    setError(null);
    try {
      const params: PartSearchParams = {
        query: searchQuery,
        ...filters
      };
      const response = await search_parts(params);
      setParts(response.items);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounce = setTimeout(searchParts, 500);
      return () => clearTimeout(debounce);
    } else {
      setParts([]);
      setTotal(0);
    }
  }, [searchQuery, filters]);

  const columns: Column<PartResponse>[] = [
    { key: 'oem_number', header: 'OEM Number' },
    { key: 'part_name', header: 'Part Name' },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => (
        <span className="status-pill" style={{ textTransform: 'capitalize' }}>
          {String(value)}
        </span>
      )
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'compatible_vehicles', 
      header: 'Compatible Vehicles',
      render: (value) => {
        const vehicles = value as string[];
        return vehicles.length > 0 ? vehicles.slice(0, 3).join(', ') + (vehicles.length > 3 ? '...' : '') : 'None';
      }
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Search Parts</h1>
        <p className="page-subtitle">Find auto parts by OEM number or description</p>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search Query</label>
            <input
              type="text"
              className="form-input search-input"
              placeholder="Enter OEM number, part name, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value as any || undefined }))}
            >
              <option value="">All Categories</option>
              {PART_CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat} style={{ textTransform: 'capitalize' }}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Vehicle ID</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by vehicle ID"
              value={filters.vehicle_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, vehicle_id: e.target.value || undefined }))}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="error-message">
          Error searching parts: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Search Results 
            {searchQuery && ` for "${searchQuery}"`}
            ({total} found)
          </h2>
        </div>
        <DataTable
          data={parts}
          columns={columns}
          loading={loading}
          emptyMessage={searchQuery ? "No parts found matching your search." : "Enter a search query to find parts."}
        />
      </div>
    </div>
  );
}