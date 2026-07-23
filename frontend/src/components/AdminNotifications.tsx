import { useState, useEffect } from 'react';
import { Bell, AlertTriangle, CheckCircle } from 'lucide-react';
import { getNotificationLogs } from '../api-client';
import type { Notification, NotificationType } from '../types';

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await getNotificationLogs();
      setNotifications(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const getTypeBadgeClass = (type: NotificationType) => {
    switch (type) {
      case 'ABSENCE':
        return 'badge-absent';
      case 'LATE':
        return 'badge-late';
      case 'EXCUSED':
        return 'badge-excused';
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(notifications.length / pageSize);
  const paginatedNotifications = notifications.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Parent Notifications</h1>
        <p className="page-subtitle">Log of all notifications sent to parents</p>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertTriangle size={20} />
            {error}
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Notification Log ({notifications.length} total)</h2>
          </div>

          {notifications.length === 0 ? (
            <div className="card-body">
              <div className="empty-state">
                <Bell size={48} className="empty-state-icon" />
                <h3 className="empty-state-title">No Notifications</h3>
                <p className="empty-state-text">
                  No parent notifications have been sent yet.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date/Time</th>
                      <th>Parent</th>
                      <th>Student</th>
                      <th>Type</th>
                      <th>Message</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedNotifications.map((notification) => (
                      <tr key={notification.id}>
                        <td style={{ fontSize: 'var(--font-size-sm)', whiteSpace: 'nowrap' }}>
                          {new Date(notification.created_at).toLocaleString()}
                        </td>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {notification.parent_name}
                        </td>
                        <td>{notification.student_name}</td>
                        <td>
                          <span className={`badge ${getTypeBadgeClass(notification.type)}`}>
                            {notification.type}
                          </span>
                        </td>
                        <td style={{ maxWidth: '300px' }}>
                          <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                            {notification.title}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {notification.message}
                          </div>
                        </td>
                        <td>
                          {notification.is_read ? (
                            <span className="badge badge-read" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle size={12} />
                              Read
                            </span>
                          ) : (
                            <span className="badge badge-unread">
                              Unread
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
