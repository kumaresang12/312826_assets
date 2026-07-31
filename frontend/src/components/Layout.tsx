import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { get_cart, get_search_suggestions } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const isActive = (path: string) => location.pathname === path;

  useEffect(() => {
    const loadCart = async () => {
      try {
        const cart = await get_cart();
        setCartCount(cart.item_count);
      } catch { setCartCount(0); }
    };
    loadCart();
  }, [location]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    if (value.length >= 2) {
      const timer = setTimeout(async () => {
        try {
          const results = await get_search_suggestions(value);
          setSuggestions(results);
          setShowSuggestions(true);
        } catch { setSuggestions([]); }
      }, 300);
      setDebounce(timer);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    navigate(`/products?search=${encodeURIComponent(search)}`);
  };

  const handleSuggestionClick = (s: string) => {
    setSearch(s);
    setShowSuggestions(false);
    navigate(`/products?search=${encodeURIComponent(s)}`);
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/" className="sidebar-logo">AJU Shop</Link>
        <nav className="sidebar-nav">
          <Link to="/products" className={`sidebar-link ${isActive('/products') || isActive('/') ? 'active' : ''}`}>
            🛍️ Products
          </Link>
          <Link to="/categories" className={`sidebar-link ${isActive('/categories') ? 'active' : ''}`}>
            📂 Categories
          </Link>
          <Link to="/cart" className={`sidebar-link ${isActive('/cart') ? 'active' : ''}`}>
            🛒 Cart {cartCount > 0 && <span className="pill pill-info">{cartCount}</span>}
          </Link>
        </nav>
        <div className="sidebar-section">
          <div className="sidebar-section-title">Account</div>
          <nav className="sidebar-nav">
            <Link to="/profile" className={`sidebar-link ${isActive('/profile') ? 'active' : ''}`}>
              👤 Profile
            </Link>
            <Link to="/orders" className={`sidebar-link ${isActive('/orders') ? 'active' : ''}`}>
              📦 Orders
            </Link>
            <Link to="/addresses" className={`sidebar-link ${isActive('/addresses') ? 'active' : ''}`}>
              📍 Addresses
            </Link>
          </nav>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-section-title">Auth</div>
          <nav className="sidebar-nav">
            <Link to="/login" className={`sidebar-link ${isActive('/login') ? 'active' : ''}`}>
              🔑 Login
            </Link>
            <Link to="/register" className={`sidebar-link ${isActive('/register') ? 'active' : ''}`}>
              ✍️ Register
            </Link>
          </nav>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">AJU Shopping</div>
          <div className="topbar-actions">
            <form onSubmit={handleSearchSubmit} className="search-container">
              <input
                type="text"
                className="form-input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                style={{ width: '300px' }}
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="search-suggestions">
                  {suggestions.map((s, i) => (
                    <div key={i} className="search-suggestion-item" onMouseDown={() => handleSuggestionClick(s)}>
                      {s}
                    </div>
                  ))}
                </div>
              )}
            </form>
            <Link to="/cart" className="btn btn-secondary topbar-cart">
              🛒 Cart
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}