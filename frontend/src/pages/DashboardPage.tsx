import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [promptValue, setPromptValue] = useState('');
  const [agentValue, setAgentValue] = useState('Agent');
  const [modelValue, setModelValue] = useState('Auto');
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const quickActions = [
    {
      title: 'Identify the next best move for your client and account',
      highlight: ['next best', 'move']
    },
    {
      title: 'Surface white-space and growth opportunities',
      highlight: ['white-space and', 'growth opportunities']
    },
    {
      title: 'Identify next-wave reinvention opportunities in client processes',
      highlight: ['next-wave', 'reinvention opportunities']
    }
  ];

  const handleSubmit = async () => {
    if (!promptValue.trim()) return;
    setIsCreatingChat(true);
    try {
      const chat = await create_chat({ title: 'New Chat', initial_message: promptValue });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="dashboard-ellipse ellipse-1" />
        <div className="dashboard-ellipse ellipse-2" />
        <div className="dashboard-ellipse ellipse-3" />
        <div className="dashboard-ellipse ellipse-4" />
        <div className="dashboard-ellipse ellipse-5" />
        <div className="dashboard-gradient-1" />
        <div className="dashboard-gradient-2" />
        <div className="dashboard-gradient-3" />
        <div className="dashboard-orb">
          <div className="dashboard-orb-inner" />
          <div className="dashboard-orb-ring" />
          <div className="dashboard-orb-bubbles">
            <div className="bubble bubble-1" />
            <div className="bubble bubble-2" />
            <div className="bubble bubble-3" />
            <div className="bubble bubble-4" />
          </div>
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-text">
            <h1 className="dashboard-title">
              <span className="dashboard-title-gradient">Reinvent </span>
            </h1>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
          </div>
          <button className="dashboard-prompt-library">
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" style={{ width: 14, height: 14 }} />
          </button>
        </div>
        <div className="dashboard-quick-actions">
          {quickActions.map((action, index) => (
            <button key={index} className="dashboard-action-card" onClick={() => setPromptValue(action.title)}>
              <div className="dashboard-action-card-border" />
              <div className="dashboard-action-card-content">
                <div className="dashboard-action-icon">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: 26, height: 26 }} />
                </div>
                <p className="dashboard-action-text">
                  {action.title.split(' ').map((word, i) => {
                    const isHighlight = action.highlight.some(h => h.split(' ').includes(word.replace(/[^\w]/g, '')));
                    return (
                      <span key={i} className={isHighlight ? 'highlight' : ''}>
                        {word}{' '}
                      </span>
                    );
                  })}
                </p>
              </div>
            </button>
          ))}
        </div>
        <div className="dashboard-carousel-dots">
          {[0, 1, 2].map(i => (
            <button
              key={i}
              className={`dashboard-dot ${activeSlide === i ? 'active' : ''}`}
              onClick={() => setActiveSlide(i)}
            />
          ))}
        </div>
        <div className="dashboard-prompt-container">
          <div className="dashboard-prompt-input-wrapper">
            <input
              type="text"
              className="dashboard-prompt-input"
              placeholder="Ask anything"
              value={promptValue}
              onChange={e => setPromptValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isCreatingChat}
            />
            <div className="dashboard-prompt-controls">
              <div className="dashboard-prompt-selectors">
                <div className="dashboard-prompt-selector">
                  <span>{agentValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
                <div className="dashboard-prompt-selector">
                  <span>{modelValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="dashboard-prompt-actions">
                <button className="dashboard-prompt-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-prompt-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-prompt-submit-btn" onClick={handleSubmit} disabled={isCreatingChat || !promptValue.trim()}>
                  <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Submit" style={{ width: 14, height: 14, transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}