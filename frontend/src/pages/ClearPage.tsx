import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clear_calculator } from '../api-client'

export default function ClearPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const handleClear = async () => {
      try {
        await clear_calculator()
        navigate('/calculator')
      } catch (err) {
        console.error('Clear failed:', err)
        navigate('/calculator')
      }
    }
    handleClear()
  }, [navigate])

  return (
    <div className="loading-state">
      <span className="spinner"></span>
      Clearing calculator...
    </div>
  )
}