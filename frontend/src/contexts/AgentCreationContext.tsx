import React, { createContext, useContext, useState, useCallback } from 'react';
import type { KnowledgeFileResponse } from '../types';
export interface PreviewMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
export interface AgentCreationFormData {
  agentId: string | null;
  agentName: string;
  agentDescription: string;
  agentIcon: string;
  instructions: string;
  selectedTemplate: string | null;
  intelligenceModel: string | null;
  modelName: string;
  promptExamples: string[];
  knowledgeFiles: KnowledgeFileResponse[];
  previewMessages: PreviewMessage[];
  publishStatus: 'draft' | 'publishing' | 'published' | 'error';
  currentStep: number;
}
const initialFormData: AgentCreationFormData = {
  agentId: null,
  agentName: '',
  agentDescription: '',
  agentIcon: 'robot',
  instructions: '',
  selectedTemplate: null,
  intelligenceModel: null,
  modelName: '',
  promptExamples: ['', '', ''],
  knowledgeFiles: [],
  previewMessages: [],
  publishStatus: 'draft',
  currentStep: 1,
};
interface AgentCreationContextType {
  formData: AgentCreationFormData;
  updateFormData: (updates: Partial<AgentCreationFormData>) => void;
  resetForm: () => void;
  goToStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  getCompletionPercentage: () => number;
}
const AgentCreationContext = createContext<AgentCreationContextType | null>(null);
export function AgentCreationProvider({ children }: { children: React.ReactNode }) {
  const [formData, setFormData] = useState<AgentCreationFormData>(initialFormData);
  const updateFormData = useCallback((updates: Partial<AgentCreationFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);
  const resetForm = useCallback(() => {
    setFormData(initialFormData);
  }, []);
  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= 6) {
      setFormData((prev) => ({ ...prev, currentStep: step }));
    }
  }, []);
  const nextStep = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      currentStep: Math.min(prev.currentStep + 1, 6),
    }));
  }, []);
  const prevStep = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      currentStep: Math.max(prev.currentStep - 1, 1),
    }));
  }, []);
  const getCompletionPercentage = useCallback(() => {
    const percentages = [5, 10, 20, 35, 80, 97];
    return percentages[formData.currentStep - 1] || 5;
  }, [formData.currentStep]);
  return (
    <AgentCreationContext.Provider
      value={{
        formData,
        updateFormData,
        resetForm,
        goToStep,
        nextStep,
        prevStep,
        getCompletionPercentage,
      }}
    >
      {children}
    </AgentCreationContext.Provider>
  );
}
export function useAgentCreation() {
  const context = useContext(AgentCreationContext);
  if (!context) {
    throw new Error('useAgentCreation must be used within AgentCreationProvider');
  }
  return context;
}