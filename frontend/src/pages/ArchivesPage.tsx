import { useState, useEffect } from 'react';
import type { ArchiveResponse, ArchiveItemType } from '../types';
import { get_archives, restore_archive } from '../api-client';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';

const TYPE_TABS: Array<{ value: ArchiveItemType | null; label: string }> = [
  { value: null, label: 'All' },
  { value: 'project', label: 'Projects' },
  { value: 'chat', label: 'Chats' },
  { value: 'agent', label: 'Agents' },
];

const TYPE_BADGE_COLORS: Record<ArchiveItemType, string> = {
  project: '#3B82F6',
  chat: '#10B981',
  agent: '#8B5CF6',
};

export default function ArchivesPage() {
  const [archives, setArchives] = useState<ArchiveResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<ArchiveItemType | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const fetchArchives = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { type?: ArchiveItemType; page?: number; page_size?: number } = {
        page: currentPage,
        page_size: 20,
      };
      if (typeFilter) {
        params.type = typeFilter;
      }
      const response = await get_archives(params);
      setArchives(response.items);
      setTotalPages(response.pagination?.total_pages || 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArchives();
  }, [typeFilter, currentPage]);

  const handleTypeFilter = (type: ArchiveItemType | null) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  const handleRestore = async (archive: ArchiveResponse) => {
    if (!window.confirm('Restore this item?')) return;
    setRestoringId(archive.id);
    try {
      await restore_archive(archive.id);
      setArchives((prev) => prev.filter((a) => a.id !== archive.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRestoringId(null);
    }
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const columns: Column<ArchiveResponse>[] = [
    {
      key: 'item_name',
      header: 'Name',
      render: (value) => (
        <span style={{ fontWeight: 500, color: 'var(--color-accent)' }}>{String(value)}</span>
      ),
    },
    {
      key: 'item_type',
      header: 'Type',
      render: (value) => {
        const type = value as ArchiveItemType;
        return (
          <span
            style={{
              display: 'inline-block',
              padding: 'var(--space-1) var(--space-2)',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: TYPE_BADGE_COLORS[type],
              color: 'var(--color-secondary)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 500,
              textTransform: 'capitalize',
            }}
          >
            {type}
          </span>
        );
      },
    },
    {
      key: 'archived_at',
      header: 'Archived',
      render: (value) => (
        <span style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-md)' }}>
          {formatDate(String(value))}
        </span>
      ),
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleRestore(row);
          }}
          disabled={restoringId === row.id}
          style={{
            padding: 'var(--space-2) var(--space-3)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            background: 'var(--color-secondary)',
            color: 'var(--color-accent)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            cursor: restoringId === row.id ? 'not-allowed' : 'pointer',
            opacity: restoringId === row.id ? 0.6 : 1,
            transition: 'background 0.2s',
          }}
        >
          {restoringId === row.id ? 'Restoring…' : 'Restore'}
        </button>
      ),
    },
  ];

  return (
    <Layout>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div
          className="page-header"
          style={{
            marginBottom: 'var(--space-6)',
            paddingTop: 'var(--space-16)',
          }}
        >
          <h1
            style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 600,
              color: 'var(--color-accent)',
              margin: 0,
            }}
          >
            Archives
          </h1>
          <p
            style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              marginTop: 'var(--space-2)',
            }}
          >
            View and restore archived projects, chats, and agents
          </p>
        </div>
        <div
          className="type-tabs"
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-4)',
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: 'var(--space-3)',
          }}
        >
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.label}
              onClick={() => handleTypeFilter(tab.value)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: typeFilter === tab.value ? 'var(--color-accent)' : 'transparent',
                color: typeFilter === tab.value ? 'var(--color-secondary)' : 'var(--color-primary)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'background 0.2s, color 0.2s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}
        {isLoading && (
          <div
            className="skeleton-container"
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        )}
        {!isLoading && archives.length === 0 && (
          <div
            className="empty-state"
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>
              No archived items
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Items you archive will appear here for easy restoration.
            </p>
          </div>
        )}
        {!isLoading && archives.length > 0 && (
          <div className="data-table-wrapper">
            <DataTable<ArchiveResponse>
              columns={columns}
              data={archives}
              sortable={true}
              onSort={(field, order) => {
                const sorted = [...archives].sort((a, b) => {
                  const aVal = a[field as keyof ArchiveResponse];
                  const bVal = b[field as keyof ArchiveResponse];
                  if (aVal === undefined || bVal === undefined) return 0;
                  if (aVal < bVal) return order === 'asc' ? -1 : 1;
                  if (aVal > bVal) return order === 'asc' ? 1 : -1;
                  return 0;
                });
                setArchives(sorted);
              }}
              emptyMessage="No archived items"
            />
          </div>
        )}
        {!isLoading && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 'var(--space-3)',
              marginTop: 'var(--space-6)',
            }}
          >
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
              }}
            >
              Next
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
}