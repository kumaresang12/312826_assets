import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_patients } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { PatientResponse, PatientListParams, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300));
  };
  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    if (key === 'is_active') {
      if (value === '') setFilters({ ...filters, is_active: undefined, page: 1 });
      else setFilters({ ...filters, is_active: value === 'true', page: 1 });
    } else if (key === 'gender') {
      setFilters({ ...filters, gender: value as Gender || undefined, page: 1 });
    } else {
      setFilters({ ...filters, [key]: value || undefined, page: 1 });
    }
  };
  const clearFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, page_size: 20 });
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'patient_id', header: 'Patient ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB' },
    { key: 'gender', header: 'Gender', render: (v) => {
      const g = v as Gender;
      const cls = g === 'male' ? 'pill-blue' : g === 'female' ? 'pill-pink' : 'pill-gray';
      return <span className={`pill ${cls}`}>{g}</span>;
    }},
    { key: 'mobile_phone', header: 'Phone' },
    { key: 'city', header: 'City' },
    { key: 'is_active', header: 'Status', render: (v) => (
      <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'created_at', header: 'Registered', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <>
      <div className="topbar"><h1 className="page-title">Patients</h1></div>
      <div className="content-area">
        <div className="card">
          <div className="filters-bar">
            <div className="filter-group">
              <label>Search</label>
              <input type="text" className="filter-input" placeholder="Name or phone..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
            </div>
            <div className="filter-group">
              <label>Gender</label>
              <select className="filter-input" value={filters.gender || ''} onChange={(e) => handleFilterChange('gender', e.target.value)}>
                <option value="">All</option>
                {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>City</label>
              <input type="text" className="filter-input" placeholder="City" value={filters.city || ''} onChange={(e) => handleFilterChange('city', e.target.value)} />
            </div>
            <div className="filter-group">
              <label>State/Province</label>
              <input type="text" className="filter-input" placeholder="State" value={filters.state_province || ''} onChange={(e) => handleFilterChange('state_province', e.target.value)} />
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select className="filter-input" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
          </div>
          {loading && <div><span className="loading-spinner"></span> Loading...</div>}
          {error && <div style={{ color: 'var(--color-danger)' }}>{error}</div>}
          {!loading && !error && (
            <>
              <DataTable<PatientResponse> data={patients} columns={columns} keyExtractor={(r) => r.id} onRowClick={(r) => navigate(`/patients/${r.id}`)} />
              <div className="pagination">
                <div className="pagination-info">Showing {patients.length} of {total} patients</div>
                <div className="pagination-controls">
                  <button className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                  <span style={{ padding: '6px 12px' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-outline" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}