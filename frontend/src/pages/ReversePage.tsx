import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
export default function ReversePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  useEffect(() => { navigate(`/disbursements/${id}`); }, [id, navigate]);
  return null;
}