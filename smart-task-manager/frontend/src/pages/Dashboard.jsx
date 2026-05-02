import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorBanner from '../components/ErrorBanner'
import { createTask, deleteTask, fetchTasks, updateTask } from '../api/tasks'

const priorities = ['LOW', 'MEDIUM', 'HIGH']

function normalizeError(err) {
  const status = err?.response?.status
  if (status === 401) return 'Session expired. Please sign in again.'
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong'
  )
}

function priorityBadge(priority) {
  const map = {
    LOW: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900/40',
    MEDIUM:
      'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900/40',
    HIGH: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-200 dark:ring-rose-900/40',
  }
  return map[priority] || map.MEDIUM
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [statusFilter, setStatusFilter] = useState('ALL') // ALL | OPEN | DONE
  const [priorityFilter, setPriorityFilter] = useState('ALL') // ALL | LOW | MEDIUM | HIGH
  const [query, setQuery] = useState('')

  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newPriority, setNewPriority] = useState('MEDIUM')
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPriority, setEditPriority] = useState('MEDIUM')
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks.filter((t) => {
      if (statusFilter === 'OPEN' && t.completed) return false
      if (statusFilter === 'DONE' && !t.completed) return false
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false
      if (!q) return true
      return (
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      )
    })
  }, [tasks, statusFilter, priorityFilter, query])

  const openCount = useMemo(() => tasks.filter((t) => !t.completed).length, [tasks])
  const doneCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks])

  async function load() {
    setError('')
    setLoading(true)
    try {
      const list = await fetchTasks()
      setTasks(list)
    } catch (err) {
      const msg = normalizeError(err)
      setError(msg)
      if (err?.response?.status === 401) {
        localStorage.removeItem('token')
        navigate('/login', { replace: true })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function onCreate(e) {
    e.preventDefault()
    setError('')
    setCreating(true)
    try {
      const created = await createTask({
        title: newTitle,
        description: newDescription || null,
        priority: newPriority,
        completed: false,
      })
      setTasks((prev) => [created, ...prev])
      setNewTitle('')
      setNewDescription('')
      setNewPriority('MEDIUM')
    } catch (err) {
      setError(normalizeError(err))
      if (err?.response?.status === 401) {
        localStorage.removeItem('token')
        navigate('/login', { replace: true })
      }
    } finally {
      setCreating(false)
    }
  }

  function startEdit(task) {
    setEditingId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditPriority(task.priority || 'MEDIUM')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditTitle('')
    setEditDescription('')
    setEditPriority('MEDIUM')
  }

  async function saveEdit(id) {
    setError('')
    setSaving(true)
    try {
      const updated = await updateTask(id, {
        title: editTitle,
        description: editDescription || null,
        priority: editPriority,
      })
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)))
      cancelEdit()
    } catch (err) {
      setError(normalizeError(err))
      if (err?.response?.status === 401) {
        localStorage.removeItem('token')
        navigate('/login', { replace: true })
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleCompleted(task) {
    setError('')
    const optimistic = { ...task, completed: !task.completed }
    setTasks((prev) => prev.map((t) => (t.id === task.id ? optimistic : t)))
    try {
      const updated = await updateTask(task.id, {
        title: optimistic.title,
        description: optimistic.description || null,
        priority: optimistic.priority || 'MEDIUM',
        completed: optimistic.completed,
      })
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)))
      setError(normalizeError(err))
      if (err?.response?.status === 401) {
        localStorage.removeItem('token')
        navigate('/login', { replace: true })
      }
    }
  }

  async function onDelete(id) {
    setError('')
    const prev = tasks
    setTasks((t) => t.filter((x) => x.id !== id))
    try {
      await deleteTask(id)
    } catch (err) {
      setTasks(prev)
      setError(normalizeError(err))
      if (err?.response?.status === 401) {
        localStorage.removeItem('token')
        navigate('/login', { replace: true })
      }
    }
  }

  function logout() {
    localStorage.removeItem('token')
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Task Manager</h1>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              {openCount} open · {doneCount} done
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <ErrorBanner message={error} onClose={() => setError('')} />

        <section className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <form
              onSubmit={onCreate}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Add task
              </h2>
              <div className="mt-4 space-y-3">
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                  placeholder="Task title"
                  required
                />
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="h-24 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                  placeholder="Description (optional)"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Priority
                    </label>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                    >
                      {priorities.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={creating}
                    className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                  >
                    {creating ? 'Adding…' : 'Add'}
                  </button>
                </div>
              </div>
            </form>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Filters
              </h2>
              <div className="mt-4 grid gap-3">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                  placeholder="Search title/description"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Status
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                    >
                      <option value="ALL">All</option>
                      <option value="OPEN">Open</option>
                      <option value="DONE">Done</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Priority
                    </label>
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                    >
                      <option value="ALL">All</option>
                      {priorities.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setStatusFilter('ALL')
                    setPriorityFilter('ALL')
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <section className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Tasks
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-300">
                  {filtered.length} shown
                </span>
              </div>

              {loading ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-300">
                  Loading…
                </div>
              ) : filtered.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-300">
                  No tasks match your filters.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filtered.map((t) => {
                    const isEditing = editingId === t.id
                    return (
                      <li key={t.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleCompleted(t)}
                              className={[
                                'mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-md border',
                                t.completed
                                  ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                                  : 'border-slate-300 bg-white text-transparent hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-900',
                              ].join(' ')}
                              aria-label="Toggle completed"
                              title="Toggle completed"
                            >
                              ✓
                            </button>

                            <div className="min-w-0">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                                    required
                                  />
                                  <textarea
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    className="h-20 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                                    placeholder="Description (optional)"
                                  />
                                  <div className="flex items-center justify-between gap-3">
                                    <select
                                      value={editPriority}
                                      onChange={(e) => setEditPriority(e.target.value)}
                                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-slate-800"
                                    >
                                      {priorities.map((p) => (
                                        <option key={p} value={p}>
                                          {p}
                                        </option>
                                      ))}
                                    </select>

                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={cancelEdit}
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => saveEdit(t.id)}
                                        className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                                      >
                                        {saving ? 'Saving…' : 'Save'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p
                                      className={[
                                        'truncate text-sm font-medium',
                                        t.completed
                                          ? 'text-slate-500 line-through dark:text-slate-400'
                                          : 'text-slate-900 dark:text-white',
                                      ].join(' ')}
                                    >
                                      {t.title}
                                    </p>
                                    <span
                                      className={[
                                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                                        priorityBadge(t.priority),
                                      ].join(' ')}
                                    >
                                      {t.priority}
                                    </span>
                                  </div>
                                  {t.description ? (
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                                      {t.description}
                                    </p>
                                  ) : null}
                                </>
                              )}
                            </div>
                          </div>

                          {!isEditing ? (
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(t)}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(t.id)}
                                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-100 dark:hover:bg-rose-900/30"
                              >
                                Delete
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        </section>
      </main>
    </div>
  )
}

