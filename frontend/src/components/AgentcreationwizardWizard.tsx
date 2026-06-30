import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { useAgentCreation } from '../contexts/AgentCreationContext';
import { BASE } from '../api-client';
import Step1Identity from '../pages/wizard/11322:37685';
import Step2Instructions from '../pages/wizard/11322:38041';
import Step3Intelligence from '../pages/wizard/11428:67648';
import Step4Knowledge from '../pages/wizard/11322:41286';
import Step5Preview from '../pages/wizard/11322:41979';
import Step6Publish from '../pages/wizard/11322:42442';
const STEPS = [
  { id: 1, label: 'Identity' },
  { id: 2, label: 'Instructions' },
  { id: 3, label: 'Intelligence' },
  { id: 4, label: 'Knowledge' },
  { id: 5, label: 'Test & Preview' },
  { id: 6, label: 'Publish' },
];
export default function AgentcreationwizardWizard() {
  const navigate = useNavigate();
  const { formData, goToStep, getCompletionPercentage } = useAgentCreation();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const renderStepContent = () => {
    switch (formData.currentStep) {
      case 1:
        return <Step1Identity onToast={setToast} />;
      case 2:
        return <Step2Instructions onToast={setToast} />;
      case 3:
        return <Step3Intelligence onToast={setToast} />;
      case 4:
        return <Step4Knowledge onToast={setToast} />;
      case 5:
        return <Step5Preview onToast={setToast} />;
      case 6:
        return <Step6Publish onToast={setToast} />;
      default:
        return <Step1Identity onToast={setToast} />;
    }
  };
  return (
    <Layout>
      <div className="wizard-container">
        <div className="wizard-main">
          <div className="wizard-tabs">
            <div className="wizard-tab">
              <span>Chat</span>
            </div>
            <div className="wizard-tab active">
              <span>Agent creation</span>
              <img
                src={`${BASE}/icons/x.svg`}
                alt="Close"
                className="wizard-tab-close"
                onClick={() => navigate('/')}
              />
            </div>
            <img
              src={`${BASE}/icons/plus.svg`}
              alt="Add"
              className="wizard-tab-add"
              style={{ width: 14, height: 14, marginLeft: 8, cursor: 'pointer' }}
            />
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="History" style={{ width: 18, height: 18 }} />
            </div>
          </div>
          <div className="wizard-body">
            <div className="wizard-sidebar-panel">
              <div className="wizard-sidebar-header">
                <div className="wizard-sidebar-title">Create Agent</div>
                <div className="wizard-progress-bar">
                  <div
                    className="wizard-progress-fill"
                    style={{ width: `${getCompletionPercentage()}%` }}
                  />
                </div>
                <div className="wizard-progress-text">{getCompletionPercentage()}% completed</div>
              </div>
              <div className="wizard-steps">
                {STEPS.map((step) => (
                  <div
                    key={step.id}
                    className={`wizard-step ${formData.currentStep === step.id ? 'active' : ''} ${formData.currentStep > step.id ? 'completed' : ''}`}
                    onClick={() => goToStep(step.id)}
                  >
                    <div
                      className={`wizard-step-indicator ${formData.currentStep === step.id ? 'active' : ''} ${formData.currentStep > step.id ? 'completed' : ''}`}
                    >
                      {formData.currentStep > step.id && (
                        <svg className="check-icon" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <span className="wizard-step-label">{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="wizard-content">{renderStepContent()}</div>
          </div>
        </div>
        <div className="chat-panel">
          <div className="chat-header">
            <span className="chat-title">Chat</span>
            <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="History" style={{ width: 18, height: 18 }} />
          </div>
          <div className="chat-body">
            <div className="chat-message">
              Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
            </div>
            <div className="chat-actions">
              <div className="chat-action">
                <img src={`${BASE}/icons/clock.svg`} alt="Time" className="icon" />
                <span>2s</span>
              </div>
              <div className="chat-action">
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" className="icon" />
              </div>
              <div className="chat-action">
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" className="icon" />
              </div>
              <div className="chat-action">
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" className="icon" />
              </div>
              <div className="chat-action">
                <img src={`${BASE}/icons/group-2814.svg`} alt="More" className="icon" />
              </div>
            </div>
          </div>
          <div className="chat-input-container">
            <div className="chat-input-wrapper">
              <textarea className="chat-input" placeholder="Type here" rows={2} />
              <div className="chat-input-actions">
                <div className="chat-input-left">
                  <div className="chat-dropdown">
                    <span>Agent</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="chat-dropdown">
                    <span>Auto</span>
                    <svg width="9" height="5" viewBox="0 0 9 5" fill="none">
                      <path d="M1 1L4.5 4L8 1" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
                <div className="chat-input-right">
                  <button className="chat-icon-btn">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M5 1V9M1 5H9" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="chat-icon-btn">
                    <svg width="11" height="15" viewBox="0 0 11 15" fill="none">
                      <path d="M5.5 1V9M5.5 9C3.5 9 2 7.5 2 5.5M5.5 9C7.5 9 9 7.5 9 5.5M2 11H9" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="chat-icon-btn">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M11 1L1 11M1 6V11H6" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </Layout>
  );
}