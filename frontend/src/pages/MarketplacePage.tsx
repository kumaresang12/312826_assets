import React, { useState, useEffect } from 'react';
import type { MarketplaceItemResponse, MarketplaceItemDetailResponse, MarketplaceListParams } from '../types';
import { MARKETPLACE_CATEGORY_OPTIONS } from '../types';
import { get_marketplace_items, get_marketplace_item, BASE } from '../api-client';

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 12, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<MarketplaceListParams>({ page: 1, page_size: 12 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItemDetailResponse | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await get_marketplace_items(filters);
        setItems(res.items);
        setPagination(res.pagination);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [filters]);

  const handleSearch = (value: string) => {
    setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
  };

  const handleCategoryFilter = (category: string | undefined) => {
    setFilters(f => ({ ...f, category, page: 1 }));
  };

  const handleCardClick = async (item: MarketplaceItemResponse) => {
    setModalLoading(true);
    try {
      const detail = await get_marketplace_item(item.id);
      setSelectedItem(detail);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => setSelectedItem(null);

  const handlePageChange = (page: number) => {
    setFilters(f => ({ ...f, page }));
  };

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      ai_starter: 'AI Starter',
      template: 'Template',
      accelerator: 'Accelerator',
      integration: 'Integration'
    };
    return labels[cat] || cat;
  };

  const getCategoryColor = (cat: string) => {
    const colors: Record<string, string> = {
      ai_starter: '#59C0B7',
      template: '#8C47D1',
      accelerator: '#D9A439',
      integration: '#DD3C3C'
    };
    return colors[cat] || '#75787A';
  };

  return (
    <div style={{ width: '100%', maxWidth: 1298, padding: '64px 0 0 0' }}>
      <div style={{ padding: '0 8px' }}>
        <div style={{ marginBottom: 2 }}>
          <h1 style={{ fontFamily: 'Inter', fontSize: 24, fontWeight: 500, lineHeight: '32px', color: '#1B203C', margin: 0 }}>Marketplace</h1>
        </div>
        <p style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 400, lineHeight: '20px', color: '#75787A', margin: 0 }}>
          Discover AI starters, templates, and accelerators
        </p>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '16px 8px', marginTop: 16 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            type="text"
            placeholder="Search marketplace..."
            value={filters.search || ''}
            onChange={e => handleSearch(e.target.value)}
            style={{
              width: '100%',
              height: 44,
              padding: '13px 16px 13px 40px',
              fontFamily: 'Inter',
              fontSize: 14,
              fontWeight: 400,
              color: '#1B203C',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              outline: 'none'
            }}
          />
          <img
            src={`${BASE}/icons/container.svg`}
            alt="search"
            style={{ position: 'absolute', left: 14, top: 14, width: 16, height: 16 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => handleCategoryFilter(undefined)}
            style={{
              padding: '8px 16px',
              fontFamily: 'Inter',
              fontSize: 13,
              fontWeight: 500,
              color: !filters.category ? '#FCFCFC' : '#75787A',
              background: !filters.category ? '#1B203C' : '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: 8,
              cursor: 'pointer'
            }}
          >
            All
          </button>
          {MARKETPLACE_CATEGORY_OPTIONS.map(cat => (
            <button
              key={cat}
              onClick={() => handleCategoryFilter(cat)}
              style={{
                padding: '8px 16px',
                fontFamily: 'Inter',
                fontSize: 13,
                fontWeight: 500,
                color: filters.category === cat ? '#FCFCFC' : '#75787A',
                background: filters.category === cat ? '#1B203C' : '#FCFCFC',
                border: '1px solid #E1E6EA',
                borderRadius: 8,
                cursor: 'pointer'
              }}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24, padding: '24px 8px' }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} style={{ height: 200, background: '#F3F5F7', borderRadius: 12 }} className="skeleton" />
          ))}
        </div>
      ) : error ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#DD3C3C' }}>{error}</div>
      ) : items.length === 0 ? (
        <div style={{ padding: 60, textAlign: 'center', color: '#75787A', fontFamily: 'Inter', fontSize: 14 }}>
          No items found.
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24, padding: '24px 8px' }}>
            {items.map(item => (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E1E6EA',
                  borderRadius: 12,
                  padding: 20,
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s',
                  position: 'relative'
                }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)')}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
              >
                {item.popularity_score > 50 && (
                  <div style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    padding: '4px 8px',
                    background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)',
                    borderRadius: 4,
                    fontFamily: 'Inter',
                    fontSize: 10,
                    fontWeight: 500,
                    color: '#FFFFFF'
                  }}>
                    Popular
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    background: '#F3F5F7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {item.icon_url ? (
                      <img src={item.icon_url} alt={item.name} style={{ width: 32, height: 32 }} />
                    ) : (
                      <img src={`${BASE}/icons/container-4.svg`} alt="item" style={{ width: 24, height: 24 }} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{
                      fontFamily: 'Inter',
                      fontSize: 15,
                      fontWeight: 500,
                      color: '#1B203C',
                      margin: '0 0 6px 0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {item.name}
                    </h3>
                    <span style={{
                      display: 'inline-block',
                      padding: '3px 8px',
                      background: `${getCategoryColor(item.category)}15`,
                      borderRadius: 4,
                      fontFamily: 'Inter',
                      fontSize: 11,
                      fontWeight: 500,
                      color: getCategoryColor(item.category)
                    }}>
                      {getCategoryLabel(item.category)}
                    </span>
                  </div>
                </div>
                <p style={{
                  fontFamily: 'Inter',
                  fontSize: 13,
                  fontWeight: 400,
                  lineHeight: '20px',
                  color: '#75787A',
                  margin: 0,
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  {item.short_description}
                </p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, color: '#75787A' }}>
                Showing {((pagination.page - 1) * pagination.page_size) + 1}–{Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} results
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                style={{
                  width: 36,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#FCFCFC',
                  border: '1px solid #E1E6EA',
                  borderRadius: 8,
                  cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer',
                  opacity: pagination.page <= 1 ? 0.4 : 1
                }}
              >
                <img src={`${BASE}/icons/button-16.svg`} alt="prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => handlePageChange(p)}
                  style={{
                    width: 36,
                    height: 36,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: pagination.page === p ? '#1B203C' : '#FCFCFC',
                    border: pagination.page === p ? 'none' : '1px solid #E1E6EA',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontFamily: 'Inter',
                    fontSize: 13,
                    fontWeight: 500,
                    color: pagination.page === p ? '#FCFCFC' : '#75787A'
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
                  alignItems: 'center',
                  justifyContent: 'center',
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
        </>
      )}
      {(selectedItem || modalLoading) && (
        <div
          onClick={closeModal}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(27, 32, 60, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 600,
              maxHeight: '90vh',
              background: '#FFFFFF',
              borderRadius: 16,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {modalLoading ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, margin: '0 auto', borderRadius: 8, background: '#F3F5F7' }} className="skeleton" />
                <p style={{ marginTop: 16, color: '#75787A' }}>Loading...</p>
              </div>
            ) : selectedItem && (
              <>
                <div style={{ padding: 24, borderBottom: '1px solid #E1E6EA' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                    <div style={{
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      background: '#F3F5F7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {selectedItem.icon_url ? (
                        <img src={selectedItem.icon_url} alt={selectedItem.name} style={{ width: 40, height: 40 }} />
                      ) : (
                        <img src={`${BASE}/icons/container-4.svg`} alt="item" style={{ width: 32, height: 32 }} />
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h2 style={{ fontFamily: 'Inter', fontSize: 20, fontWeight: 500, color: '#1B203C', margin: '0 0 8px 0' }}>
                        {selectedItem.name}
                      </h2>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        background: `${getCategoryColor(selectedItem.category)}15`,
                        borderRadius: 6,
                        fontFamily: 'Inter',
                        fontSize: 12,
                        fontWeight: 500,
                        color: getCategoryColor(selectedItem.category)
                      }}>
                        {getCategoryLabel(selectedItem.category)}
                      </span>
                    </div>
                    <button
                      onClick={closeModal}
                      style={{
                        width: 32,
                        height: 32,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 20,
                        color: '#75787A'
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
                  <p style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 400, lineHeight: '22px', color: '#75787A', margin: '0 0 20px 0' }}>
                    {selectedItem.short_description}
                  </p>
                  <h3 style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', margin: '0 0 12px 0' }}>Description</h3>
                  <p style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '20px', color: '#75787A', margin: '0 0 24px 0' }}>
                    {selectedItem.full_description}
                  </p>
                  {selectedItem.features && selectedItem.features.length > 0 && (
                    <>
                      <h3 style={{ fontFamily: 'Inter', fontSize: 14, fontWeight: 500, color: '#1B203C', margin: '0 0 12px 0' }}>Features</h3>
                      <ul style={{ margin: '0 0 24px 0', paddingLeft: 20 }}>
                        {selectedItem.features.map((feature, idx) => (
                          <li key={idx} style={{ fontFamily: 'Inter', fontSize: 13, fontWeight: 400, lineHeight: '24px', color: '#75787A' }}>
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {selectedItem.documentation_url && (
                    <a
                      href={selectedItem.documentation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 20px',
                        background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)',
                        borderRadius: 8,
                        fontFamily: 'Inter',
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#FFFFFF',
                        textDecoration: 'none'
                      }}
                    >
                      View Documentation
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}