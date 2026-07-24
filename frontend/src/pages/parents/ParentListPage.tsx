import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loading } from '../../components/ui/Spinner';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { parentsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import { useDebounce } from '../../hooks/useDebounce';
import type { Parent, ApiError } from '../../types';

export function ParentListPage() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pageSize = 20;
  const debouncedSearch = useDebounce(searchTerm, 300);
  const { showError, showSuccess } = useNotifications();

  useEffect(() => {
    const fetchParents = async () => {
      setLoading(true);
      try {
        const response = await parentsApi.list();
        let filtered = response.items;
        if (debouncedSearch) {
          const search = debouncedSearch.toLowerCase();
          filtered = filtered.filter(p =>
            p.first_name.toLowerCase().includes(search) ||
            p.last_name.toLowerCase().includes(search) ||
            p.email.toLowerCase().includes(search)
          );
        }
        setTotal(filtered.length);
        const start = (page - 1) * pageSize;
        setParents(filtered.slice(start, start + pageSize));
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load parents', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchParents();
  }, [page, debouncedSearch, showError]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await parentsApi.delete(deleteId);
      setParents(prev => prev.filter(p => p.id !== deleteId));
      showSuccess('Parent deleted successfully');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to delete parent', error.detail);
    }
    setDeleteId(null);
  };

  return (
    <div>
      <PageHeader
        title="Parents"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Parents' },
        ]}
        actions={
          <Link to="/parents/new">
            <Button><Plus size={16} /> Add Parent</Button>
          </Link>
        }
      />

      <Card>
        <CardBody>
          <div className="flex gap-4 mb-4">
            <div style={{ flex: 1, maxWidth: 300 }}>
              <Input
                placeholder="Search parents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search size={16} />}
              />
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : parents.length === 0 ? (
            <div className="empty-state">
              <p>No parents found</p>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Relationship</th>
                      <th>Phone</th>
                      <th>Linked Students</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parents.map(parent => (
                      <tr key={parent.id}>
                        <td>
                          <Link to={`/parents/${parent.id}`} className="link">
                            {parent.first_name} {parent.last_name}
                          </Link>
                        </td>
                        <td>{parent.email}</td>
                        <td style={{ textTransform: 'capitalize' }}>{parent.relationship}</td>
                        <td>{parent.phone || '-'}</td>
                        <td>{parent.linked_students.length}</td>
                        <td>
                          <div className="flex gap-2">
                            <Link to={`/parents/${parent.id}/edit`}>
                              <Button variant="ghost" size="sm"><Edit size={14} /></Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteId(parent.id)}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                totalPages={Math.ceil(total / pageSize)}
                onPageChange={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Parent"
        message="Are you sure you want to delete this parent? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
