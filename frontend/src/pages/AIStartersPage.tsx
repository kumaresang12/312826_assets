import { useState } from 'react';
import { BASE } from '../api-client';
export default function AIStartersPage() {
  const [agentType, setAgentType] = useState('Agent');
  const [autoType, setAutoType] = useState('Auto');
  const cards = [
    { id: 1, text: ['Identify the ', { bold: true, text: 'next best' }, '\nmove', ' for your client\nand account'] },
    { id: 2, text: ['Surface\n', { bold: true, text: 'white-space and\ngrowth opportunities' }, ' '] },
    { id: 3, text: ['Identify ', { bold: true, text: 'next-wave\nreinvention opportunities' }, '\nin client processes '] },
  ];
  const renderCardText = (textParts: (string | { bold?: boolean; text: string })[]) => {
    return textParts.map((part, idx) => {
      if (typeof part === 'string') {
        return <span key={idx} className="ai-starters-card-text-normal">{part}</span>;
      }
      if (part.bold) {
        return <span key={idx} className="ai-starters-card-text-bold">{part.text}</span>;
      }
      return <span key={idx} className="ai-starters-card-text-light">{part.text}</span>;
    });
  };
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-1" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-2" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-3" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-4" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-5" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-6" />
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-hero">
          <div className="ai-starters-hero-row">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">WHAT'S NEXT.</span>
            <div style={{ flex: 1 }} />
            <button className="ai-starters-prompt-link">
              <span className="ai-starters-prompt-link-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
            </button>
          </div>
        </div>
        <div className="ai-starters-cards">
          {cards.map(card => (
            <div key={card.id} className="ai-starters-card">
              <div className="ai-starters-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">{renderCardText(card.text)}</p>
            </div>
          ))}
        </div>
        <div className="ai-starters-dots">
          <div className="ai-starters-dot active" />
          <div className="ai-starters-dot" />
          <div className="ai-starters-dot" />
        </div>
        <div className="ai-starters-input-box">
          <span className="ai-starters-input-placeholder">Ask anything</span>
          <div className="ai-starters-input-row">
            <div className="ai-starters-input-selects">
              <button className="ai-starters-select">
                <span className="ai-starters-select-text">{agentType}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-select-icon" />
              </button>
              <button className="ai-starters-select">
                <span className="ai-starters-select-text">{autoType}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-select-icon" />
              </button>
            </div>
            <div className="ai-starters-input-actions">
              <button className="ai-starters-input-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="ai-starters-input-btn" style={{ marginLeft: 8 }}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
              </button>
              <button className="ai-starters-input-btn-arrow" style={{ marginLeft: 8 }}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}