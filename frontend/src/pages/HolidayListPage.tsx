import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, Calendar as CalendarIcon } from 'lucide-react';
import { getHolidays, deleteHoliday } from '../api-client';
import { Holiday } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function HolidayListPage() {
  const { showToast } = useNotification();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHolidays();
  }, []);

  const loadHolidays = async () => {
    try {
      const data = await getHolidays();
      setHolidays(data);
    } catch (error) {
      console.error('Failed to load holidays:', error);
      showToast('error', 'Failed to load holidays');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await deleteHoliday(id);
      showToast('success', 'Holiday deleted', `${name} has been removed`);
      loadHolidays();
    } catch (error) {
      showToast('error', 'Failed to delete holiday');
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'national':
        return 'badge-primary';
      case 'religious':
        return 'badge-warning';
      case 'school':
        return 'badge-info';
      default:
        return 'badge-gray';
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Holidays</h1>
            <p className="page-subtitle">Manage school holidays and events</p>
          </div>
          <Link to="/holidays/new" className="btn btn-primary">
            <Plus size={18} />
            Add Holiday
          </Link>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : holidays.length === 0 ? (
          <div className="empty-state">
            <CalendarIcon size={48} style={{ color: 'var(--color-text-muted)' }} />
            <h3 className="empty-state-title">No holidays found</h3>
            <p className="empty-state-description">Add holidays to mark non-working days</p>
            <Link to="/holidays/new" className="btn btn-primary">
              <Plus size={18} />
              Add Holiday
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Holiday</th>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((holiday) => {
                  const start = new Date(holiday.start_date);
                  const end = new Date(holiday.end_date);
                  const duration = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                  return (
                    <tr key={holiday.id}>
                      <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{holiday.name}</td>
                      <td>
                        <span className={`badge ${getTypeColor(holiday.type)}`} style={{ textTransform: 'capitalize' }}>
                          {holiday.type}
                        </span>
                      </td>
                      <td>{holiday.start_date}</td>
                      <td>{holiday.end_date}</td>
                      <td>{duration} day{duration > 1 ? 's' : ''}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/holidays/${holiday.id}/edit`} className="btn btn-ghost btn-icon">
                            <Edit size={16} />
                          </Link>
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => handleDelete(holiday.id, holiday.name)}
                            style={{ color: 'var(--color-error-600)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
