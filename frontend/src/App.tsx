import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AgentCreationProvider } from './contexts/AgentCreationContext';
import AgentcreationwizardWizard from './components/AgentcreationwizardWizard';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <AgentCreationProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/create-agent" />} />
          <Route path="/create-agent/*" element={<AgentcreationwizardWizard />} />
        </Routes>
      </AgentCreationProvider>
    </BrowserRouter>
  );
}
export default App;