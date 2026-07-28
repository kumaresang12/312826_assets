import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { mark_notification_read } from '../api-client'

export default function MarkReadPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  useEffect(() => {
    const markAsRead = async () => {
      if (!id) {
        navigate('/notifications')
        return
      }

      try {
        await mark_notification_read(id)
        navigate('/notifications', { 
          state: { message: 'Notification marked as read' } 
        })
      } catch (err) {
        navigate('/notifications', { 
          state: { error: (err as Error).message } 
        })
      }
    }

    markAsRead()
  }, [id, navigate])

  return (
    <div className="loading">
      Marking notification as read...
    </div>
  )
}