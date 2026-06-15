import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function EscalatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  useEffect(() => { navigate(`/approvals/${id}`); }, [id, navigate]);
  return null;
}