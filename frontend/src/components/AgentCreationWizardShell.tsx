import { Outlet } from 'react-router-dom';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity' },
  { key: 'instructions', label: 'Instructions' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'preview', label: 'Preview' },
  { key: 'publish', label: 'Publish' },
];

export default function AgentCreationWizardShell() {
  const { state } = useAgentCreationWizard();
  return (
    <div className="wizard-shell">
      <div className="wizard-progress">
        {WIZARD_STEPS.map((step, idx) => (
          <div
            key={step.key}
            className={`wizard-step ${idx + 1 <= state.currentStep ? 'completed' : ''} ${idx + 1 === state.currentStep ? 'active' : ''}`}
          >
            <div className="step-number">{idx + 1}</div>
            <span className="step-label">{step.label}</span>
          </div>
        ))}
      </div>
      <div className="wizard-content">
        <Outlet />
      </div>
    </div>
  );
}