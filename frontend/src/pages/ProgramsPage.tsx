import { useEffect, useState } from 'react';
import { get_programs } from '../api-client';
import type { ProgramResponse } from '../types';
import { CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [filteredPrograms, setFilteredPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    category: '',
    search: ''
  });

  useEffect(() => {
    const loadPrograms = async () => {
      try {
        setLoading(true);
        const data = await get_programs();
        setPrograms(data);
        setFilteredPrograms(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadPrograms();
  }, []);

  useEffect(() => {
    let filtered = programs;
    
    if (filters.category) {
      filtered = filtered.filter(program => program.category === filters.category);
    }
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(program => 
        program.name.toLowerCase().includes(searchLower) ||
        program.description.toLowerCase().includes(searchLower)
      );
    }
    
    // Only show active programs
    filtered = filtered.filter(program => program.active);
    
    setFilteredPrograms(filtered);
  }, [programs, filters]);

  const columns: Column<ProgramResponse>[] = [
    {
      key: 'name',
      header: 'Program Name',
      render: (value) => <strong>{value}</strong>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'description',
      header: 'Description'
    },
    {
      key: 'duration_months',
      header: 'Duration',
      render: (value) => `${value} months`
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading programs...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Available Programs</h1>
      <p className="page-subtitle">Explore our educational programs and courses</p>
      
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-body">
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Filter by Category</label>
              <select
                className="form-select"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">All Categories</option>
                {CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>
                    {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Search Programs</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or description..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>
      
      {filteredPrograms.length === 0 ? (
        <div className="empty-state">
          <p>No programs found matching your criteria.</p>
          <button
            onClick={() => setFilters({ category: '', search: '' })}
            className="btn btn-secondary"
            style={{ marginTop: '16px' }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <DataTable<ProgramResponse>
          data={filteredPrograms}
          columns={columns}
        />
      )}
      
      <div style={{ marginTop: '24px', padding: '20px', background: 'var(--surface)', borderRadius: 'var(--radius)' }}>
        <h3 style={{ marginBottom: '12px' }}>Program Information</h3>
        <p style={{ color: 'var(--text-muted)', lineHeight: '1.5' }}>
          To apply for a program or get more information, please contact our admissions office or 
          update your program interest in your profile settings. Our academic advisors are available 
          to help you choose the right program for your career goals.
        </p>
      </div>
    </div>
  );
}