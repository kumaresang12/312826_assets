import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function DocumentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  useEffect(() => { navigate(`/applications/${id}`); }, [id, navigate]);
  return null;
}