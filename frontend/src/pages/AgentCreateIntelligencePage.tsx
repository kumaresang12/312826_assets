import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_ai_models, update_agent, BASE } from '../api-client';
import type { AIModelResponse } from '../types';
import './AgentCreateIntelligencePage.css';

interface PromptExample {
  text: string;
  visible: boolean;
}

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [models, setModels] = useState<AIModelResponse[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(state.intelligence?.model_id || null);
  const [promptExamples, setPromptExamples] = useState<PromptExample[]>(
    state.intelligence?.prompt_examples?.map(t => ({ text: t, visible: true })) || 
    [{ text: '', visible: true }, { text: '', visible: true }, { text: '', visible: true }]
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await get_ai_models();
        setModels(res.items);
        if (!selectedModelId && res.items.length > 0) {
          const recommended = res.items.find(m => m.is_recommended);
          setSelectedModelId(recommended?.id || res.items[0].id);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchModels();
  }, [selectedModelId]);

  const handleModelSelect = (id: string) => {
    setSelectedModelId(id);
    setShowModelDropdown(false);
  };

  const handleAddExample = () => {
    setPromptExamples([...promptExamples, { text: '', visible: true }]);
  };

  const handleRemoveExample = (index: number) => {
    setPromptExamples(promptExamples.filter((_, i) => i !== index));
  };

  const handleExampleChange = (index: number, value: string) => {
    const updated = [...promptExamples];
    updated[index].text = value;
    setPromptExamples(updated);
  };

  const handleToggleVisibility = (index: number) => {
    const updated = [...promptExamples];
    updated[index].visible = !updated[index].visible;
    setPromptExamples(updated);
  };

  const handleNext = async () => {
    if (!selectedModelId) return;
    setIsSubmitting(true);
    try {
      const intelligenceData = {
        model_id: selectedModelId,
        prompt_examples: promptExamples.filter(p => p.text.trim()).map(p => p.text)
      };
      if (state.agentId) {
        await update_agent(state.agentId, {
          model_id: selectedModelId,
          prompt_examples: intelligenceData.prompt_examples
        });
      }
      setState(prev => ({ ...prev, intelligence: intelligenceData }));
      navigate('/agents/create/knowledge');
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedModel = models.find(m => m.id === selectedModelId);
  const completionPercent = 20;

  return (
    <Layout>
      <div className="intelligence-page">
        <div className="intelligence-bg">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
        </div>
        <div className="intelligence-container">
          <div className="intelligence-sidebar">
            <div className="sidebar-title">Create Agent</div>
            <div className="sidebar-progress">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${completionPercent}%` }} />
              </div>
              <span className="progress-text">{completionPercent}% completed</span>
            </div>
            <div className="sidebar-steps">
              <div className="step-item completed">
                <div className="step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                </div>
                <span className="step-label">Identity</span>
              </div>
              <div className="step-item completed">
                <div className="step-check">
                  <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />
                </div>
                <span className="step-label">Instructions</span>
              </div>
              <div className="step-item current">
                <div className="step-ring" />
                <span className="step-label active">Intelligence</span>
              </div>
              <div className="step-item">
                <div className="step-circle" />
                <span className="step-label">Knowledge</span>
              </div>
              <div className="step-item">
                <div className="step-circle" />
                <span className="step-label">Test & Preview</span>
              </div>
              <div className="step-item">
                <div className="step-circle" />
                <span className="step-label">Publish</span>
              </div>
            </div>
          </div>
          <div className="intelligence-main">
            <div className="intelligence-header">
              <h1 className="intelligence-title">Choose your model</h1>
              <p className="intelligence-subtitle">Select the AI model that powers this agent, and provide example prompts to guide users.</p>
            </div>
            <form className="wizard-form" onSubmit={e => { e.preventDefault(); handleNext(); }}>
              <div className="model-selector">
                <label className="field-label">Model Selection</label>
                <div className="model-dropdown-wrap" onClick={() => setShowModelDropdown(!showModelDropdown)}>
                  <span className={`model-dropdown-text ${!selectedModel ? 'placeholder' : ''}`}>
                    {isLoading ? 'Loading models...' : selectedModel?.name || 'Select the model the agent will use'}
                  </span>
                  <img src={`${BASE}/icons/outline.svg`} alt="Expand" className="dropdown-arrow" />
                  {showModelDropdown && !isLoading && (
                    <div className="model-dropdown-menu">
                      {models.map(model => (
                        <div
                          key={model.id}
                          className={`model-option ${model.id === selectedModelId ? 'selected' : ''}`}
                          onClick={e => { e.stopPropagation(); handleModelSelect(model.id); }}
                        >
                          <span>{model.name}</span>
                          {model.is_recommended && <span className="recommended-badge">Recommended</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="prompt-examples">
                <div className="prompt-examples-header">
                  <div className="prompt-label-wrap">
                    <label className="field-label">Prompt Examples</label>
                    <button
                      type="button"
                      className="info-btn"
                      onMouseEnter={() => setShowTooltip(true)}
                      onMouseLeave={() => setShowTooltip(false)}
                    >
                      <img src={`${BASE}/icons/info-circle.svg`} alt="Info" style={{ width: 15, height: 15 }} />
                    </button>
                    {showTooltip && (
                      <div className="ai-snackbar">
                        <p>Test your agent with example prompts. Improve it by adding conversation starters for common tasks.</p>
                      </div>
                    )}
                  </div>
                  <button type="button" className="add-example-btn" onClick={handleAddExample}>
                    <div className="add-icon-wrap">
                      <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 12, height: 12 }} />
                    </div>
                    <span>Add Example</span>
                  </button>
                </div>
                <div className="examples-list">
                  {promptExamples.map((example, idx) => (
                    <div key={idx} className="example-row">
                      <input
                        type="text"
                        className="example-input"
                        placeholder={`Example ${idx + 1}: "What are the latest tech trends?"`}
                        value={example.text}
                        onChange={e => handleExampleChange(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        className="visibility-btn"
                        onClick={() => handleToggleVisibility(idx)}
                      >
                        <div className={`toggle-track ${example.visible ? 'active' : ''}`}>
                          <div className="toggle-thumb" />
                        </div>
                      </button>
                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => handleRemoveExample(idx)}
                      >
                        <img src={`${BASE}/icons/trash-01.svg`} alt="Delete" style={{ width: 20, height: 20 }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="wizard-nav">
                <button
                  type="button"
                  className="btn-previous"
                  onClick={() => navigate('/agents/create/instructions')}
                >
                  Previous
                </button>
                <button
                  type="submit"
                  className="btn-next"
                  disabled={isSubmitting || !selectedModelId}
                >
                  {isSubmitting ? 'Saving...' : 'Next'}
                </button>
              </div>
            </form>
          </div>
          <div className="intelligence-chat-panel">
            <div className="chat-info">
              <p className="chat-info-text">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-info-actions">
                <div className="action-item">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: 16, height: 16 }} />
                  <span>2s</span>
                </div>
                <button className="action-btn">
                  <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16 }} />
                </button>
                <button className="action-btn">
                  <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16 }} />
                </button>
                <button className="action-btn">
                  <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16 }} />
                </button>
                <button className="action-btn">
                  <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
            <div className="chat-input-box">
              <input type="text" placeholder="Type here" className="chat-text-input" />
              <div className="chat-input-footer">
                <div className="chat-dropdowns">
                  <button type="button" className="chat-dropdown">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                  </button>
                  <button type="button" className="chat-dropdown">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                  </button>
                </div>
                <div className="chat-actions">
                  <button type="button" className="chat-circle-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 10, height: 10 }} />
                  </button>
                  <button type="button" className="chat-circle-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button type="button" className="chat-circle-btn send">
                    <img src={`${BASE}/icons/arrow-3-11.svg`} alt="Send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}