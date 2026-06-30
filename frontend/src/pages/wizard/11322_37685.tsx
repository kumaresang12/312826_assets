import { useState } from 'react';
import { useAgentCreation } from '../../contexts/AgentCreationContext';
import { create_agent, update_agent, BASE } from '../../api-client';
interface Step1Props {
  onToast: (msg: string) => void;
}
const ICON_OPTIONS = [
  { id: 'robot', icon: 'frame-184.svg' },
  { id: 'chat', icon: 'image-19.svg' },
  { id: 'heart', icon: 'frame-184-1.svg' },
  { id: 'bolt', icon: 'frame-2147207562.svg' },
  { id: 'chart', icon: 'image-20.svg' },
  { id: 'star', icon: 'rain-cloud.svg' },
];
export default function Step1Identity({ onToast }: Step1Props) {
  const { formData, updateFormData, nextStep } = useAgentCreation();
  const [loading, setLoading] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const handleNext = async () => {
    if (!formData.agentName.trim()) {
      onToast('Agent name is required');
      return;
    }
    setLoading(true);
    try {
      if (formData.agentId) {
        await update_agent(formData.agentId, {
          name: formData.agentName,
          description: formData.agentDescription || null,
          icon: formData.agentIcon,
          current_step: 2,
        });
      } else {
        const agent = await create_agent({
          name: formData.agentName,
          description: formData.agentDescription || null,
          icon: formData.agentIcon,
        });
        updateFormData({ agentId: agent.id });
      }
      nextStep();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Create Your Agent Identity</h1>
        <p className="wizard-subtitle">
          Start with the basics - what to call this agent and how to identify it across your workspace
        </p>
      </div>
      <div className="wizard-form">
        <div className="form-group">
          <label className="form-label">Agent Name *</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g., Research Assistant, Data Analyst..."
            value={formData.agentName}
            onChange={(e) => updateFormData({ agentName: e.target.value })}
          />
        </div>
        <div className="form-group" style={{ position: 'relative' }}>
          <label className="form-label">
            Agent Description
            <img
              src={`${BASE}/icons/info-circle.svg`}
              alt="Info"
              className="info-icon"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            />
          </label>
          {showTooltip && (
            <div className="tooltip" style={{ top: 20, left: 130 }}>
              This helps users understand your agent's purpose
            </div>
          )}
          <textarea
            className="form-textarea"
            placeholder="Describe what your agent does..."
            value={formData.agentDescription}
            onChange={(e) => updateFormData({ agentDescription: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Select Agent Icon</label>
          <div className="icon-selector">
            {ICON_OPTIONS.map((opt) => (
              <div
                key={opt.id}
                className={`icon-option ${formData.agentIcon === opt.id ? 'selected' : ''}`}
                onClick={() => updateFormData({ agentIcon: opt.id })}
              >
                <img src={`${BASE}/icons/${opt.icon}`} alt={opt.id} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="wizard-footer">
        <button className="btn btn-secondary" disabled>
          Previous
        </button>
        <button className="btn btn-primary" onClick={handleNext} disabled={loading}>
          {loading ? <span className="loading-spinner" /> : 'Next'}
        </button>
      </div>
    </>
  );
}