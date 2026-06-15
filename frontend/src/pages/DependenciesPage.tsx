import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function DependenciesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (id) navigate(`/tasks/${id}`);
  }, [id, navigate]);
  return null;
}