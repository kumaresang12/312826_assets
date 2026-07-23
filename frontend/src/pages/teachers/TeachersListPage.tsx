import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { api } from '../../api-client';
import type { Teacher } from '../../types';
import type { Column } from '../../components/common/DataTable';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function TeachersListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchTeachers();
  }, [page, search]);

  const fetchTeachers = async () => {
    setIsLoading(true);
    try {
      const response = await api.getTeachers({
        search: search || undefined,
        page,
        page_size: 20,
      });
      setTeachers(response.items || []);
      setTotalPages(response.total_pages || 1);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await api.deleteTeacher(deleteId);
      showToast('success', 'Success', 'Teacher deleted successfully');
      fetchTeachers();
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete teacher');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const columns: Column<Teacher>[] = [
    {
      key: 'name',
      header: 'Teacher',
      sortable: true,
      render: (teacher) => (
        <div className="flex items-center gap-3">
          <Avatar name={teacher.name} size="sm" />
          <div>
            <div className="font-medium">{teacher.name}</div>
            <div className="text-xs text-muted">{teacher.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (teacher) => teacher.department || '-',
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (teacher) => teacher.phone || '-',
    },
    {
      key: 'assigned_classes',
      header: 'Classes',
      render: (teacher) => teacher.assigned_classes?.length || 0,
    },
    {
      key: 'status',
      header: 'Status',
      render: (teacher) => (
        <Badge variant={getStatusBadgeVariant(teacher.status)}>
          {teacher.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (teacher) => (
        <div className="flex gap-2">
          <Link to={`/teachers/${teacher.id}`} className="btn btn-ghost btn-sm">
            <Eye size={14} />
          </Link>
          <Link to={`/teachers/${teacher.id}/edit`} className="btn btn-ghost btn-sm">
            <Edit size={14} />
          </Link>
          <button className="btn btn-ghost btn-sm" onClick={() => setDeleteId(teacher.id)}>
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="page-subtitle">Manage teacher accounts and assignments</p>
        </div>
        <Link to="/teachers/new" className="btn btn-primary">
          <Plus size={16} />
          Add Teacher
        </Link>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group" style={{ flex: 1, maxWidth: 320 }}>
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                placeholder="Search teachers..."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable<Teacher>
            columns={columns}
            data={teachers}
            keyField="id"
            isLoading={isLoading}
            onRowClick={(teacher) => navigate(`/teachers/${teacher.id}`)}
            emptyMessage="No teachers found"
          />
        </div>
        {totalPages > 1 && (
          <div className="card-footer">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Teacher"
        message="Are you sure you want to delete this teacher?"
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
