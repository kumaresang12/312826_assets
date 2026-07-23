import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, CalendarDays } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Badge } from '../../components/Badge';
import { ConfirmDialog } from '../../components/Modal';
import { getHolidays, deleteHoliday } from '../../api-client';
import { Holiday } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function HolidayListPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [holidayToDelete, setHolidayToDelete] = useState<Holiday | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const data = await getHolidays();
      setHolidays(data);
    } catch (error) {
      showNotification('Failed to load holidays', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const handleDelete = async () => {
    if (!holidayToDelete) return;
    setIsDeleting(true);
    try {
      await deleteHoliday(holidayToDelete.id);
      showNotification('Holiday deleted successfully', 'success');
      setHolidays((prev) => prev.filter((h) => h.id !== holidayToDelete.id));
      setDeleteModalOpen(false);
      setHolidayToDelete(null);
    } catch (error) {
      showNotification('Failed to delete holiday', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const getTypeVariant = (type: string): 'primary' | 'success' | 'warning' => {
    switch (type) {
      case 'national':
        return 'primary';
      case 'religious':
        return 'success';
      default:
        return 'warning';
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Holiday Name',
      sortable: true,
    },
    {
      key: 'type',
      label: 'Type',
      render: (holiday: Holiday) => (
        <Badge variant={getTypeVariant(holiday.type)} style={{ textTransform: 'capitalize' }}>
          {holiday.type}
        </Badge>
      ),
    },
    {
      key: 'start_date',
      label: 'Start Date',
      sortable: true,
      render: (holiday: Holiday) => new Date(holiday.start_date).toLocaleDateString(),
    },
    {
      key: 'end_date',
      label: 'End Date',
      render: (holiday: Holiday) => new Date(holiday.end_date).toLocaleDateString(),
    },
    {
      key: 'duration',
      label: 'Duration',
      render: (holiday: Holiday) => {
        const start = new Date(holiday.start_date);
        const end = new Date(holiday.end_date);
        const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return `${days} day${days > 1 ? 's' : ''}`;
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '100px',
      render: (holiday: Holiday) => (
        <div className="flex gap-2">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/holidays/${holiday.id}/edit`);
            }}
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setHolidayToDelete(holiday);
              setDeleteModalOpen(true);
            }}
            title="Delete"
            style={{ color: 'var(--color-error-600)' }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Holidays</h1>
          <p className="page-subtitle">Manage school holidays and events</p>
        </div>
        <Link to="/holidays/new" className="btn btn-primary">
          <Plus size={16} />
          Add Holiday
        </Link>
      </div>

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={holidays}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No holidays configured"
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Holiday"
        message={`Are you sure you want to delete "${holidayToDelete?.name}"?`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
