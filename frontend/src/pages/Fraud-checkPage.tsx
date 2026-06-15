import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
export default function FraudCheckPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  useEffect(() => { navigate(`/risk-assessments/${id}`) }, [id, navigate])
  return <div className="loading"><div className="spinner"></div></div>
}