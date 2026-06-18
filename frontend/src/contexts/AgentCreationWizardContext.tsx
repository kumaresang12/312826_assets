import { createContext, useContext, useState, ReactNode } from 'react';

export interface AgentCreationWizardState {
  agentId: string | null;
  identity: { name: string; description: string; icon: string | null } | null;
  instructions: { template: string; content: string } | null;
  intelligence: { model: string; promptExamples: string[] } | null;
  knowledge: { fileIds: string[] } | null;
  currentStep: number;
}

interface AgentCreationWizardContextValue {
  state: AgentCreationWizardState;
  setState: React.Dispatch<React.SetStateAction<AgentCreationWizardState>>;
}

const defaultState: AgentCreationWizardState = {
  agentId: null,
  identity: null,
  instructions: null,
  intelligence: null,
  knowledge: null,
  currentStep: 1
};

const AgentCreationWizardContext = createContext<AgentCreationWizardContextValue | null>(null);

export function AgentCreationWizardProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AgentCreationWizardState>(defaultState);
  return (
    <AgentCreationWizardContext.Provider value={{ state, setState }}>
      {children}
    </AgentCreationWizardContext.Provider>
  );
}

export function useAgentCreationWizard(): AgentCreationWizardContextValue {
  const context = useContext(AgentCreationWizardContext);
  if (!context) {
    throw new Error('useAgentCreationWizard must be used within AgentCreationWizardProvider');
  }
  return context;
}