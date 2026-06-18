import React, { createContext, useContext, useState } from 'react';
import type { KnowledgeFileResponse } from '../types';

export interface WizardState {
  agentId: string | null;
  identity: { name: string; description: string; icon: string | null } | null;
  instructions: { template: string | null; content: string } | null;
  intelligence: { modelId: string | null; promptExamples: string[] } | null;
  knowledge: KnowledgeFileResponse[];
  preview: Array<{ role: string; content: string }>;
}

const initialState: WizardState = {
  agentId: null,
  identity: null,
  instructions: null,
  intelligence: null,
  knowledge: [],
  preview: []
};

interface WizardContextType {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
}

const WizardContext = createContext<WizardContextType | undefined>(undefined);

export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WizardState>(initialState);
  return (
    <WizardContext.Provider value={{ state, setState }}>
      {children}
    </WizardContext.Provider>
  );
}

export function useAgentCreationWizard() {
  const context = useContext(WizardContext);
  if (!context) {
    throw new Error('useAgentCreationWizard must be used within a WizardProvider');
  }
  return context;
}