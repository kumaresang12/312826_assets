import { useState, useEffect } from 'react';
import { TrendingUp, Users, AlertTriangle, Calendar } from 'lucide-react';
import { api } from '../../api-client';
import type { ParentDashboard as ParentDashboardData, ChildInfo } from '../../types';
import StatCard from '../common/StatCard';
import LoadingSpinner from '../common/LoadingSpinner';
import Badge, { getStatusBadgeVariant } from '../common/Badge';
import Avatar from '../common/Avatar';

export default function ParentDashboard() {
  const [data, setData] = useState<ParentDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChild, setSelectedChild] = useState<ChildInfo | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (data?.children && data.children.length > 0 && !selectedChild) {
      setSelectedChild(data.children[0]);
    }
  }, [data, selectedChild]);

  const fetchDashboard = async () => {
    try {
      const response = await api.getParentDashboard();
      setData(response);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="empty-state">
        <p>Failed to load dashboard data</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Parent Dashboard</h1>
          <p className="page-subtitle">Monitor your children's attendance</p>
        </div>
      </div>

      {data.children && data.children.length > 1 && (
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex gap-4">
              {data.children.map((child) => (
                <button
                  key={child.id}
                  className={`child-selector ${selectedChild?.id === child.id ? 'active' : ''}`}
                  onClick={() => setSelectedChild(child)}
                >
                  <Avatar name={child.name} size="sm" />
                  <div>
                    <div className="font-medium">{child.name}</div>
                    <div className="text-xs text-muted">
                      {child.class_name} - {child.section_name}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedChild && (
        <>
          <div className="stats-grid">
            <StatCard
              title="Overall Attendance"
              value={`${selectedChild.attendance_percentage?.toFixed(1) || 0}%`}
              icon={<TrendingUp size={24} />}
              variant={selectedChild.attendance_percentage >= 75 ? 'success' : selectedChild.attendance_percentage >= 50 ? 'warning' : 'danger'}
            />
            <StatCard
              title="Today's Status"
              value={selectedChild.today_status ? selectedChild.today_status.replace('_', ' ') : 'Not Marked'}
              icon={<Calendar size={24} />}
              variant={selectedChild.today_status === 'present' ? 'success' : selectedChild.today_status === 'absent' ? 'danger' : 'info'}
            />
            <StatCard
              title="Children"
              value={data.children?.length || 0}
              icon={<Users size={24} />}
              variant="primary"
            />
            <StatCard
              title="Low Attendance Alert"
              value={data.low_attendance_alert ? 'Yes' : 'No'}
              icon={<AlertTriangle size={24} />}
              variant={data.low_attendance_alert ? 'danger' : 'success'}
            />
          </div>

          <div className="grid grid-cols-2 gap-6 mt-6">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Calendar size={20} /> Monthly Attendance Trend
                </h3>
              </div>
              <div className="card-body">
                {data.monthly_trend && data.monthly_trend.length > 0 ? (
                  <div className="monthly-list">
                    {data.monthly_trend.slice(0, 6).map((month, index) => (
                      <div key={index} className="monthly-item">
                        <div className="monthly-info">
                          <span className="month-name">{month.month}</span>
                          <span className="month-percentage">
                            {month.attendance_percentage?.toFixed(0) || 0}%
                          </span>
                        </div>
                        <div className="progress">
                          <div
                            className={`progress-bar ${
                              (month.attendance_percentage || 0) >= 75
                                ? 'success'
                                : (month.attendance_percentage || 0) >= 50
                                ? 'warning'
                                : 'danger'
                            }`}
                            style={{ width: `${month.attendance_percentage || 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>No data available</p>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Users size={20} /> All Children
                </h3>
              </div>
              <div className="card-body">
                {data.children && data.children.length > 0 ? (
                  <div className="children-list">
                    {data.children.map((child) => (
                      <div key={child.id} className="child-item">
                        <div className="flex items-center gap-3">
                          <Avatar name={child.name} size="sm" />
                          <div>
                            <div className="font-medium">{child.name}</div>
                            <div className="text-sm text-muted">
                              {child.class_name} - {child.section_name}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold">
                            {child.attendance_percentage?.toFixed(0) || 0}%
                          </span>
                          {child.today_status && (
                            <Badge variant={getStatusBadgeVariant(child.today_status)}>
                              {child.today_status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>No children linked</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
