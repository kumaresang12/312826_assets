import { Outlet, useLocation } from 'react-router-dom';
const STEPS = [
  { path: '/agents/create', label: 'Identity' },
  { path: '/agents/create/instructions', label: 'Instructions' },
  { path: '/agents/create/intelligence', label: 'Intelligence' },
  { path: '/agents/create/knowledge', label: 'Knowledge' },
  { path: '/agents/create/preview', label: 'Preview' },
  { path: '/agents/create/publish', label: 'Publish' }
];
export default function AgentCreationWizardShell() {
  const location = useLocation();
  const currentStepIndex = STEPS.findIndex(s => s.path === location.pathname);
  return (
    <div className="wizard-shell">
      <div className="wizard-progress">
        {STEPS.map((step, idx) => (
          <div key={step.path} className={`wizard-step ${idx <= currentStepIndex ? 'active' : ''} ${idx === currentStepIndex ? 'current' : ''}`}>
            <div className="wizard-step-number">{idx + 1}</div>
            <span className="wizard-step-label">{step.label}</span>
          </div>
        ))}
      </div>
      <div className="wizard-content">
        <Outlet />
      </div>
    </div>
  );
}