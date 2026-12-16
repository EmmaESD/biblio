import { useEffect, useState } from 'react'
import type { HealthResponse } from '@projet/shared'
import './App.css'

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<HealthResponse>
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <section id="center">
      <h1>Projet TS — React + NestJS</h1>
      {error && <p>Erreur API : {error}</p>}
      {!error && !health && <p>Connexion à l'API…</p>}
      {health && (
        <p>
          ✅ {health.message} ({new Date(health.timestamp).toLocaleTimeString()})
        </p>
      )}
    </section>
  )
}

export default App
