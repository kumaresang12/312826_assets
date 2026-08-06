import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function SubmitPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  useEffect(() => {
    navigate(`/applications/${id || ''}`);
  }, [navigate, id]);
  return null;
}