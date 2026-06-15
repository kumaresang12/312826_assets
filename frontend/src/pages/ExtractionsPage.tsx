import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_extractions, get_extraction, update_extraction, validate_extraction } from '../api-client';
import type { ExtractionResponse, ExtractionListParams, ExtractionUpdateRequest } from '../types';
import { EXTRACTION_STATUS_OPTIONS } from '../types';
export default function ExtractionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [extractions, setExtractions] = useState<ExtractionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailExtraction, setDetailExtraction] = useState<ExtractionResponse | null>(null);
  const [validating, setValidating] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExtractionListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Record<string, unknown>>({});
  const loadExtractions = async () => {
    setLoading(true);
    try {
      const res = await list_extractions(filters);
      setExtractions(res.items);
      setMeta(res.meta);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (extractionId: string) => {
    try {
      const extraction = await get_extraction(extractionId);
      setDetailExtraction(extraction);
      setEditData(extraction.extracted_data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailExtraction(null);
      loadExtractions();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleValidate = async (extractionId: string) => {
    setValidating(extractionId);
    try {
      const result = await validate_extraction(extractionId);
      showToast(result.is_valid ? 'Validation passed!' : `Validation failed: ${result.errors.length} errors`, result.is_valid ? 'success' : 'error');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setValidating(null);
    }
  };
  const handleSave = async () => {
    if (!detailExtraction) return;
    try {
      const updateReq: ExtractionUpdateRequest = { extracted_data: editData };
      const updated = await update_extraction(detailExtraction.id, updateReq);
      setDetailExtraction(updated);
      setEditMode(false);
      showToast('Extraction saved', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleMarkReviewed = async () => {
    if (!detailExtraction) return;
    try {
      const updated = await update_extraction(detailExtraction.id, { status: 'reviewed' });
      setDetailExtraction(updated);
      showToast('Marked as reviewed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getConfidenceClass = (score: number) => {
    if (score < 0.5) return 'confidence-low';
    if (score < 0.8) return 'confidence-medium';
    return 'confidence-high';
  };
  const columns: Column<ExtractionResponse>[] = [
    { key: 'document_id', header: 'Document ID', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'confidence_score', header: 'Confidence', render: (v) => <span className={getConfidenceClass(v as number)}>{((v as number) * 100).toFixed(1)}%</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleValidate(row.id)} disabled={validating === row.id}>
            {validating === row.id ? '⏳' : '✓'}
          </button>
        </div>
      ),
    },
  ];
  if (detailExtraction) {
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/extractions')}>← Back to Extractions</button>
        <div className="page-header">
          <div>
            <h1 className="page-title">Extraction Details</h1>
            <p className="page-subtitle">ID: {detailExtraction.id}</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => handleValidate(detailExtraction.id)} disabled={validating === detailExtraction.id}>
              {validating === detailExtraction.id ? 'Validating...' : '✓ Validate'}
            </button>
            {detailExtraction.status !== 'reviewed' && (
              <button className="btn btn-success" onClick={handleMarkReviewed}>✓ Mark Reviewed</button>
            )}
            {editMode ? (
              <>
                <button className="btn btn-secondary" onClick={() => setEditMode(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave}>Save</button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => setEditMode(true)}>✏️ Edit</button>
            )}
          </div>
        </div>
        <div className="detail-grid">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Information</h3></div>
            <div className="card-body">
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className="detail-value"><span className={`pill pill-${detailExtraction.status}`}>{detailExtraction.status}</span></span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Confidence</span>
                <span className={`detail-value ${getConfidenceClass(detailExtraction.confidence_score)}`}>
                  {(detailExtraction.confidence_score * 100).toFixed(1)}%
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Document ID</span>
                <span className="detail-value">{detailExtraction.document_id}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Created</span>
                <span className="detail-value">{new Date(detailExtraction.created_at).toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Extracted Data</h3></div>
            <div className="card-body">
              {editMode ? (
                <textarea
                  className="textarea"
                  style={{ minHeight: '300px', fontFamily: 'monospace' }}
                  value={JSON.stringify(editData, null, 2)}
                  onChange={(e) => {
                    try {
                      setEditData(JSON.parse(e.target.value));
                    } catch {
                      // ignore parse errors while typing
                    }
                  }}
                />
              ) : (
                <pre className="json-preview">{JSON.stringify(detailExtraction.extracted_data, null, 2)}</pre>
              )}
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Extractions</h1>
          <p className="page-subtitle">Review extracted data from documents</p>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <select
              className="select filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as ExtractionListParams['status'] || undefined, page: 1 })}
            >
              <option value="">All Status</option>
              {EXTRACTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="number"
              className="input"
              style={{ width: '120px' }}
              placeholder="Min confidence"
              step="0.1"
              min="0"
              max="1"
              value={filters.confidence_min || ''}
              onChange={(e) => setFilters({ ...filters, confidence_min: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
            />
            <input
              type="number"
              className="input"
              style={{ width: '120px' }}
              placeholder="Max confidence"
              step="0.1"
              min="0"
              max="1"
              value={filters.confidence_max || ''}
              onChange={(e) => setFilters({ ...filters, confidence_max: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
            />
          </div>
          <DataTable data={extractions} columns={columns} loading={loading} onRowClick={(row) => navigate(`/extractions/${row.id}`)} />
          {meta.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {meta.page} of {meta.total_pages}</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}