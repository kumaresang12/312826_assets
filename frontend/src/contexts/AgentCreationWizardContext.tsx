import React, { createContext, useContext, useState } from 'react';
import type { FileResponse } from '../types';

interface WizardIdentity {
  name?: string;
  category?: string;
  description?: string;
  avatar_url?: string;
}

interface WizardInstructions {
  instructions?: string;
}

interface WizardIntelligence {
  model_id?: string | null;
  temperature?: number;
  max_tokens?: number;
}

interface WizardKnowledge {
  files?: FileResponse[];
  file_ids?: string[];
  connector_ids?: string[];
}

interface WizardPreview {
  agent_id?: string | null;
  tested?: boolean;
}

interface WizardPublish {
  visibility?: string;
  published?: boolean;
}

interface WizardState {
  identity?: WizardIdentity;
  instructions?: WizardInstructions;
  intelligence?: WizardIntelligence;
  knowledge?: WizardKnowledge;
  preview?: WizardPreview;
  publish?: WizardPublish;
}

interface WizardContextType {
  state: WizardState;
  setState: (state: WizardState) => void;
}

const WizardContext = createContext<WizardContextType | undefined>(undefined);

export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WizardState>({});
  return (
    <WizardContext.Provider value={{ state, setState }}>
      {children}
    </WizardContext.Provider>
  );
}

export function useWizard(): WizardContextType {
  const context = useContext(WizardContext);
  if (!context) {
    throw new Error('useWizard must be used within a WizardProvider');
  }
  return context;
}