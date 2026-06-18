import React, { createContext, useContext, useState } from 'react';

export interface AgentCreationWizardState {
  agentId: string | null;
  identity: { name: string; description: string; icon: string | null } | null;
  instructions: { template: string | null; content: string } | null;
  intelligence: { modelId: string | null; promptExamples: string[] } | null;
  knowledge: { files: Array<{ id: string; filename: string }> } | null;
  currentStep: number;
}

interface AgentCreationWizardContextValue {
  state: AgentCreationWizardState;
  setState: React.Dispatch<React.SetStateAction<AgentCreationWizardState>>;
}

const initialState: AgentCreationWizardState = {
  agentId: null,
  identity: null,
  instructions: null,
  intelligence: null,
  knowledge: null,
  currentStep: 1,
};

const AgentCreationWizardContext = createContext<AgentCreationWizardContextValue | null>(null);

export function AgentCreationWizardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AgentCreationWizardState>(initialState);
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