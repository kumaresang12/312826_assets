import { Navigate, Route, Routes } from "react-router-dom";

import { PromptLandingPage } from "./pages/PromptLandingPage";
import { WorklistTablePage } from "./pages/WorklistTablePage";
import { GroupedWorklistPage } from "./pages/GroupedWorklistPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AppShell } from "./shell/AppShell";
import { WorklistStateProvider } from "./state/WorklistStateContext";

export default function App() {
  return (
    <WorklistStateProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<PromptLandingPage />} />
          <Route path="chat/new" element={<PromptLandingPage />} />
          <Route path="worklist" element={<WorklistTablePage />} />
          <Route path="worklist/grouped" element={<GroupedWorklistPage />} />
          <Route path="dashboard" element={<PlaceholderPage title="Dashboard" description="A workspace overview for Matthew Hogger will appear here." />} />
          <Route path="marketplace" element={<PlaceholderPage title="Marketplace" description="Discover accelerators and architecture assets for upcoming projects." />} />
          <Route path="projects" element={<PlaceholderPage title="Projects" description="Browse client engagements and project workstreams." />} />
          <Route path="favorites" element={<PlaceholderPage title="Favorites" description="Pinned chats, projects, and worklist shortcuts will be collected here." />} />
          <Route path="projects/create" element={<PlaceholderPage title="Create Project" description="Project creation is available as a future workflow." />} />
          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </WorklistStateProvider>
  );
}
