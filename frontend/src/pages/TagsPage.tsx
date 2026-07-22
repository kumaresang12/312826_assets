import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { TagResponse } from '../types';
import { get_tags } from '../api-client';

export default function TagsPage() {
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadTags = async (searchTerm?: string) => {
    try {
      setLoading(true);
      const response = await get_tags(searchTerm ? { search: searchTerm } : {});
      setTags(response);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (search) {
        loadTags(search);
      } else {
        loadTags();
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [search]);

  const columns: Column<TagResponse>[] = [
    { key: 'name', header: 'Tag Name' },
    {
      key: 'usage_count',
      header: 'Usage Count',
      render: (count) => (
        <span className="badge badge-success">
          {String(count)}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tags</h1>
        <p className="page-subtitle">View and search expense tags</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <div className="form-group" style={{ maxWidth: '300px' }}>
          <label className="form-label">Search Tags</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={tags}
        columns={columns}
        loading={loading}
        emptyMessage="No tags found. Tags are automatically created when you add them to expenses."
      />

      {toast && (
        <div className="toast toast-error">
          {toast}
          <button
            style={{ float: 'right', background: 'none', border: 'none' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}