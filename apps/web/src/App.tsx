import { useEffect, useState } from 'react'
import type { HealthResponse } from '@projet/shared'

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
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-2xl font-bold text-slate-900">📚 Bibliothèque</h1>
        <p className="mt-1 text-sm text-slate-500">React + NestJS + Prisma</p>

        <div className="mt-6 space-y-3">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-red-700">
              Erreur API : {error}
            </p>
          )}

          {!error && !health && (
            <p className="text-slate-500 animate-pulse">Connexion à l'API…</p>
          )}

          {health && (
            <>
              <StatusRow label="API" ok={health.status === 'ok'} />
              <StatusRow label="Base de données" ok={health.database === 'ok'} />
              <p className="pt-2 text-xs text-slate-400">
                Vérifié à {new Date(health.timestamp).toLocaleTimeString()}
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

function StatusRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
      <span className="font-medium text-slate-700">{label}</span>
      <span
        className={`rounded-full px-3 py-1 text-xs font-semibold ${
          ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {ok ? 'OK' : 'Erreur'}
      </span>
    </div>
  )
}

export default App
