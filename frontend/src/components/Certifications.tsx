import { useState, useEffect, useCallback } from 'react';
import { Award, Download, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { getCertifications, getDepartments, getCourses, downloadCertification } from '../api-client';
import type { Certification, Department, CourseSummary, PaginationMeta, UserRole } from '../types';

interface CertificationsProps {
  userRole: UserRole;
}

export default function Certifications({ userRole }: CertificationsProps) {
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const [courseFilter, setCourseFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getCertifications({
        course_id: courseFilter || undefined,
        department_id: departmentFilter || undefined,
        status: statusFilter || undefined,
        page,
        per_page: 12,
      });
      setCertifications(response.data);
      setPagination(response.meta || null);
    } catch (error) {
      console.error('Failed to fetch certifications:', error);
    } finally {
      setLoading(false);
    }
  }, [courseFilter, departmentFilter, statusFilter, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [deptData, coursesRes] = await Promise.all([
          getDepartments(),
          getCourses({ per_page: 100 }),
        ]);
        setDepartments(deptData);
        setCourses(coursesRes.data);
      } catch (error) {
        console.error('Failed to fetch filter data:', error);
      }
    };
    fetchFilters();
  }, []);

  const handleDownload = async (certId: string) => {
    try {
      const result = await downloadCertification(certId);
      // In a real app, this would trigger a file download
      alert(`Certificate download: ${result.certificate_number}`);
    } catch (error) {
      console.error('Failed to download certificate:', error);
    }
  };

  const setFilter = (key: string, value: string) => {
    if (key === 'course') setCourseFilter(value);
    if (key === 'department') setDepartmentFilter(value);
    if (key === 'status') setStatusFilter(value);
    setPage(1);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'valid':
        return <span className="badge badge-success">Valid</span>;
      case 'expiring_soon':
        return <span className="badge badge-warning">Expiring Soon</span>;
      case 'expired':
        return <span className="badge badge-error">Expired</span>;
      default:
        return <span className="badge badge-gray">{status}</span>;
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Certifications</h1>
        <p className="page-subtitle">
          {userRole === 'employee' 
            ? 'View and download your earned certificates'
            : 'Manage and track employee certifications'
          }
        </p>
      </div>

      {/* Filters */}
      {(userRole === 'manager' || userRole === 'hr_admin') && (
        <div className="filters-bar">
          <select
            className="filter-select form-select"
            value={courseFilter}
            onChange={(e) => setFilter('course', e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>

          <select
            className="filter-select form-select"
            value={departmentFilter}
            onChange={(e) => setFilter('department', e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            className="filter-select form-select"
            value={statusFilter}
            onChange={(e) => setFilter('status', e.target.value)}
          >
            <option value="">All Status</option>
            <option value="valid">Valid</option>
            <option value="expiring_soon">Expiring Soon</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span className="loading-text">Loading certifications...</span>
        </div>
      ) : certifications.length === 0 ? (
        <div className="empty-state">
          <Award size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">No certificates found</h3>
          <p className="empty-state-description">
            {userRole === 'employee'
              ? "You haven't earned any certificates yet. Complete courses to earn certifications."
              : "No certificates match your current filters."
            }
          </p>
        </div>
      ) : (
        <>
          {/* Expired Certificates Warning */}
          {certifications.some(c => c.status === 'expired') && (
            <div style={{
              padding: '16px',
              background: 'var(--color-error-50)',
              border: '1px solid var(--color-error-200)',
              borderRadius: '8px',
              color: 'var(--color-error-700)',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <AlertTriangle size={20} />
              <span>Some certificates have expired. Consider re-enrolling in the courses to renew them.</span>
            </div>
          )}

          {/* Certificate Grid */}
          <div className="cert-grid">
            {certifications.map(cert => (
              <div key={cert.id} className={`cert-card ${cert.status === 'expired' ? 'expired' : ''}`}>
                <div className="cert-card-preview">
                  <Award size={48} className="cert-card-preview-icon" />
                  <div className="cert-status-badge">
                    {getStatusBadge(cert.status)}
                  </div>
                </div>
                <div className="cert-card-body">
                  <h3 className="cert-card-course">{cert.course_title}</h3>
                  <p className="cert-card-holder">
                    {userRole === 'employee' ? 'Earned by you' : cert.user_name}
                  </p>
                  
                  <div className="cert-card-dates">
                    <span>Issued: {formatDate(cert.issued_at)}</span>
                    {cert.expires_at && (
                      <span>Expires: {formatDate(cert.expires_at)}</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="cert-card-number">{cert.certificate_number}</span>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleDownload(cert.id)}
                    >
                      <Download size={14} />
                      Download
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">
                Showing {(page - 1) * 12 + 1}-{Math.min(page * 12, pagination.total)} of {pagination.total} certificates
              </span>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: pagination.total_pages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === pagination.total_pages || Math.abs(p - page) <= 1)
                  .map((p, i, arr) => (
                    <span key={p}>
                      {i > 0 && arr[i - 1] !== p - 1 && <span style={{ padding: '0 4px' }}>...</span>}
                      <button
                        className={`pagination-btn ${p === page ? 'active' : ''}`}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    </span>
                  ))}
                <button
                  className="pagination-btn"
                  disabled={page === pagination.total_pages}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
