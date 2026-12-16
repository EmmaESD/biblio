import { useEffect, useState } from 'react'
import type { HealthResponse } from '@projet/shared'
import { BooksPage } from './books/BooksPage'
import { MembersPage } from './members/MembersPage'

const TABS = {
  books: 'Livres',
  members: 'Membres',
} as const

type Tab = keyof typeof TABS // 'books' | 'members'

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [tab, setTab] = useState<Tab>('books')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then(setHealth)
      .catch(() => setHealth(null))
  }, [])

  const ok = health?.status === 'ok' && health.database === 'ok'

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-6 py-4">
          <div className="flex items-center gap-8">
            <h1 className="text-xl font-bold text-slate-900">📚 Bibliothèque</h1>
            <nav className="flex gap-1">
              {(Object.keys(TABS) as Tab[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    tab === key
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {TABS[key]}
                </button>
              ))}
            </nav>
          </div>
          <span
            className={`flex items-center gap-2 text-xs ${ok ? 'text-emerald-600' : 'text-red-600'}`}
          >
            <span className={`h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
            {ok ? 'API et base connectées' : 'API indisponible'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {tab === 'books' ? <BooksPage /> : <MembersPage />}
      </main>
    </div>
  )
}

export default App
