import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { update_agent, BASE } from '../api-client';
import type { InstructionTemplate } from '../types';
import './AgentCreateInstructionsPage.css';

const TEMPLATES: { key: InstructionTemplate; label: string }[] = [
  { key: 'News Digest', label: 'News Digest' },
  { key: 'Data Analyst', label: 'Data Analyst' },
  { key: 'Support Agent', label: 'Support Agent' },
  { key: 'Researcher', label: 'Researcher' },
  { key: 'Custom', label: 'Custom' }
];

const TEMPLATE_CONTENT: Record<InstructionTemplate, string> = {
  'News Digest': `Your responsibilities include:
- Gather and summarize daily news from trusted sources
- Highlight key stories relevant to the user's interests
- Present information in a clear, digestible format

Rules
Use Markdown formatting for clarity (e.g., bullet points, headings).
Always verify facts before including them.
Never speculate or include unverified information.
Respond in a tone that is professional and informative.`,
  'Data Analyst': `Your responsibilities include:
- Analyze datasets and identify patterns
- Generate insights and visualizations
- Provide statistical summaries

Rules
Use Markdown formatting for clarity (e.g., tables, code blocks).
Always validate data before analysis.
Never make assumptions without data support.
Respond in a tone that is technical and precise.`,
  'Support Agent': `Your responsibilities include:
- Answer customer inquiries promptly
- Resolve issues efficiently
- Escalate complex problems appropriately

Rules
Use Markdown formatting for clarity.
Always maintain a friendly and helpful tone.
Never dismiss customer concerns.
Respond in a tone that is empathetic and solution-oriented.`,
  'Researcher': `Your responsibilities include:
- Conduct thorough research on given topics
- Compile findings into comprehensive reports
- Cite sources and verify information

Rules
Use Markdown formatting for clarity.
Always cross-reference multiple sources.
Never present opinions as facts.
Respond in a tone that is academic and objective.`,
  'Custom': ''
};

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [selectedTemplate, setSelectedTemplate] = useState<InstructionTemplate | null>(
    state.instructions?.instruction_template || null
  );
  const [instructions, setInstructions] = useState<string>(
    state.instructions?.instructions || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (state.instructions) {
      setSelectedTemplate(state.instructions.instruction_template);
      setInstructions(state.instructions.instructions);
    }
  }, [state.instructions]);

  const handleTemplateSelect = (template: InstructionTemplate) => {
    setSelectedTemplate(template);
    setInstructions(TEMPLATE_CONTENT[template]);
  };

  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(e.target.value);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    const generatedInstructions = `Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.

Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`;
    setInstructions(generatedInstructions);
    setIsGenerating(false);
  };

  const handleImprove = async () => {
    if (!instructions.trim()) return;
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setInstructions(prev => `${prev}\n\nAdditional Guidelines:\n- Be concise and clear\n- Prioritize user needs\n- Maintain consistency`);
    setIsGenerating(false);
  };

  const handleNext = async () => {
    if (!instructions.trim()) return;
    setIsSubmitting(true);
    try {
      if (state.agentId) {
        await update_agent(state.agentId, {
          instructions,
          instruction_template: selectedTemplate || 'Custom'
        });
      }
      setState(prev => ({
        ...prev,
        instructions: {
          instructions,
          instruction_template: selectedTemplate || 'Custom'
        }
      }));
      navigate('/agents/create/intelligence');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/agents/create');
  };

  return (
    <Layout>
      <div className="wizard-page">
        <div className="wizard-page-bg">
          <div className="wizard-bg-ellipse ellipse-1" />
          <div className="wizard-bg-ellipse ellipse-2" />
          <div className="wizard-bg-ellipse ellipse-3" />
          <div className="wizard-bg-ellipse ellipse-4" />
        </div>
        <div className="wizard-container">
          <div className="wizard-sidebar-panel">
            <div className="wizard-sidebar-header">
              <span className="wizard-sidebar-title">Create Agent</span>
              <span className="wizard-sidebar-progress">10% completed</span>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: '10%' }} />
              </div>
            </div>
            <div className="wizard-steps-list">
              <div className="wizard-step-item completed">
                <div className="wizard-step-indicator completed">
                  <img src={`${BASE}/icons/check.svg`} alt="Complete" style={{ width: 10, height: 10 }} />
                </div>
                <span className="wizard-step-label">Identity</span>
              </div>
              <div className="wizard-step-item active">
                <div className="wizard-step-indicator active" />
                <span className="wizard-step-label active">Instructions</span>
              </div>
              <div className="wizard-step-item">
                <div className="wizard-step-indicator" />
                <span className="wizard-step-label">Intelligence</span>
              </div>
              <div className="wizard-step-item">
                <div className="wizard-step-indicator" />
                <span className="wizard-step-label">Knowledge</span>
              </div>
              <div className="wizard-step-item">
                <div className="wizard-step-indicator" />
                <span className="wizard-step-label">Test & Preview</span>
              </div>
              <div className="wizard-step-item">
                <div className="wizard-step-indicator" />
                <span className="wizard-step-label">Publish</span>
              </div>
            </div>
          </div>
          <div className="wizard-main-panel">
            <div className="wizard-main-header">
              <h1 className="wizard-main-title">Define Agent Instructions</h1>
              <p className="wizard-main-subtitle">Tell your agent how to behave and what to prioritize</p>
            </div>
            <form className="wizard-form" onSubmit={e => { e.preventDefault(); handleNext(); }}>
              <div className="template-selector">
                <label className="template-selector-label">Quick Templates</label>
                <div className="template-buttons">
                  {TEMPLATES.map(t => (
                    <button
                      key={t.key}
                      type="button"
                      className={`template-button ${selectedTemplate === t.key ? 'selected' : ''}`}
                      onClick={() => handleTemplateSelect(t.key)}
                    >
                      <div className="template-button-icon" />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="instructions-editor">
                <div className="instructions-editor-header">
                  <div className="instructions-label-wrap">
                    <span className="instructions-label">Agent Instructions*</span>
                    <img src={`${BASE}/icons/info-circle.svg`} alt="Info" style={{ width: 15, height: 15 }} />
                  </div>
                  <div className="ai-actions">
                    <button
                      type="button"
                      className="ai-action-btn"
                      onClick={handleGenerate}
                      disabled={isGenerating}
                    >
                      <img src={`${BASE}/icons/button-26.svg`} alt="Generate" style={{ width: 16, height: 16 }} />
                      <span>{isGenerating ? 'Generating...' : 'Generate with AI'}</span>
                    </button>
                    <div className="ai-actions-divider" />
                    <button
                      type="button"
                      className="ai-action-btn"
                      onClick={handleImprove}
                      disabled={isGenerating || !instructions.trim()}
                    >
                      <img src={`${BASE}/icons/button-27.svg`} alt="Improve" style={{ width: 16, height: 16 }} />
                      <span>Improve</span>
                    </button>
                  </div>
                </div>
                <div className="instructions-editor-divider" />
                <textarea
                  className="instructions-textarea"
                  value={instructions}
                  onChange={handleInstructionsChange}
                  placeholder={`Your responsibilities include:
[insert example task 1] 
[insert example task 2] 
[insert example task 3] 
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`}
                  required
                />
              </div>
              <div className="wizard-nav">
                <button type="button" className="wizard-btn-secondary" onClick={handlePrevious}>
                  Previous
                </button>
                <button
                  type="submit"
                  className="wizard-btn-primary"
                  disabled={isSubmitting || !instructions.trim()}
                >
                  {isSubmitting ? 'Saving...' : 'Next'}
                </button>
              </div>
            </form>
          </div>
          <div className="wizard-chat-panel">
            <p className="wizard-chat-intro">
              Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
            </p>
            <div className="wizard-chat-meta">
              <div className="wizard-chat-meta-item">
                <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: 16, height: 16 }} />
                <span>2s</span>
              </div>
              <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <div className="wizard-chat-more">
                <span /><span /><span />
              </div>
            </div>
            <div className="wizard-chat-input-wrap">
              <input type="text" className="wizard-chat-input" placeholder="Type here" />
              <div className="wizard-chat-input-actions">
                <div className="wizard-chat-dropdowns">
                  <button type="button" className="wizard-chat-dropdown">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                  </button>
                  <button type="button" className="wizard-chat-dropdown">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 18, height: 18 }} />
                  </button>
                </div>
                <div className="wizard-chat-btn-group">
                  <button type="button" className="wizard-chat-icon-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 18, height: 18 }} />
                  </button>
                  <button type="button" className="wizard-chat-icon-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button type="button" className="wizard-chat-icon-btn send">
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: 12, height: 12 }} />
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