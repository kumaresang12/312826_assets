import { Link } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import { BASE } from '../api-client';

export default function LandingPage() {
  return (
    <div className="landing-page">
      {/* Background elements */}
      <div className="landing-bg">
        <div className="landing-bg-ellipse landing-bg-ellipse-1" />
        <div className="landing-bg-ellipse landing-bg-ellipse-2" />
        <div className="landing-bg-ellipse landing-bg-ellipse-3" />
      </div>

      <Header />
      <Sidebar />

      <div className="landing-content" style={{ marginLeft: 240 }}>
        <div className="landing-hero">
          <h1 className="landing-title">Reinvent</h1>
          <p className="landing-subtitle">What's Next.</p>
        </div>

        <div className="landing-cards">
          <div className="landing-card">
            <img
              src={`${BASE}/icons/stars-01.svg`}
              alt=""
              className="landing-card-icon"
              width={31}
              height={31}
            />
            <p className="landing-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </p>
          </div>

          <div className="landing-card">
            <img
              src={`${BASE}/icons/stars-01.svg`}
              alt=""
              className="landing-card-icon"
              width={31}
              height={31}
            />
            <p className="landing-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>

          <div className="landing-card">
            <img
              src={`${BASE}/icons/stars-01.svg`}
              alt=""
              className="landing-card-icon"
              width={31}
              height={31}
            />
            <p className="landing-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>

        <div className="landing-search">
          <input
            type="text"
            className="landing-search-input"
            placeholder="Ask anything"
          />
          <div className="landing-search-actions">
            <button className="landing-search-btn">
              <img src={`${BASE}/icons/plus.svg`} alt="" width={18} height={18} />
            </button>
            <button className="landing-search-btn">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="" width={18} height={18} />
            </button>
            <button className="landing-search-btn">
              Agent
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" width={18} height={18} />
            </button>
            <button className="landing-search-btn">
              Auto
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" width={18} height={18} />
            </button>
          </div>
          <Link to="/worklist" className="landing-prompt-link">
            Prompt Library
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" width={14} height={2} />
          </Link>
        </div>
      </div>

      <footer style={{ position: 'fixed', bottom: 24, right: 28 }}>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}
