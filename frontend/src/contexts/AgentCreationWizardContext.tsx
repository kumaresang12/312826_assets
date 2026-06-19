import React, { createContext, useContext, useState } from 'react';
import type { AgentIdentityData, AgentInstructionsData, AgentIntelligenceData, KnowledgeFileResponse } from '../types';
export interface AgentCreationWizardState {
  agentId: string | null;
  identity: AgentIdentityData | null;
  instructions: AgentInstructionsData | null;
  intelligence: AgentIntelligenceData | null;
  knowledge: KnowledgeFileResponse[];
  previewMessages: Array<{ role: string; content: string }>;
}
interface AgentCreationWizardContextValue {
  state: AgentCreationWizardState;
  setState: React.Dispatch<React.SetStateAction<AgentCreationWizardState>>;
}
const AgentCreationWizardContext = createContext<AgentCreationWizardContextValue | null>(null);
const initialState: AgentCreationWizardState = {
  agentId: null,
  identity: null,
  instructions: null,
  intelligence: null,
  knowledge: [],
  previewMessages: []
};
export function AgentCreationWizardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AgentCreationWizardState>(initialState);
  return (
    <AgentCreationWizardContext.Provider value={{ state, setState }}>
      {children}
    </AgentCreationWizardContext.Provider>
  );
}
export function useAgentCreationWizard(): AgentCreationWizardContextValue {
  const ctx = useContext(AgentCreationWizardContext);
  if (!ctx) {
    throw new Error('useAgentCreationWizard must be used within AgentCreationWizardProvider');
  }
  return ctx;
}