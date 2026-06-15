import { useNavigate } from 'react-router-dom';

export default function ImportBatchPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-title">Batch Import</div>
      <div className="empty-text">Use the Import button on the Playwright Tests page.</div>
      <button className="btn btn-primary" onClick={() => navigate('/playwright-tests')}>Go to Playwright Tests</button>
    </div>
  );
}