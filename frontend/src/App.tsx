import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [areas, setAreas] = useState<unknown[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/areas')
        .then((response) => {
          if (!response.ok) {
            throw new Error('Kunde inte hämta områden')
          }

          return response.json()
        })
        .then((data) => setAreas(data))
        .catch(() => setError('Kunde inte ansluta till backend'))
        .finally(() => setLoading(false))
  }, [])

  return (
      <main>
        <h1>Snöröjning</h1>
        <h2>Registrerade områden</h2>

        {loading && <p>Hämtar områden...</p>}
        {error && <p>{error}</p>}

        {!loading && !error && (
            <p>Antal registrerade områden: {areas.length}</p>
        )}
      </main>
  )
}

export default App



