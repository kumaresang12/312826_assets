import React, { createContext, useContext, useState } from 'react';
import type { AgentCategory, AgentVisibility } from '../types';

export interface AgentCreationState {
  agentId?: string;
  identity?: {
    name: string;
    description?: string;
    icon_url?: string;
    category?: AgentCategory;
  };
  instructions?: {
    instructions: string;
  };
  intelligence?: {
    model_id?: string;
    temperature?: number;
    max_tokens?: number;
    tools?: string[];
    connector_ids?: string[];
  };
  knowledge?: {
    knowledge_file_ids: string[];
  };
  publish?: {
    visibility: AgentVisibility;
  };
}

interface AgentCreationContextValue {
  state: AgentCreationState;
  setState: React.Dispatch<React.SetStateAction<AgentCreationState>>;
}

const AgentCreationContext = createContext<AgentCreationContextValue | null>(null);

export function AgentCreationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AgentCreationState>({});
  return (
    <AgentCreationContext.Provider value={{ state, setState }}>
      {children}
    </AgentCreationContext.Provider>
  );
}

export function useAgentCreationWizard(): AgentCreationContextValue {
  const context = useContext(AgentCreationContext);
  if (!context) {
    throw new Error('useAgentCreationWizard must be used within AgentCreationProvider');
  }
  return context;
}