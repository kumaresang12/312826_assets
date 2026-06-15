import { useState } from 'react';
export default function DocumentsPage() {
  const [toast] = useState<string | null>(null);
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Documents</h1><p className="page-subtitle">Student documents are managed via the student detail page</p></div>
      <div className="card"><div className="card-body"><p style={{color:'var(--color-text-secondary)'}}>Navigate to a student's profile to view and manage their documents.</p></div></div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}