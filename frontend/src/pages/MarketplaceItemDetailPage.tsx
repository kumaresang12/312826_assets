import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_marketplace_item, BASE } from '../api-client';
import type { MarketplaceItemDetailResponse } from '../types';

export default function MarketplaceItemDetailPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MarketplaceItemDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItemDetail = async () => {
    if (!itemId) {
      setError('Item ID is missing');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await get_marketplace_item(itemId);
      setItem(data);
    } catch (e) {
      const message = (e as Error).message;
      if (message.includes('404') || message.toLowerCase().includes('not found')) {
        setError('Item not found');
      } else {
        setError(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItemDetail();
  }, [itemId]);

  const categoryColors: Record<string, string> = {
    'AI Starters': '#46AFB8',
    'Templates': '#D9A439',
    'Integrations': '#8B5CF6',
    'Tools': '#10B981'
  };

  return (
    <Layout>
      <main className="detail-content" style={{ padding: 'var(--space-6)', maxWidth: '900px' }}>
        <button
          className="back-link"
          onClick={() => navigate('/marketplace')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: 'var(--space-2) 0',
            marginBottom: 'var(--space-6)',
            color: 'var(--color-bg)',
            fontFamily: 'var(--font-inter)',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          <img
            src={`${BASE}/icons/arrow-left.svg`}
            alt="Back"
            style={{ width: 16, height: 16 }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          Back to Marketplace
        </button>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            {error !== 'Item not found' && (
              <button
                onClick={fetchItemDetail}
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  padding: 'var(--space-1) var(--space-3)',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                Retry
              </button>
            )}
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{
              height: '80px',
              borderRadius: '12px',
              background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
              backgroundSize: '200% 100%',
              animation: 'skeleton-pulse 1.5s infinite'
            }} />
            <div style={{
              height: '200px',
              borderRadius: '12px',
              background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
              backgroundSize: '200% 100%',
              animation: 'skeleton-pulse 1.5s infinite'
            }} />
            <div style={{
              height: '150px',
              borderRadius: '12px',
              background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
              backgroundSize: '200% 100%',
              animation: 'skeleton-pulse 1.5s infinite'
            }} />
          </div>
        )}
        {!isLoading && !error && item && (
          <>
            <div className="item-header" style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 'var(--space-4)',
              marginBottom: 'var(--space-6)',
              padding: 'var(--space-6)',
              background: 'var(--color-primary)',
              borderRadius: '12px',
              border: '1px solid var(--color-success)',
              boxShadow: '0px 4px 27px 0px rgba(159, 190, 193, 0.09)'
            }}>
              <div className="item-icon" style={{
                width: '64px',
                height: '64px',
                borderRadius: '12px',
                background: item.icon_url ? 'transparent' : 'linear-gradient(135deg, #46AFB8, #D9A439)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {item.icon_url ? (
                  <img
                    src={item.icon_url}
                    alt={item.name}
                    style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <img
                    src={`${BASE}/icons/stars-01.svg`}
                    alt={item.name}
                    style={{ width: 32, height: 32, filter: 'brightness(0) invert(1)' }}
                  />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                  <h1 style={{
                    fontFamily: 'var(--font-inter)',
                    fontSize: '28px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    letterSpacing: '-0.56px',
                    margin: 0
                  }}>
                    {item.name}
                  </h1>
                  <span style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: '#FFFFFF',
                    backgroundColor: categoryColors[item.category] || '#6B7280'
                  }}>
                    {item.category}
                  </span>
                </div>
                <p style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '14px',
                  color: 'var(--color-secondary)',
                  lineHeight: '1.6',
                  margin: 0
                }}>
                  {item.description}
                </p>
                {item.popularity_score !== undefined && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    marginTop: 'var(--space-3)'
                  }}>
                    <img
                      src={`${BASE}/icons/star-01.svg`}
                      alt="Popularity"
                      style={{ width: 16, height: 16 }}
                    />
                    <span style={{
                      fontFamily: 'var(--font-inter)',
                      fontSize: '13px',
                      color: 'var(--color-secondary)'
                    }}>
                      Popularity: {item.popularity_score}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="item-details" style={{
              padding: 'var(--space-6)',
              background: 'var(--color-primary)',
              borderRadius: '12px',
              border: '1px solid var(--color-success)',
              marginBottom: 'var(--space-6)',
              boxShadow: '0px 4px 27px 0px rgba(159, 190, 193, 0.09)'
            }}>
              <h2 style={{
                fontFamily: 'var(--font-inter)',
                fontSize: '18px',
                fontWeight: 500,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-4)'
              }}>
                Details
              </h2>
              <div style={{
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-secondary)',
                lineHeight: '1.8',
                whiteSpace: 'pre-wrap'
              }}>
                {item.details}
              </div>
            </div>
            {item.documentation_url && (
              <div className="documentation-section" style={{
                padding: 'var(--space-6)',
                background: 'var(--color-primary)',
                borderRadius: '12px',
                border: '1px solid var(--color-success)',
                boxShadow: '0px 4px 27px 0px rgba(159, 190, 193, 0.09)'
              }}>
                <h2 style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '18px',
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-4)'
                }}>
                  Documentation
                </h2>
                <a
                  href={item.documentation_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    color: 'var(--color-bg)',
                    fontFamily: 'var(--font-inter)',
                    fontSize: '14px',
                    fontWeight: 500,
                    textDecoration: 'none'
                  }}
                >
                  <img
                    src={`${BASE}/icons/link-external-01.svg`}
                    alt="External link"
                    style={{ width: 16, height: 16 }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  View Documentation
                </a>
              </div>
            )}
            <div style={{
              display: 'flex',
              gap: 'var(--space-4)',
              marginTop: 'var(--space-6)',
              padding: 'var(--space-4)',
              background: 'var(--color-error)',
              borderRadius: '8px'
            }}>
              <div style={{ flex: 1 }}>
                <span style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '12px',
                  color: 'var(--color-secondary)',
                  display: 'block',
                  marginBottom: 'var(--space-1)'
                }}>
                  Created
                </span>
                <span style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '14px',
                  color: 'var(--color-accent)'
                }}>
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
              <div style={{ flex: 1 }}>
                <span style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '12px',
                  color: 'var(--color-secondary)',
                  display: 'block',
                  marginBottom: 'var(--space-1)'
                }}>
                  Last Updated
                </span>
                <span style={{
                  fontFamily: 'var(--font-inter)',
                  fontSize: '14px',
                  color: 'var(--color-accent)'
                }}>
                  {new Date(item.updated_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </>
        )}
        {!isLoading && error === 'Item not found' && (
          <div style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1.25rem', fontWeight: 500, color: 'var(--color-accent)' }}>
              Item not found
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              The marketplace item you're looking for doesn't exist or has been removed.
            </p>
            <button
              onClick={() => navigate('/marketplace')}
              style={{
                marginTop: 'var(--space-6)',
                padding: 'var(--space-2) var(--space-6)',
                background: 'var(--color-bg)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              Back to Marketplace
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
}