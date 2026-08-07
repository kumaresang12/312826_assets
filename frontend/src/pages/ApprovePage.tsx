import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function ApprovePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    navigate(`/invoices/${id}`, { replace: true });
  }, [id, navigate]);
  return null;
}