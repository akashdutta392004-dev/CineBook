
import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Automatically attach the customer's JWT to API requests.
apiClient.interceptors.request.use((config) => {
  const storedSession = localStorage.getItem('cinebook_session')

  if (storedSession) {
    try {
      const session: unknown = JSON.parse(storedSession)

      if (
        session !== null &&
        typeof session === 'object' &&
        'token' in session &&
        typeof session.token === 'string' &&
        session.token.trim()
      ) {
        config.headers.Authorization = `Bearer ${session.token}`
      }
    } catch {
      // Ignore invalid stored session data.
    }
  }

  return config
})

export default apiClient
