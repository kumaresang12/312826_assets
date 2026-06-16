import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

export default function Desktop95Page() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [agent, setAgent] = useState('Agent');
  const [mode, setMode] = useState('Auto');
  const [sending, setSending] = useState(false);

  const handleSendMessage = async () => {
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: chatInput.slice(0, 50) || 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="dashboard-page">
      <div className="bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="hero-visual">
        <div className="hero-gradient-ring" />
        <div className="hero-inner-fill" />
        <div className="hero-outer-fill" />
        <div className="hero-glow" />
        <div className="hero-thin-ring" />
        <div className="hero-sparkle" />
        <div className="hero-bubbles">
          <div className="bubble bubble-1" />
          <div className="bubble bubble-2" />
          <div className="bubble bubble-3" />
          <div className="bubble bubble-4" />
          <div className="bubble bubble-ring-1" />
          <div className="bubble bubble-ring-2" />
          <div className="bubble bubble-dot" />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="hero-text">
          <span className="reinvent-title">Reinvent </span>
          <span className="whats-next">What's Next.</span>
          <div className="prompt-library" onClick={() => navigate('/prompts')}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" />
          </div>
        </div>
        <div className="feature-cards">
          <div className="feature-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-icon" />
            <p className="feature-text">
              Identify the <strong>next best move</strong> for your client and account
            </p>
          </div>
          <div className="feature-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-icon" />
            <p className="feature-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>
          <div className="feature-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-icon" />
            <p className="feature-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>
        <div className="carousel-dots">
          <div className="carousel-dot active" />
          <div className="carousel-dot" />
          <div className="carousel-dot" />
        </div>
        <div className="chat-input-container">
          <input
            type="text"
            className="chat-placeholder"
            placeholder="Ask anything"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontFamily: 'var(--font-inter)',
              fontSize: 'var(--body-size)',
              color: 'var(--color-accent)'
            }}
          />
          <div className="chat-controls">
            <div className="chat-dropdowns">
              <div className="chat-dropdown" onClick={() => setAgent(agent === 'Agent' ? 'Custom' : 'Agent')}>
                <span>{agent}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" />
              </div>
              <div className="chat-dropdown" onClick={() => setMode(mode === 'Auto' ? 'Manual' : 'Auto')}>
                <span>{mode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" />
              </div>
            </div>
            <div className="chat-actions">
              <button className="chat-action-btn" title="Add attachment">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="chat-action-btn" title="Voice input">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
              </button>
              <button className="chat-action-btn" onClick={handleSendMessage} disabled={sending} title="Send message">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" className="chat-send-arrow" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}