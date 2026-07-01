import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_banners, get_featured_products } from '../api-client';
import type { BannerResponse, ProductResponse } from '../types';
import { BASE } from '../api-client';

export default function HomePage() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState<BannerResponse[]>([]);
  const [featured, setFeatured] = useState<ProductResponse[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [bannersRes, featuredRes] = await Promise.all([
          get_banners(),
          get_featured_products({ limit: 8 })
        ]);
        setBanners(bannersRes.items);
        setFeatured(featuredRes.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (banners.length > 1) {
      intervalRef.current = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % banners.length);
      }, 5000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [banners.length]);

  const handleBannerClick = (banner: BannerResponse) => {
    if (banner.link_url.startsWith('http')) {
      window.open(banner.link_url, '_blank');
    } else {
      navigate(banner.link_url);
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} style={{ color: i <= rating ? '#f59e0b' : '#e2e8f0' }}>★</span>
      );
    }
    return stars;
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div>
      {banners.length > 0 && (
        <div className="banner-carousel">
          <div className="banner-slide" onClick={() => handleBannerClick(banners[currentSlide])}>
            <img
              src={banners[currentSlide].image_url || `${BASE}/placeholder-banner.jpg`}
              alt={banners[currentSlide].title}
            />
            <div className="banner-content">
              <h2>{banners[currentSlide].title}</h2>
              <p>{banners[currentSlide].subtitle}</p>
              <button className="btn btn-primary">Shop Now</button>
            </div>
          </div>
          {banners.length > 1 && (
            <div className="banner-dots">
              {banners.map((_, idx) => (
                <div
                  key={idx}
                  className={`banner-dot ${idx === currentSlide ? 'active' : ''}`}
                  onClick={(e) => { e.stopPropagation(); setCurrentSlide(idx); }}
                />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="page-header flex flex-between flex-center">
        <div>
          <h1>Featured Products</h1>
          <p>Discover our hand-picked selection</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/products')}>
          View All Products
        </button>
      </div>
      {featured.length === 0 ? (
        <div className="empty-state">
          <h3>No featured products</h3>
          <p>Check back later for new arrivals</p>
        </div>
      ) : (
        <div className="grid grid-4">
          {featured.map(product => (
            <div
              key={product.id}
              className="product-card"
              onClick={() => navigate(`/product/${product.id}`)}
            >
              <div style={{ position: 'relative' }}>
                <img
                  className="product-card-image"
                  src={product.image_url || `${BASE}/placeholder-product.jpg`}
                  alt={product.name}
                />
                {product.is_featured && <span className="featured-badge">⭐ Featured</span>}
                <span className={`badge stock-badge ${product.stock_quantity > 0 ? 'badge-green' : 'badge-red'}`}>
                  {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
              <div className="product-card-body">
                <div className="product-card-category">{product.category}</div>
                <div className="product-card-title">{product.name}</div>
                <div className="product-card-price">
                  ${product.price.toFixed(2)}
                  {product.original_price && (
                    <span className="original">${product.original_price.toFixed(2)}</span>
                  )}
                </div>
                <div className="product-card-rating">
                  {renderStars(product.rating)}
                  <span style={{ color: '#64748b', marginLeft: '4px' }}>({product.review_count})</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}