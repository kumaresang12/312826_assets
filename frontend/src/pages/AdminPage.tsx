import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_student_profiles, get_registration_stats, delete_student_profile } from '../api-client';
import type { StudentProfileResponse, StudentProfileListParams, RegistrationStats } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AdminPage() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<StudentProfileResponse[]>([]);
  const [stats, setStats] = useState<RegistrationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<StudentProfileListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: StudentProfileListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        list_student_profiles(params),
        get_registration_stats(),
      ]);
      setProfiles(listRes.items);
      setTotal(listRes.total);
      setTotalPages(listRes.total_pages);
      setStats(statsRes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (field: 'city' | 'state_province', value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this profile?')) return;
    try {
      await delete_student_profile(id);
      setToast({ message: 'Profile deleted successfully', type: 'success' });
      loadData(filters);
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    }
  };
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<StudentProfileResponse>[] = [
    { key: 'full_name', header: 'Full Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'city', header: 'City' },
    { key: 'state_province', header: 'State/Province' },
    { key: 'submitted_at', header: 'Submitted At', render: (val) => formatDateTime(String(val)) },
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Registrations</div>
            <div className="stat-value">{stats.total_registrations}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Today</div>
            <div className="stat-value">{stats.registrations_today}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">This Week</div>
            <div className="stat-value">{stats.registrations_this_week}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">This Month</div>
            <div className="stat-value">{stats.registrations_this_month}</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Student Profiles</h3>
        </div>
        <div className="filters-bar">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name or email..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by city..."
            onChange={(e) => handleFilterChange('city', e.target.value)}
          />
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by state..."
            onChange={(e) => handleFilterChange('state_province', e.target.value)}
          />
        </div>
        {error && (
          <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable<StudentProfileResponse>
              data={profiles}
              columns={columns}
              emptyMessage="No student profiles found."
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => navigate(`/admin/${row.id}`)} title="View">
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} to {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total} results
                </div>
                <div className="pagination-controls">
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={(filters.page || 1) <= 1}
                    onClick={() => handlePageChange((filters.page || 1) - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={(filters.page || 1) >= totalPages}
                    onClick={() => handlePageChange((filters.page || 1) + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}