import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_advisor, get_advisor_advisees } from '../api-client'
import type { Advisor, Student, StudentsListParams } from '../types'
import { STATUS_OPTIONS } from '../types'

export default function AdviseesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [advisor, setAdvisor] = useState<Advisor | null>(null);
  const [advisees, setAdvisees] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentsListParams>({});
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async (params: StudentsListParams = {}) => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [advisorData, adviseesData] = await Promise.all([
        get_advisor(id),
        get_advisor_advisees(id, params)
      ]);
      setAdvisor(advisorData);
      setAdvisees(adviseesData.items);
      setPagination({ page: adviseesData.page, pages: adviseesData.pages, total: adviseesData.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [id, filters]);

  const updateFilters = (newFilters: Partial<StudentsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value: Student[keyof Student]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'population', header: 'Population' },
    { key: 'created_at', header: 'Enrolled', render: (value: Student[keyof Student]) => new Date(String(value)).toLocaleDateString() }
  ];

  if (loading) {
    return <div className="loading">Loading advisees...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <h2>Error</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={() => loadData(filters)}>Retry</button>
      </div>
    );
  }

  if (!advisor) return null;

  return (
    <div>
      <div className="page-header">
        <button className="btn btn-outline" onClick={() => navigate('/advisors')}>
          ← Back to Advisors
        </button>
        <h1 className="page-title">{advisor.first_name} {advisor.last_name}</h1>
        <p className="page-subtitle">{advisor.department} • {advisor.current_advisees}/{advisor.max_advisees} advisees</p>
      </div>

      <div className="card">
        <h3>Advisor Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <strong>Email:</strong> {advisor.email}
          </div>
          <div>
            <strong>Phone:</strong> {advisor.phone || 'Not provided'}
          </div>
          <div>
            <strong>Title:</strong> {advisor.title || 'Not specified'}
          </div>
          <div>
            <strong>Office:</strong> {advisor.office_location || 'Not specified'}
          </div>
          <div>
            <strong>Availability:</strong> 
            <span className={`status-pill ${advisor.is_available ? 'status-approved' : 'status-rejected'}`}>
              {advisor.is_available ? 'Available' : 'Unavailable'}
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <DataTable
          data={advisees}
          columns={columns}
          onRowClick={(student) => navigate(`/students/${student.id}`)}
        />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}

        {advisees.length === 0 && (
          <div className="empty-state">
            <p>No advisees found.</p>
          </div>
        )}
      </div>
    </div>
  );
}