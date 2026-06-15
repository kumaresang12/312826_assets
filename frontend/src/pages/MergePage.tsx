import { useNavigate } from 'react-router-dom';

export default function MergePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Merge Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>← Back to Duplicates</button>
      </div>
      <div className="card">
        <p style={{ color: 'var(--color-text-secondary)' }}>
          Use the Duplicates page to identify and merge duplicate student records.
        </p>
      </div>
    </div>
  );
}