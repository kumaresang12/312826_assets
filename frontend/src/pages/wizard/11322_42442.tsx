import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAgentCreation } from '../../contexts/AgentCreationContext';
import { publish_agent, BASE } from '../../api-client';
interface Step6Props {
  onToast: (msg: string) => void;
}
export default function Step6Publish({ onToast }: Step6Props) {
  const navigate = useNavigate();
  const { formData, updateFormData, prevStep, goToStep, resetForm } = useAgentCreation();
  const [publishing, setPublishing] = useState(false);
  const handlePublish = async () => {
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    setPublishing(true);
    updateFormData({ publishStatus: 'publishing' });
    try {
      await publish_agent(formData.agentId);
      updateFormData({ publishStatus: 'published' });
      onToast('Agent published successfully!');
      setTimeout(() => {
        resetForm();
        navigate('/agents');
      }, 1500);
    } catch (e) {
      updateFormData({ publishStatus: 'error' });
      onToast((e as Error).message);
    } finally {
      setPublishing(false);
    }
  };
  const handleEditSection = (step: number) => {
    goToStep(step);
  };
  const getTemplateDisplayName = () => {
    if (!formData.selectedTemplate) return 'Custom Template';
    return 'Custom Template';
  };
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Review & Publish</h1>
        <p className="wizard-subtitle">
          Everything looks good? Hit publish to deploy your agent to the workspace.
        </p>
      </div>
      <div className="wizard-form">
        <div className="review-section">
          <div className="review-section-header">
            <h3 className="review-section-title">Identity</h3>
            <button className="review-section-edit" onClick={() => handleEditSection(1)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M10 2L12 4M1 13L3.5 12.5L11 5L9 3L1.5 10.5L1 13Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Edit
            </button>
          </div>
          <div className="review-card">
            <div className="review-card-title">{formData.agentName || 'Research Assistant'}</div>
            <div className="review-card-text">
              {formData.agentDescription ||
                'A Research Assistant agent that gathers, analyzes, and synthesizes information.'}
            </div>
          </div>
        </div>
        <div className="review-section">
          <div className="review-section-header">
            <h3 className="review-section-title">Intelligence Model</h3>
            <button className="review-section-edit" onClick={() => handleEditSection(3)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M10 2L12 4M1 13L3.5 12.5L11 5L9 3L1.5 10.5L1 13Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Edit
            </button>
          </div>
          <div className="review-card">
            <div className="review-model">
              <div className="review-model-info">
                <div className="review-model-name">{formData.modelName || 'GPT-5.4'}</div>
                <div className="review-model-desc">Most capable model for complex reasoning</div>
              </div>
              <span className="review-model-badge">Recommended</span>
            </div>
          </div>
        </div>
        <div className="review-section">
          <div className="review-section-header">
            <h3 className="review-section-title">Instructions</h3>
            <button className="review-section-edit" onClick={() => handleEditSection(2)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M10 2L12 4M1 13L3.5 12.5L11 5L9 3L1.5 10.5L1 13Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Edit
            </button>
          </div>
          <div className="review-card">
            <div className="review-card-title">{getTemplateDisplayName()}</div>
            <div className="review-card-text">
              {formData.instructions
                ? formData.instructions.substring(0, 200) + (formData.instructions.length > 200 ? '...' : '')
                : 'Act as a reliable research partner that gathers, analyzes, and synthesizes information.'}
            </div>
          </div>
        </div>
        {formData.knowledgeFiles.length > 0 && (
          <div className="review-section">
            <div className="review-section-header">
              <h3 className="review-section-title">Knowledge Base</h3>
              <button className="review-section-edit" onClick={() => handleEditSection(4)}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M10 2L12 4M1 13L3.5 12.5L11 5L9 3L1.5 10.5L1 13Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Edit
              </button>
            </div>
            <div className="review-card">
              <div className="review-card-text">{formData.knowledgeFiles.length} file(s) uploaded</div>
            </div>
          </div>
        )}
      </div>
      <div className="wizard-footer">
        <button className="btn btn-secondary" onClick={prevStep}>
          Previous
        </button>
        <button className="btn btn-primary" onClick={handlePublish} disabled={publishing}>
          {publishing ? <span className="loading-spinner" /> : 'Publish Agent'}
        </button>
      </div>
    </>
  );
}