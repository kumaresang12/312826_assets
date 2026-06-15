import { useNavigate } from 'react-router-dom';
export default function AttachmentsPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="detail-back" onClick={() => navigate(-1)}>← Back</div>
      <h1>Attachments</h1>
      <p>Attachments page content</p>
    </div>
  );
}