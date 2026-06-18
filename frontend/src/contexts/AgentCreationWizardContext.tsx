import React, { createContext, useContext, useState } from 'react';

export interface AgentCreationWizardState {
  identity: { name: string; description: string; icon: string | null } | null;
  instructions: { content: string; template: string | null } | null;
  intelligence: { model: string; promptExamples: string[] } | null;
  knowledge: { files: File[] } | null;
  draftAgentId: string | null;
}

interface AgentCreationWizardContextValue {
  state: AgentCreationWizardState;
  setState: React.Dispatch<React.SetStateAction<AgentCreationWizardState>>;
}

const AgentCreationWizardContext = createContext<AgentCreationWizardContextValue | null>(null);

export function AgentCreationWizardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AgentCreationWizardState>({
    identity: null,
    instructions: null,
    intelligence: null,
    knowledge: null,
    draftAgentId: null,
  });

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