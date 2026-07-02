import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

export default function Homeid2237190Page() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('I am looking for help with reinvention journey to create a strategic roadmap with a journey plan');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(true);

  const handleSubmit = async () => {
    if (!inputValue.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: inputValue });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleLibraryClick = () => {
    navigate('/library');
  };

  const handleAddFiles = () => {
    setIsAddMenuOpen(false);
  };

  const handleAddToProject = () => {
    navigate('/projects');
    setIsAddMenuOpen(false);
  };

  const handleCreateAgent = () => {
    navigate('/agents/create');
    setIsAddMenuOpen(false);
  };

  const handleAddConnectors = () => {
    setIsAddMenuOpen(false);
  };

  const toggleAddMenu = () => {
    setIsAddMenuOpen(!isAddMenuOpen);
  };

  return (
    <div className="home-page">
      <div className="home-background">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-vector-1"></div>
        <div className="bg-bubble-group">
          <div className="bubble-outer"></div>
          <div className="bubble-inner-1"></div>
          <div className="bubble-inner-2"></div>
          <div className="bubble-inner-3"></div>
          <div className="bubble-ring"></div>
        </div>
        <div className="decorative-circles">
          <div className="deco-circle deco-circle-1"></div>
          <div className="deco-circle deco-circle-2"></div>
          <div className="deco-circle deco-circle-3"></div>
          <div className="deco-circle deco-circle-4"></div>
          <div className="deco-circle deco-ring-1"></div>
          <div className="deco-circle deco-ring-2"></div>
          <div className="deco-circle deco-dot"></div>
        </div>
      </div>
      <div className="home-content">
        <div className="hero-section">
          <div className="hero-header">
            <h1 className="hero-title">Reinvent</h1>
            <span className="hero-subtitle">What's Next.</span>
            <button className="library-link" onClick={handleLibraryClick}>
              <span className="library-link-text">Library</span>
              <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-link-arrow" />
            </button>
          </div>
          <div className="feature-cards">
            <div className="feature-card">
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-icon" />
              <p className="feature-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="feature-icon feature-icon-stars" />
              <p className="feature-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-icon" />
              <p className="feature-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>
          <div className="pagination-dots">
            <span className="dot active"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
          <div className="chat-input-wrapper">
            <div className="chat-input-container chat-input-with-prompt">
              <div className="chat-input-top">
                <textarea
                  placeholder="Ask anything..."
                  className="chat-textarea"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <div className="chat-input-bottom">
                <div className="chat-input-left">
                  <button className="chat-dropdown">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button className="chat-dropdown">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: '12px', height: '12px' }} />
                  </button>
                </div>
                <div className="chat-input-right">
                  <button className="chat-action-btn chat-action-btn-add" onClick={toggleAddMenu}>
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: '16px', height: '16px' }} />
                  </button>
                  <button className="chat-action-btn" onClick={() => {}}>
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" style={{ width: '16px', height: '16px' }} />
                  </button>
                  <button className="chat-action-btn chat-action-btn-send" onClick={handleSubmit} disabled={isSubmitting}>
                    <div className="send-arrow"></div>
                  </button>
                </div>
              </div>
            </div>
            {isAddMenuOpen && (
              <div className="add-menu">
                <div className="add-menu-section">
                  <button className="add-menu-item" onClick={handleAddFiles}>
                    <img src={`${BASE}/icons/paperclip.svg`} alt="Paperclip" style={{ width: '20px', height: '20px' }} />
                    <span>Add files or photos</span>
                  </button>
                  <button className="add-menu-item" onClick={handleAddToProject}>
                    <img src={`${BASE}/icons/vector.svg`} alt="Folder" style={{ width: '17px', height: '14px' }} />
                    <span>Add to project</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="add-menu-chevron" style={{ width: '20px', height: '20px', transform: 'rotate(-90deg)' }} />
                  </button>
                </div>
                <div className="add-menu-divider"></div>
                <div className="add-menu-section">
                  <button className="add-menu-item add-menu-item-active" onClick={handleCreateAgent}>
                    <div className="agent-icon">
                      <div className="agent-icon-head"></div>
                      <div className="agent-icon-body"></div>
                      <div className="agent-icon-eye agent-icon-eye-left"></div>
                      <div className="agent-icon-eye agent-icon-eye-right"></div>
                    </div>
                    <span className="add-menu-item-text-dark">Create an Agent</span>
                  </button>
                  <button className="add-menu-item add-menu-item-disabled" onClick={handleAddConnectors}>
                    <img src={`${BASE}/icons/route.svg`} alt="Route" style={{ width: '20px', height: '20px' }} />
                    <span className="add-menu-item-text-muted">Add Connectors</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="footer">© 2026 Accenture. All rights reserved.</div>
    </div>
  );
}