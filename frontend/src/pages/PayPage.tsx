import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function PayPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    navigate(`/invoices/${id}`, { replace: true });
  }, [id, navigate]);
  return null;
}