import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  AlertTriangle,
  ChevronDown,
  Check,
  TrendingUp,
  Users,
  Calendar,
  BarChart3
} from 'lucide-react';
import { getClasses, getTrends, getAtRiskStudents } from '../api-client';
import type { 
  ClassWithStats, 
  TrendReport, 
  AtRiskReport,
  DailyTrend
} from '../types';

export default function Reports() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  
  const [classes, setClasses] = useState<ClassWithStats[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassWithStats | null>(null);
  const [trends, setTrends] = useState<TrendReport | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [threshold, setThreshold] = useState(80);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classId && classes.length > 0) {
      const cls = classes.find(c => c.id === classId);
      if (cls) {
        setSelectedClass(cls);
        loadReports(cls.id);
      }
    } else if (!classId && classes.length > 0) {
      const firstClass = classes[0];
      setSelectedClass(firstClass);
      navigate(`/reports/${firstClass.id}`, { replace: true });
    }
  }, [classId, classes, navigate]);

  useEffect(() => {
    if (selectedClass) {
      loadReports(selectedClass.id);
    }
  }, [period, threshold]);

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(data);
      if (data.length === 0) {
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
      setLoading(false);
    }
  };

  const loadReports = async (id: string) => {
    try {
      setLoading(true);
      const [trendsData, atRiskData] = await Promise.all([
        getTrends(id, period),
        getAtRiskStudents(id, threshold),
      ]);
      setTrends(trendsData);
      setAtRisk(atRiskData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectClass = (cls: ClassWithStats) => {
    setSelectedClass(cls);
    setDropdownOpen(false);
    navigate(`/reports/${cls.id}`);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getMaxRate = (trends: DailyTrend[]) => {
    if (trends.length === 0) return 100;
    return Math.max(...trends.map(t => t.attendance_rate), 100);
  };

  if (classes.length === 0 && !loading) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Reports</h1>
            <p className="page-subtitle">Attendance trends and analytics</p>
          </div>
        </header>
        <div className="page-content">
          <div className="card">
            <div className="empty-state">
              <BarChart3 className="empty-state-icon" />
              <h3 className="empty-state-title">No classes found</h3>
              <p className="empty-state-description">
                Create a class and start taking attendance to see reports.
              </p>
              <Link to="/classes" className="btn btn-primary">
                Create Class
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Attendance trends and analytics</p>
        </div>
        <div className="page-header-right">
          {/* Class Selector */}
          <div className="class-selector">
            <button 
              className="class-selector-btn"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <span className="class-selector-text">
                {selectedClass?.name || 'Select Class'}
              </span>
              <ChevronDown size={16} />
            </button>
            {dropdownOpen && (
              <div className="dropdown-menu">
                {classes.map(cls => (
                  <button
                    key={cls.id}
                    className="dropdown-item"
                    onClick={() => handleSelectClass(cls)}
                  >
                    <span>{cls.name}</span>
                    {cls.id === selectedClass?.id && <Check size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="page-content">
        {error && (
          <div className="alert alert-danger">
            <AlertTriangle size={20} />
            <div>{error}</div>
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span className="loading-text">Loading reports...</span>
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            {trends && (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon stat-icon-success">
                    <TrendingUp size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-value">{trends.average_rate.toFixed(1)}%</div>
                    <div className="stat-label">Average Attendance</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon stat-icon-primary">
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-value">{trends.trends.length}</div>
                    <div className="stat-label">Days with Data</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon stat-icon-warning">
                    <Users size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-value">{atRisk?.students.length || 0}</div>
                    <div className="stat-label">At-Risk Students</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon stat-icon-primary">
                    <Users size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-value">{selectedClass?.student_count || 0}</div>
                    <div className="stat-label">Total Students</div>
                  </div>
                </div>
              </div>
            )}

            {/* Trend Chart */}
            <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
              <div className="card-header">
                <h2 className="card-title">Attendance Trends</h2>
                <div className="tabs" style={{ margin: 0, border: 'none' }}>
                  <button 
                    className={`tab ${period === 'weekly' ? 'active' : ''}`}
                    onClick={() => setPeriod('weekly')}
                  >
                    Weekly
                  </button>
                  <button 
                    className={`tab ${period === 'monthly' ? 'active' : ''}`}
                    onClick={() => setPeriod('monthly')}
                  >
                    Monthly
                  </button>
                </div>
              </div>
              <div className="card-body">
                {trends && trends.trends.length > 0 ? (
                  <div className="chart-container">
                    <div className="chart-bar-container">
                      {trends.trends.map((day, index) => {
                        const maxRate = getMaxRate(trends.trends);
                        const height = (day.attendance_rate / maxRate) * 200;
                        return (
                          <div key={index} className="chart-bar-wrapper">
                            <div className="chart-bar-value">
                              {day.attendance_rate.toFixed(0)}%
                            </div>
                            <div 
                              className="chart-bar"
                              style={{ 
                                height: `${height}px`,
                                background: day.attendance_rate >= 80 
                                  ? 'var(--color-success)'
                                  : day.attendance_rate >= 60
                                    ? 'var(--color-warning)'
                                    : 'var(--color-danger)'
                              }}
                              title={`${day.attendance_rate.toFixed(1)}% - P:${day.present} A:${day.absent} L:${day.late} E:${day.excused}`}
                            />
                            <div className="chart-bar-label">
                              {formatDate(day.date)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                    <BarChart3 className="empty-state-icon" />
                    <h3 className="empty-state-title">No data available</h3>
                    <p className="empty-state-description">
                      Start taking attendance to see trends appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* At-Risk Students */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">At-Risk Students</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                    Below
                  </span>
                  <select 
                    className="form-select"
                    style={{ width: 'auto', padding: 'var(--spacing-2) var(--spacing-3)' }}
                    value={threshold}
                    onChange={e => setThreshold(Number(e.target.value))}
                  >
                    <option value={90}>90%</option>
                    <option value={80}>80%</option>
                    <option value={70}>70%</option>
                    <option value={60}>60%</option>
                  </select>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                    attendance
                  </span>
                </div>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {atRisk && atRisk.students.length > 0 ? (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>ID</th>
                          <th>Attendance Rate</th>
                          <th>Absent Days</th>
                          <th>Total Days</th>
                        </tr>
                      </thead>
                      <tbody>
                        {atRisk.students.map(student => (
                          <tr key={student.id}>
                            <td>
                              <Link 
                                to={`/students/${student.id}`}
                                style={{ 
                                  fontWeight: 'var(--font-weight-medium)',
                                  color: 'var(--color-primary-600)'
                                }}
                              >
                                {student.last_name}, {student.first_name}
                              </Link>
                            </td>
                            <td style={{ color: 'var(--text-secondary)' }}>
                              {student.student_id || '—'}
                            </td>
                            <td>
                              <span 
                                className={`status-badge ${
                                  student.attendance_rate >= 80 
                                    ? 'status-badge-P' 
                                    : student.attendance_rate >= 60
                                      ? 'status-badge-L'
                                      : 'status-badge-A'
                                }`}
                              >
                                {student.attendance_rate.toFixed(1)}%
                              </span>
                            </td>
                            <td style={{ color: 'var(--color-danger)' }}>
                              {student.absent_days}
                            </td>
                            <td>{student.total_days}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                    <Check className="empty-state-icon" style={{ color: 'var(--color-success)' }} />
                    <h3 className="empty-state-title">No at-risk students</h3>
                    <p className="empty-state-description">
                      All students are above the {threshold}% attendance threshold.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
