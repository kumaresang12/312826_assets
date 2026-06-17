import { useState, useEffect } from 'react';
import { list_documents, delete_document } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { DocumentResponse, DocumentListParams, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
function formatDate(val: string): string {
  return new Date(val).toLocaleDateString('en-US');
}
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const loadDocs = async (params: DocumentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadDocs(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof DocumentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try { await delete_document(id); setToast('Document deleted'); loadDocs(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'file_size_bytes', header: 'Size', render: v => `${Math.round((v as number) / 1024)} KB` },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <a href={row.file_url} target="_blank" rel="noopener noreferrer" className="action-btn" title="View">🔗</a>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Documents</h1></div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.document_type || ''} onChange={e => handleFilterChange('document_type', e.target.value)}>
            <option value="">All</option>
            {DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Claim ID</label>
          <input className="filter-input" placeholder="UUID..." value={filters.claim_id || ''} onChange={e => handleFilterChange('claim_id', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : (
          <>
            <DataTable data={documents} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}