import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');
  const [chatInput, setChatInput] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const aiStarterCards = [
    {
      id: 1,
      title: 'Identify the next best move for your client and account',
      titleParts: ['Identify the ', 'next best', ' move for your client and account']
    },
    {
      id: 2,
      title: 'Surface white-space and growth opportunities',
      titleParts: ['Surface ', 'white-space and growth opportunities', ' ']
    },
    {
      id: 3,
      title: 'Identify next-wave reinvention opportunities in client processes',
      titleParts: ['Identify ', 'next-wave reinvention opportunities', ' in client processes']
    }
  ];

  const handlePromptLibrary = () => {
    navigate('/marketplace');
  };

  const handleCardClick = (cardId: number) => {
    console.log('Card clicked:', cardId);
  };

  const handleSendMessage = () => {
    if (chatInput.trim()) {
      console.log('Sending message:', chatInput);
      setChatInput('');
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="dashboard-ellipse dashboard-ellipse-1" />
        <div className="dashboard-ellipse dashboard-ellipse-2" />
        <div className="dashboard-ellipse dashboard-ellipse-3" />
        <div className="dashboard-ellipse dashboard-ellipse-4" />
        <div className="dashboard-ellipse dashboard-ellipse-5" />
        <div className="dashboard-vector dashboard-vector-1" />
        <div className="dashboard-vector dashboard-vector-2" />
        <div className="dashboard-vector dashboard-vector-3" />
        <div className="dashboard-bubble-group">
          <div className="dashboard-bubble dashboard-bubble-1" />
          <div className="dashboard-bubble dashboard-bubble-2" />
          <div className="dashboard-bubble dashboard-bubble-3" />
          <div className="dashboard-bubble dashboard-bubble-4" />
          <div className="dashboard-bubble dashboard-bubble-5" />
          <div className="dashboard-bubble dashboard-bubble-6" />
          <div className="dashboard-bubble dashboard-bubble-7" />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-title-row">
            <h1 className="dashboard-title">Reinvent </h1>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-library" onClick={handlePromptLibrary}>
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: '14px', height: '14px' }} />
          </div>
        </div>
        <div className="dashboard-cards-section">
          <div className="dashboard-cards-container">
            {aiStarterCards.map((card, index) => (
              <div key={card.id} className="dashboard-ai-card" onClick={() => handleCardClick(card.id)}>
                <div className="dashboard-ai-card-inner">
                  <div className="dashboard-ai-card-icon">
                    <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: '31px', height: '31px' }} />
                  </div>
                  <p className="dashboard-ai-card-text">
                    <span className="dashboard-ai-card-text-regular">{card.titleParts[0]}</span>
                    <span className="dashboard-ai-card-text-bold">{card.titleParts[1]}</span>
                    <span className="dashboard-ai-card-text-regular">{card.titleParts[2]}</span>
                  </p>
                </div>
                <div className="dashboard-ai-card-border" />
              </div>
            ))}
          </div>
          <div className="dashboard-carousel-dots">
            {[0, 1, 2].map((dot) => (
              <div
                key={dot}
                className={`dashboard-carousel-dot ${activeSlide === dot ? 'active' : ''}`}
                onClick={() => setActiveSlide(dot)}
              />
            ))}
          </div>
        </div>
        <div className="dashboard-chat-input-wrapper">
          <div className="dashboard-chat-input-container">
            <input
              type="text"
              className="dashboard-chat-input"
              placeholder="Ask anything"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <div className="dashboard-chat-controls">
              <div className="dashboard-chat-dropdowns">
                <div className="dashboard-chat-dropdown">
                  <span className="dashboard-chat-dropdown-text">{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: '18px', height: '18px' }} />
                </div>
                <div className="dashboard-chat-dropdown">
                  <span className="dashboard-chat-dropdown-text">{autoMode}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: '18px', height: '18px' }} />
                </div>
              </div>
              <div className="dashboard-chat-actions">
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="dashboard-chat-action-btn dashboard-chat-send-btn" onClick={handleSendMessage}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: '13px', height: '13px', transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}