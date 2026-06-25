import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function Homeid2237190Page() {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = React.useState('I am looking for help with reinvention journey to create a strategic roadmap with a journey plan');
  const [showAddMenu, setShowAddMenu] = React.useState(false);

  const handleCardClick = () => {
    navigate('/marketplace');
  };

  const handleAddClick = () => {
    setShowAddMenu(!showAddMenu);
  };

  const handleCreateAgent = () => {
    setShowAddMenu(false);
    navigate('/create-agent');
  };

  return (
    <div className="home-page">
      <div className="bg-effects">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
        <div className="bg-vector bg-vector-1"></div>
        <div className="bg-vector bg-vector-2"></div>
        <div className="bg-vector bg-vector-3"></div>
        <div className="bg-vector bg-vector-4"></div>
        <div className="bubble-group">
          <div className="bubble bubble-1"></div>
          <div className="bubble bubble-2"></div>
          <div className="bubble bubble-3"></div>
          <div className="bubble bubble-4"></div>
        </div>
      </div>
      <div className="home-content">
        <div className="hero-section">
          <div className="hero-wrapper">
            <div className="title-row">
              <h1 className="hero-title">Reinvent </h1>
              <span className="hero-subtitle">What's Next.</span>
              <a className="library-link" onClick={() => navigate('/marketplace')}>
                <span className="library-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" className="library-arrow" />
              </a>
            </div>
          </div>
          <div className="value-cards">
            <div className="value-card" onClick={handleCardClick}>
              <div className="value-card-border"></div>
              <div className="value-card-content">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="value-card-icon" />
                <p className="value-card-text">Identify the <strong>next best move</strong> for your client and account</p>
              </div>
            </div>
            <div className="value-card" onClick={handleCardClick}>
              <div className="value-card-border"></div>
              <div className="value-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="value-card-icon" />
                <p className="value-card-text">Surface <strong>white-space and growth opportunities</strong></p>
              </div>
            </div>
            <div className="value-card" onClick={handleCardClick}>
              <div className="value-card-border"></div>
              <div className="value-card-content">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="value-card-icon" />
                <p className="value-card-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes</p>
              </div>
            </div>
          </div>
          <div className="pagination-dots">
            <div className="pagination-dot active"></div>
            <div className="pagination-dot"></div>
            <div className="pagination-dot"></div>
          </div>
          <div className="chat-box-container">
            <div className="chat-box chat-box-filled">
              <div className="chat-top">
                <p className="chat-input-text">{searchValue}</p>
              </div>
              <div className="chat-bottom">
                <div className="chat-left">
                  <div className="chat-select">
                    <span className="chat-select-text">Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-select-icon" />
                  </div>
                  <div className="chat-select">
                    <span className="chat-select-text">Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-select-icon" />
                  </div>
                </div>
                <div className="chat-right">
                  <button className="chat-action-btn chat-add-btn" onClick={handleAddClick}>
                    <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn chat-send-btn">
                    <div className="chat-send-arrow"></div>
                  </button>
                </div>
              </div>
            </div>
            {showAddMenu && (
              <div className="add-menu">
                <div className="add-menu-content">
                  <div className="add-menu-top">
                    <button className="add-menu-item" onClick={() => setShowAddMenu(false)}>
                      <img src={`${BASE}/icons/paperclip.svg`} alt="paperclip" style={{ width: 20, height: 20 }} />
                      <span className="add-menu-item-text">Add files or photos</span>
                    </button>
                    <button className="add-menu-item" onClick={() => setShowAddMenu(false)}>
                      <img src={`${BASE}/icons/vector.svg`} alt="folder" style={{ width: 20, height: 20 }} />
                      <span className="add-menu-item-text">Add to project</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="add-menu-chevron" style={{ transform: 'rotate(-90deg)' }} />
                    </button>
                  </div>
                  <div className="add-menu-divider"></div>
                  <div className="add-menu-bottom">
                    <button className="add-menu-item add-menu-item-highlight" onClick={handleCreateAgent}>
                      <div className="add-menu-agent-icon">
                        <div className="agent-icon-eyes">
                          <div className="agent-icon-eye"></div>
                          <div className="agent-icon-eye"></div>
                        </div>
                        <div className="agent-icon-body"></div>
                      </div>
                      <span className="add-menu-item-text-dark">Create an Agent</span>
                    </button>
                    <button className="add-menu-item add-menu-item-disabled" onClick={() => setShowAddMenu(false)}>
                      <img src={`${BASE}/icons/route.svg`} alt="route" style={{ width: 20, height: 20 }} />
                      <span className="add-menu-item-text-muted">Add Connectors</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
    </div>
  );
}