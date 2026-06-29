import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_product, list_product_reviews, get_related_products, create_review, mark_review_helpful } from '../api-client';
import type { ProductDetailResponse, ReviewResponse, ProductListResponse, ReviewCreateRequest, ReviewListParams, ProductVariantResponse } from '../types';
import { BASE } from '../api-client';
function StarRating({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="stars">☆☆☆☆☆</span>;
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <span className="stars">
      {'★'.repeat(full)}
      {half ? '⯨' : ''}
      {'☆'.repeat(empty)}
    </span>
  );
}
export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductDetailResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [related, setRelated] = useState<ProductListResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantResponse | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'specifications' | 'reviews'>('description');
  const [reviewParams, setReviewParams] = useState<ReviewListParams>({ sort_by: 'created_at', order: 'desc', page: 1, page_size: 10 });
  const [reviewTotal, setReviewTotal] = useState(0);
  const [reviewTotalPages, setReviewTotalPages] = useState(0);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [helpfulLoading, setHelpfulLoading] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState<ReviewCreateRequest>({
    reviewer_name: '',
    reviewer_email: '',
    rating: 5,
    title: '',
    comment: ''
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  useEffect(() => {
    if (!id) return;
    const loadProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_product(id);
        setProduct(data);
        if (data.variants.length > 0) {
          setSelectedVariant(data.variants[0]);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [id]);
  useEffect(() => {
    if (!id) return;
    const loadRelated = async () => {
      try {
        const data = await get_related_products(id, 4);
        setRelated(data.items);
      } catch (e) {
        console.error('Failed to load related products:', e);
      }
    };
    loadRelated();
  }, [id]);
  useEffect(() => {
    if (!id) return;
    const loadReviews = async () => {
      setLoadingReviews(true);
      try {
        const data = await list_product_reviews(id, reviewParams);
        if (reviewParams.page === 1) {
          setReviews(data.items);
        } else {
          setReviews((prev) => [...prev, ...data.items]);
        }
        setReviewTotal(data.total);
        setReviewTotalPages(data.total_pages);
      } catch (e) {
        console.error('Failed to load reviews:', e);
      } finally {
        setLoadingReviews(false);
      }
    };
    loadReviews();
  }, [id, reviewParams]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleHelpful = async (reviewId: string) => {
    setHelpfulLoading(reviewId);
    try {
      const updated = await mark_review_helpful(reviewId);
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
      setToast({ message: 'Thanks for your feedback!', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setHelpfulLoading(null);
    }
  };
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (reviewForm.comment.length < 10) {
      setToast({ message: 'Comment must be at least 10 characters', type: 'error' });
      return;
    }
    setSubmittingReview(true);
    try {
      const newReview = await create_review(id, reviewForm);
      setReviews((prev) => [newReview, ...prev]);
      setReviewForm({ reviewer_name: '', reviewer_email: '', rating: 5, title: '', comment: '' });
      setToast({ message: 'Review submitted successfully!', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmittingReview(false);
    }
  };
  const loadMoreReviews = () => {
    setReviewParams((prev) => ({ ...prev, page: (prev.page || 1) + 1 }));
  };
  const handleReviewSortChange = (sortBy: ReviewListParams['sort_by']) => {
    setReviewParams({ ...reviewParams, sort_by: sortBy, page: 1 });
  };
  const getDisplayPrice = () => {
    if (!product) return 0;
    const basePrice = product.sale_price ?? product.price;
    const adjustment = selectedVariant?.price_adjustment ?? 0;
    return basePrice + adjustment;
  };
  const maxQty = selectedVariant?.stock_quantity ?? product?.stock_quantity ?? 99;
  if (loading) {
    return (
      <div>
        <div className="back-btn" onClick={() => navigate(-1)}>← Back to Products</div>
        <div className="card">Loading product details...</div>
      </div>
    );
  }
  if (error || !product) {
    return (
      <div>
        <div className="back-btn" onClick={() => navigate(-1)}>← Back to Products</div>
        <div className="card" style={{ color: 'var(--accent)' }}>Error: {error || 'Product not found'}</div>
      </div>
    );
  }
  const groupedVariants = product.variants.reduce((acc, v) => {
    if (!acc[v.variant_type]) acc[v.variant_type] = [];
    acc[v.variant_type].push(v);
    return acc;
  }, {} as Record<string, ProductVariantResponse[]>);
  return (
    <div>
      <div className="back-btn" onClick={() => navigate(-1)}>
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        Back to Products
      </div>
      <div className="detail-layout">
        <div className="gallery">
          <div className="gallery-main">
            {product.images.length > 0 ? (
              <img
                src={product.images[selectedImage]?.image_url}
                alt={product.images[selectedImage]?.alt_text || product.name}
                onError={(e) => { (e.target as HTMLImageElement).src = `${BASE}/placeholder.svg`; }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No Image Available
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="gallery-thumbs">
              {product.images.map((img, idx) => (
                <div
                  key={img.id}
                  className={`gallery-thumb ${idx === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(idx)}
                >
                  <img src={img.image_url} alt={img.alt_text || `Thumbnail ${idx + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="detail-info">
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '8px' }}>{product.category_name}</p>
          <h1>{product.name}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '12px' }}>SKU: {product.sku}</p>
          <div className="detail-rating">
            <StarRating rating={product.average_rating} />
            <span style={{ color: 'var(--text-muted)' }}>
              {product.average_rating?.toFixed(1) || 'No ratings'} ({product.review_count} reviews)
            </span>
          </div>
          <div className="detail-price">
            ${getDisplayPrice().toFixed(2)}
            {product.sale_price && (
              <span className="original">${product.price.toFixed(2)}</span>
            )}
          </div>
          {product.short_description && (
            <p style={{ marginBottom: '20px', color: 'var(--text-muted)' }}>{product.short_description}</p>
          )}
          {Object.entries(groupedVariants).map(([type, variants]) => (
            <div key={type} className="variants">
              <div className="variant-title">{type.charAt(0).toUpperCase() + type.slice(1)}</div>
              <div className="variant-options">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    className={`variant-btn ${selectedVariant?.id === v.id ? 'active' : ''}`}
                    onClick={() => setSelectedVariant(v)}
                    disabled={!v.is_available}
                  >
                    {v.variant_value}
                    {v.price_adjustment !== 0 && (
                      <span style={{ fontSize: '12px', marginLeft: '4px' }}>
                        ({v.price_adjustment > 0 ? '+' : ''}${v.price_adjustment.toFixed(2)})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="quantity-selector">
            <span>Quantity:</span>
            <div className="quantity-controls">
              <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} disabled={quantity >= maxQty}>+</button>
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              {product.is_in_stock ? `${product.stock_quantity} in stock` : 'Out of stock'}
            </span>
          </div>
          <span className={`stock-badge ${product.is_in_stock ? 'stock-in' : 'stock-out'}`}>
            {product.is_in_stock ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </div>
      <div className="card" style={{ marginTop: '40px' }}>
        <div className="tabs">
          <div className={`tab ${activeTab === 'description' ? 'active' : ''}`} onClick={() => setActiveTab('description')}>
            Description
          </div>
          <div className={`tab ${activeTab === 'specifications' ? 'active' : ''}`} onClick={() => setActiveTab('specifications')}>
            Specifications
          </div>
          <div className={`tab ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>
            Reviews ({product.review_count})
          </div>
        </div>
        <div className="tab-content">
          {activeTab === 'description' && (
            <div>
              {product.full_description ? (
                <p style={{ lineHeight: '1.8' }}>{product.full_description}</p>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>No description available.</p>
              )}
            </div>
          )}
          {activeTab === 'specifications' && (
            <div>
              {product.specifications && Object.keys(product.specifications).length > 0 ? (
                <table className="specs-table">
                  <tbody>
                    {Object.entries(product.specifications).map(([key, value]) => (
                      <tr key={key}>
                        <td>{key}</td>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>No specifications available.</p>
              )}
            </div>
          )}
          {activeTab === 'reviews' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{reviewTotal} reviews</span>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={reviewParams.sort_by}
                  onChange={(e) => handleReviewSortChange(e.target.value as ReviewListParams['sort_by'])}
                >
                  <option value="created_at">Most Recent</option>
                  <option value="rating">Highest Rated</option>
                  <option value="helpful_count">Most Helpful</option>
                </select>
              </div>
              {reviews.length === 0 && !loadingReviews ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>
                  No reviews yet. Be the first to review this product!
                </p>
              ) : (
                <>
                  {reviews.map((review) => (
                    <div key={review.id} className="review-card">
                      <div className="review-header">
                        <div className="reviewer-info">
                          <div className="reviewer-avatar">{review.reviewer_name.charAt(0).toUpperCase()}</div>
                          <div>
                            <div className="reviewer-name">{review.reviewer_name}</div>
                            <div className="review-date">{new Date(review.created_at).toLocaleDateString()}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <StarRating rating={review.rating} />
                          {review.is_verified_purchase && (
                            <div className="verified-badge">
                              <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                              </svg>
                              Verified Purchase
                            </div>
                          )}
                        </div>
                      </div>
                      {review.title && <div className="review-title">{review.title}</div>}
                      <p className="review-comment">{review.comment}</p>
                      <div className="review-actions">
                        <button
                          className="helpful-btn"
                          onClick={() => handleHelpful(review.id)}
                          disabled={helpfulLoading === review.id}
                        >
                          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/>
                          </svg>
                          {helpfulLoading === review.id ? 'Updating...' : `Helpful (${review.helpful_count})`}
                        </button>
                      </div>
                    </div>
                  ))}
                  {(reviewParams.page || 1) < reviewTotalPages && (
                    <div style={{ textAlign: 'center', marginTop: '20px' }}>
                      <button className="btn btn-secondary" onClick={loadMoreReviews} disabled={loadingReviews}>
                        {loadingReviews ? 'Loading...' : 'Load More Reviews'}
                      </button>
                    </div>
                  )}
                </>
              )}
              <form className="review-form" onSubmit={handleSubmitReview}>
                <h3 style={{ marginBottom: '16px' }}>Write a Review</h3>
                <div className="form-group">
                  <label className="form-label required">Your Name</label>
                  <input
                    type="text"
                    className="input"
                    value={reviewForm.reviewer_name}
                    onChange={(e) => setReviewForm((f) => ({ ...f, reviewer_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={reviewForm.reviewer_email}
                    onChange={(e) => setReviewForm((f) => ({ ...f, reviewer_email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Rating</label>
                  <div className="star-input">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={star <= reviewForm.rating ? 'filled' : ''}
                        onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Review Title</label>
                  <input
                    type="text"
                    className="input"
                    value={reviewForm.title || ''}
                    onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Summarize your review"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Your Review</label>
                  <textarea
                    className="textarea"
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    required
                    minLength={10}
                    placeholder="Share your experience with this product (minimum 10 characters)"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <div className="related-section">
          <h2>Related Products</h2>
          <div className="grid grid-4">
            {related.map((p) => (
              <div
                key={p.id}
                className="product-card"
                onClick={() => navigate(`/products/${p.id}`)}
              >
                {p.primary_image_url ? (
                  <img
                    src={p.primary_image_url}
                    alt={p.name}
                    className="product-image"
                    onError={(e) => { (e.target as HTMLImageElement).src = `${BASE}/placeholder.svg`; }}
                  />
                ) : (
                  <div className="product-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                    No Image
                  </div>
                )}
                <div className="product-info">
                  <h3 className="product-name">{p.name}</h3>
                  <div className="product-price">
                    {p.sale_price ? (
                      <>
                        <span className="price-current price-sale">${p.sale_price.toFixed(2)}</span>
                        <span className="price-original">${p.price.toFixed(2)}</span>
                      </>
                    ) : (
                      <span className="price-current">${p.price.toFixed(2)}</span>
                    )}
                  </div>
                  <div className="product-meta">
                    <div className="rating">
                      <StarRating rating={p.average_rating} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}