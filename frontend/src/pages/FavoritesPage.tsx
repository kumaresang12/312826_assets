import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FavoriteResponse, FavoriteListResponse, FavoriteListParams, PaginationMeta } from '../types';
import { get_favorites, remove_favorite, BASE } from '../api-client';

const BADGE_COLORS: Record<string, string> = {
  project: '#3B82F6',
  journey: '#8B5CF6',
  step: '#10B981'
};

export default function FavoritesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<FavoriteResponse[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<FavoriteListParams>({ page: 1, page_size: 10 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadFavorites();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const loadFavorites = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res: FavoriteListResponse = await get_favorites(filters);
      setItems(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await remove_favorite(id);
      setToast('Removed from favorites');
      loadFavorites();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRemovingId(null);
    }
  };

  const handleRowClick = (item: FavoriteResponse) => {
    if (item.item_type === 'project') {
      navigate(`/projects/${item.item_id}`);
    } else if (item.item_type === 'journey') {
      navigate(`/projects/${item.item_id}`);
    } else {
      navigate(`/projects/${item.item_id}`);
    }
  };

  const handleFilterChange = (value: string) => {
    setFilters({ ...filters, item_type: value || undefined, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
  };

  const handlePageSizeChange = (size: number) => {
    setFilters({ ...filters, page_size: size, page: 1 });
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div style={{ width: '100%', maxWidth: 1298, padding: '64px 0 0 0', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 64px)' }}>
      <div style={{ padding: '15px 8px 0 8px' }}>
        <div style={{ marginBottom: 2 }}>
          <h1 style={{ fontFamily: 'Inter', fontSize: 24, fontWeight: 500, lineHeight: '32px', color: '#1B203C', margin: 0 }}>My Worklist</h1>
        </div>
        <p style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 400, lineHeight: '20px', color: '#75787A', margin: 0 }}>Tasks assigned to you across all projects</p>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '16px 8px 0 8px' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}>
            <img src={`${BASE}/icons/container.svg`} alt="search" style={{ width: 16, height: 16 }} />
          </div>
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            style={{
              width: '100%',
              height: 44,
              padding: '13px 16px 13px 40px',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              fontFamily: 'Inter',
              fontSize: 14,
              fontWeight: 400,
              color: '#1B203C',
              outline: 'none'
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
          <select
            value={filters.item_type || ''}
            onChange={(e) => handleFilterChange(e.target.value)}
            style={{
              width: 44,
              height: 44,
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: 'pointer',
              fontFamily: 'Inter',
              fontSize: 14,
              padding: '0 8px',
              appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2375787A' d='M6 8L2 4h8z'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
              color: 'transparent'
            }}
          >
            <option value="">All</option>
            <option value="project">Project</option>
            <option value="journey">Journey</option>
            <option value="step">Step</option>
          </select>
        </div>
        <div style={{ display: 'flex', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: 8, overflow: 'hidden' }}>
          <button style={{ width: 40, height: 42, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'rgba(27,32,60,0.10)', border: 'none', cursor: 'pointer' }}>
            <img src={`${BASE}/icons/button.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div style={{ width: 1, height: 20, background: '#E1E6EA', alignSelf: 'center' }} />
          <button style={{ width: 40, height: 42, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <img src={`${BASE}/icons/button-1.svg`} alt="grid" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div style={{ margin: '12px 8px 0 8px', background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: 12, overflow: 'hidden', flex: 1 }}>
        <div style={{ display: 'flex', gap: 16, padding: '10px 16px', background: 'rgba(243,245,247,0.30)', borderBottom: '1px solid #E1E6EA' }}>
          <div style={{ width: 265, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Name</span>
            <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div style={{ width: 265, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Type</span>
            <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div style={{ width: 221, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Client</span>
            <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div style={{ width: 220, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Project</span>
            <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div style={{ width: 160 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 12, fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Actions</span>
          </div>
        </div>
        {isLoading ? (
          <div style={{ padding: 20 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} style={{ height: 53, display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px', borderBottom: '1px solid #E1E6EA' }}>
                <div style={{ width: 265, height: 20, background: '#F3F5F7', borderRadius: 4 }} className="skeleton" />
                <div style={{ width: 80, height: 20, background: '#F3F5F7', borderRadius: 4 }} className="skeleton" />
                <div style={{ width: 150, height: 20, background: '#F3F5F7', borderRadius: 4 }} className="skeleton" />
                <div style={{ width: 150, height: 20, background: '#F3F5F7', borderRadius: 4 }} className="skeleton" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#DD3C3C' }}>{error}</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#75787A', fontFamily: 'Inter', fontSize: 14 }}>No favorites yet.</div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              onClick={() => handleRowClick(item)}
              style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px', borderBottom: '1px solid #E1E6EA', cursor: 'pointer' }}
            >
              <div style={{ width: 265 }}>
                <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 500, lineHeight: '20px', color: '#1B203C' }}>{item.item_name}</span>
              </div>
              <div style={{ width: 265 }}>
                <span style={{
                  display: 'inline-block',
                  padding: '2px 8px',
                  background: `${BADGE_COLORS[item.item_type]}20`,
                  color: BADGE_COLORS[item.item_type],
                  borderRadius: 4,
                  fontFamily: 'Inter',
                  fontSize: 12,
                  fontWeight: 500,
                  textTransform: 'capitalize'
                }}>
                  {item.item_type}
                </span>
              </div>
              <div style={{ width: 221 }}>
                <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>{item.client_name || '-'}</span>
              </div>
              <div style={{ width: 220 }}>
                <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>{item.project_name || '-'}</span>
              </div>
              <div style={{ width: 160 }}>
                <button
                  onClick={(e) => { e.stopPropagation(); handleRemove(item.id); }}
                  disabled={removingId === item.id}
                  style={{
                    padding: '4px 10px',
                    border: '1px solid #E1E6EA',
                    borderRadius: 8,
                    background: 'transparent',
                    fontFamily: 'Inter',
                    fontSize: 12,
                    fontWeight: 500,
                    color: '#75787A',
                    cursor: removingId === item.id ? 'not-allowed' : 'pointer',
                    opacity: removingId === item.id ? 0.6 : 1
                  }}
                >
                  {removingId === item.id ? 'Removing…' : 'Remove'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>
            Showing {pagination.total_items > 0 ? `${startItem}–${endItem}` : '0'} of {pagination.total_items} results
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>Results per page</span>
            <div style={{ position: 'relative' }}>
              <select
                value={filters.page_size || 10}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                style={{
                  width: 50,
                  height: 32,
                  background: '#FCFCFC',
                  border: '1px solid #E1E6EA',
                  borderRadius: 8,
                  fontFamily: 'Inter',
                  fontSize: 13,
                  color: '#1B203C',
                  padding: '0 8px',
                  appearance: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image-fill.svg`} alt="dropdown" style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            style={{
              width: 36,
              height: 36,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer',
              opacity: pagination.page <= 1 ? 0.4 : 1
            }}
          >
            <img src={`${BASE}/icons/button-16.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => handlePageChange(p)}
              style={{
                width: 36,
                height: 36,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                background: pagination.page === p ? '#1B203C' : '#FCFCFC',
                border: pagination.page === p ? 'none' : '1px solid #E1E6EA',
                borderRadius: 8,
                fontFamily: 'Inter',
                fontSize: 13,
                fontWeight: 500,
                color: pagination.page === p ? '#FCFCFC' : '#75787A',
                cursor: 'pointer'
              }}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
            style={{
              width: 36,
              height: 36,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: pagination.page >= pagination.total_pages ? 'not-allowed' : 'pointer',
              opacity: pagination.page >= pagination.total_pages ? 0.4 : 1
            }}
          >
            <img src={`${BASE}/icons/button-17.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          padding: '12px 20px',
          background: '#1B203C',
          color: '#FFFFFF',
          borderRadius: 8,
          fontFamily: 'Inter',
          fontSize: 14,
          zIndex: 1000,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}