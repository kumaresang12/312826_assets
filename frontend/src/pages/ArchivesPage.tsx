import React, { useState, useEffect } from 'react';
import { get_archives, toggle_project_archive } from '../api-client';
import type { ArchivedItem, ArchivesListParams, ArchivedItemType } from '../types';
const ArchivesPage: React.FC = () => {
  const [items, setItems] = useState<ArchivedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ArchivedItemType | ''>('');
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadArchives = async (params: ArchivesListParams) => {
    setLoading(true);
    const res = await get_archives(params);
    setItems(res.items);
    setLoading(false);
  };
  useEffect(() => {
    loadArchives({ item_type: filter || undefined, search: search || undefined });
  }, [filter, search]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setSearch(v), 300);
    setDebounce(t);
  };
  const handleRestore = async (item: ArchivedItem) => {
    if (item.item_type !== 'project') return;
    await toggle_project_archive(item.id, { archived: false });
    setItems(prev => prev.filter(i => i.id !== item.id));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Archives</h1>
        <p className="page-subtitle">Archived projects and completed tasks</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <input type="text" className="search-input" placeholder="Search..." onChange={handleSearchChange} style={{ paddingLeft: '16px' }} />
        </div>
        <select className="page-size-dropdown" style={{ width: '150px' }} value={filter} onChange={e => setFilter(e.target.value as ArchivedItemType | '')}>
          <option value="">All Types</option>
          <option value="project">Projects</option>
          <option value="task">Tasks</option>
        </select>
      </div>
      {loading ? <div className="loading-screen">Loading...</div> : items.length === 0 ? (
        <div className="empty-state">No archived items</div>
      ) : (
        <div className="table-container">
          <div className="table-header" style={{ gridTemplateColumns: '1fr 100px 150px 150px 80px' }}>
            <div className="table-header-cell">Name</div>
            <div className="table-header-cell">Type</div>
            <div className="table-header-cell">Client</div>
            <div className="table-header-cell">Archived</div>
            <div className="table-header-cell">Actions</div>
          </div>
          {items.map(item => (
            <div key={item.id} className="table-row" style={{ gridTemplateColumns: '1fr 100px 150px 150px 80px' }}>
              <div className="cell-client">{item.name}</div>
              <div className="cell-text">{item.item_type}</div>
              <div className="cell-text">{item.client_name || '-'}</div>
              <div className="cell-text">{new Date(item.archived_at).toLocaleDateString()}</div>
              <div>{item.item_type === 'project' && <button onClick={() => handleRestore(item)} style={{ padding: '4px 8px', background: 'var(--color-surface)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Restore</button>}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default ArchivesPage;