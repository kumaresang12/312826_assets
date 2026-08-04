import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { reuse_calculation } from '../api-client'

export default function ReusePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const id = searchParams.get('id')
    if (!id) {
      navigate('/history')
      return
    }

    const handleReuse = async () => {
      try {
        await reuse_calculation(id)
        navigate('/calculator')
      } catch (err) {
        setError((err as Error).message)
        setTimeout(() => navigate('/history'), 2000)
      } finally {
        setLoading(false)
      }
    }
    
    handleReuse()
  }, [navigate, searchParams])

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Reuse Calculation</h1>
        </div>
        <div className="error-state">
          {error}
          <br />
          Redirecting to history...
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reuse Calculation</h1>
      </div>
      <div className="loading-state">
        <span className="spinner"></span>
        Reusing calculation...
      </div>
    </div>
  )
}