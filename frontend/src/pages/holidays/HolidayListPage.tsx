import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Holiday } from '../../types';

export default function HolidayListPage() {
  const navigate = useNavigate();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchHolidays = async () => {
      try {
        const data = await apiClient.getHolidays();
        setHolidays(data);
      } catch (err) {
        console.error('Failed to fetch holidays:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHolidays();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.deleteHoliday(deleteId);
      setHolidays(holidays.filter(h => h.id !== deleteId));
      setDeleteId(null);
    } catch (err) {
      console.error('Failed to delete holiday:', err);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Holiday Name', sortable: true },
    {
      key: 'type',
      label: 'Type',
      render: (holiday: Holiday) => (
        <Badge variant={
          holiday.type === 'national' ? 'primary' :
          holiday.type === 'religious' ? 'warning' : 'default'
        }>
          {holiday.type.charAt(0).toUpperCase() + holiday.type.slice(1)}
        </Badge>
      ),
    },
    { key: 'start_date', label: 'Start Date' },
    { key: 'end_date', label: 'End Date' },
    {
      key: 'actions',
      label: 'Actions',
      render: (holiday: Holiday) => (
        <div className="table-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Edit size={16} />}
            onClick={() => navigate(`/holidays/${holiday.id}/edit`)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteId(holiday.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Holidays"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Holidays' },
        ]}
        actions={
          <Link to="/holidays/new">
            <Button icon={<Plus size={16} />}>Add Holiday</Button>
          </Link>
        }
      />

      <div className="table-container">
        <Table
          columns={columns}
          data={holidays}
          keyExtractor={(h) => h.id}
          loading={loading}
          emptyMessage="No holidays found"
        />
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Holiday"
        message="Are you sure you want to delete this holiday?"
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
}
