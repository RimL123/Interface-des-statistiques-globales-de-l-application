import { useEffect } from 'react'
import api from '../api/axios'

function TestBackend() {
  useEffect(() => {
    api.get('/api/auth/test')
      .then(res => console.log(res.data))
      .catch(err => console.error(err))
  }, [])

  return <p>Regarde la console</p>
}

export default TestBackend
