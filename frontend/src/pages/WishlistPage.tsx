import { useState, useEffect } from 'react';
import { get_wishlist, remove_from_wishlist, create_enrollment } from '../api-client';
import type { WishlistItemResponse, EnrollmentRequest } from '../types';

export default function WishlistPage() {
  const [wishlistItems, setWishlistItems] = useState<WishlistItemResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState<string | null>(null);

  const demoUserId = 'demo-user-id';

  useEffect(() => {
    loadWishlist();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const response = await get_wishlist({ user_id: demoUserId });
      setWishlistItems(response.items);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const handleRemove = async (item: WishlistItemResponse) => {
    if (!window.confirm('Are you sure you want to remove this course from your wishlist?')) return;
    
    try {
      await remove_from_wishlist(item.id);
      setWishlistItems(wishlistItems.filter(i => i.id !== item.id));
      setToast('Course removed from wishlist');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEnroll = async (item: WishlistItemResponse) => {
    setEnrolling(item.id);
    try {
      const enrollment: EnrollmentRequest = {
        user_id: item.user_id,
        course_id: item.course_id
      };
      await create_enrollment(enrollment);
      setWishlistItems(wishlistItems.filter(i => i.id !== item.id));
      setToast('Successfully enrolled in course!');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setEnrolling(null);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Wishlist</h1>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state-title">No courses in wishlist</h3>
          <p>Add courses to your wishlist to save them for later.</p>
        </div>
      ) : (
        <div className="cards">
          {wishlistItems.map(item => (
            <div key={item.id} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{item.course.title}</h3>
                  <div className="card-meta">
                    <span className={`pill pill-${item.course.category}`}>{item.course.category}</span>
                    <span className={`pill pill-${item.course.level}`}>{item.course.level}</span>
                  </div>
                </div>
              </div>
              <p className="card-meta">{item.course.description}</p>
              <div className="card-meta">
                <div>Price: ${item.course.price}</div>
                <div>Duration: {item.course.duration_hours} hours</div>
                <div>Added: {new Date(item.added_at).toLocaleDateString()}</div>
              </div>
              <div className="card-actions">
                <button 
                  className="btn btn-primary" 
                  onClick={() => handleEnroll(item)}
                  disabled={enrolling === item.id}
                >
                  {enrolling === item.id ? 'Enrolling...' : 'Enroll Now'}
                </button>
                <button 
                  className="btn btn-danger" 
                  onClick={() => handleRemove(item)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}