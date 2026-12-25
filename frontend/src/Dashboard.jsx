import { useMemo, useState } from 'react'
import { useEquipment } from './useEquipment'

const STATUSES = {
  available: 'Available',
  in_use: 'In use',
  maintenance: 'Maintenance',
  retired: 'Retired',
}
const EMPTY = { name: '', type: '', status: 'available' }

export default function Dashboard({ token, username, onLogout }) {
  const { items, live, loading, error, request, refresh } = useEquipment(token, onLogout)
  const [form, setForm] = useState(EMPTY)
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const options = Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)

  const counts = useMemo(() => {
    const result = Object.fromEntries(Object.keys(STATUSES).map((status) => [status, 0]))
    for (const item of items) result[item.status] = (result[item.status] || 0) + 1
    return result
  }, [items])

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase()
    return items.filter((item) => (!filter || item.status === filter) &&
      (!term || `${item.name} ${item.type}`.toLowerCase().includes(term)))
  }, [items, filter, query])

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const payload = { name: form.name.trim(), type: form.type.trim(), status: form.status }
    setSaving(true)
    try {
      const result = await request(form.id ? `/equipment/${form.id}` : '/equipment', {
        method: form.id ? 'PUT' : 'POST',
        body: payload,
      })
      if (result) {
        setForm(EMPTY)
        await refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus(item, status) {
    const result = await request(`/equipment/${item.id}`, {
      method: 'PUT', body: { name: item.name, type: item.type, status },
    })
    if (result) await refresh()
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return
    const result = await request(`/equipment/${item.id}`, { method: 'DELETE' })
    if (result) {
      if (form.id === item.id) setForm(EMPTY)
      await refresh()
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Equipment Tracker home">
          <span className="brand-mark small" aria-hidden="true">ET</span>
          <span>Equipment Tracker</span>
        </a>
        <div className="topbar-actions">
          <span className={`connection ${live ? 'connected' : ''}`}>
            <span className="connection-dot" />{live ? 'Live updates on' : 'Reconnecting'}
          </span>
          <span className="user-chip" title={`Signed in as ${username}`}>{username}</span>
          <button className="button quiet" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <section className="page-heading" id="top">
        <div>
          <p className="eyebrow">OPERATIONS OVERVIEW</p>
          <h1>Equipment</h1>
          <p className="muted">Track availability, usage, and maintenance in one place.</p>
        </div>
        <button className="button primary" onClick={() => {
          setForm(EMPTY)
          document.getElementById('equipment-name')?.focus()
        }}>+ Add equipment</button>
      </section>

      <section className="summary-grid" aria-label="Equipment status summary">
        <button className={`summary-card total ${filter === '' ? 'selected' : ''}`} onClick={() => setFilter('')} aria-pressed={filter === ''}>
          <span className="summary-label">Total equipment</span><strong>{items.length}</strong><span className="summary-foot">View everything</span>
        </button>
        {Object.entries(STATUSES).map(([status, label]) => (
          <button key={status} className={`summary-card ${status} ${filter === status ? 'selected' : ''}`}
            onClick={() => setFilter(filter === status ? '' : status)} aria-pressed={filter === status}>
            <span className="summary-label">{label}</span><strong>{counts[status] || 0}</strong><span className="summary-foot">Filter list</span>
          </button>
        ))}
      </section>

      <section className="panel editor-panel" aria-labelledby="editor-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{form.id ? 'UPDATE RECORD' : 'NEW RECORD'}</p>
            <h2 id="editor-heading">{form.id ? 'Edit equipment' : 'Add equipment'}</h2>
          </div>
          {form.id && <button className="button quiet" type="button" onClick={() => setForm(EMPTY)}>Cancel edit</button>}
        </div>
        <form className="equipment-form" onSubmit={submit}>
          <label>
            <span>Equipment name</span>
            <input id="equipment-name" placeholder="e.g. Subsea camera 04" aria-label="Equipment name"
              value={form.name} onChange={setField('name')} maxLength="100" required />
          </label>
          <label>
            <span>Type</span>
            <input placeholder="e.g. Camera" aria-label="Equipment type" value={form.type}
              onChange={setField('type')} maxLength="50" required />
          </label>
          <label>
            <span>Status</span>
            <select aria-label="Equipment status" value={form.status} onChange={setField('status')}>{options}</select>
          </label>
          <button className="button primary submit-equipment" disabled={saving}>
            {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add equipment'}
          </button>
        </form>
      </section>

      {error && <p className="notice error" role="alert">{error}</p>}

      <section className="panel inventory-panel" aria-labelledby="inventory-heading">
        <div className="section-heading inventory-heading">
          <div>
            <p className="eyebrow">INVENTORY</p>
            <h2 id="inventory-heading">Equipment list <span className="result-count">{shown.length}</span></h2>
          </div>
          <div className="list-controls">
            <label className="search-box">
              <span className="sr-only">Search equipment</span>
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input type="search" placeholder="Search name or type" value={query}
                onChange={(event) => setQuery(event.target.value)} />
            </label>
            <select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All statuses</option>{options}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Equipment</th><th>Type</th><th>Status</th><th>Last updated</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {shown.map((item) => (
                <tr key={item.id}>
                  <td><span className="equipment-name">{item.name}</span><span className="equipment-id">EQ-{String(item.id).padStart(4, '0')}</span></td>
                  <td>{item.type}</td>
                  <td>
                    <label className={`status-control ${item.status}`}>
                      <span className="sr-only">Status of {item.name}</span>
                      <select value={item.status} onChange={(event) => changeStatus(item, event.target.value)}>{options}</select>
                    </label>
                  </td>
                  <td className="updated-cell">{item.updated_at ? new Date(item.updated_at).toLocaleString() : '—'}</td>
                  <td className="row-actions">
                    <button className="button quiet compact" onClick={() => {
                      setForm({ id: item.id, name: item.name, type: item.type, status: item.status })
                      document.getElementById('equipment-name')?.focus()
                    }}>Edit</button>
                    <button className="button quiet compact danger" onClick={() => remove(item)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state"><span className="loader" />Loading equipment…</div>}
          {!loading && !shown.length && <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">▤</span>
            <strong>{items.length ? 'No matching equipment' : 'Your inventory is ready'}</strong>
            <span>{items.length ? 'Try another search or status filter.' : 'Add your first item to start tracking.'}</span>
            {items.length > 0 && <button className="button quiet" onClick={() => { setFilter(''); setQuery('') }}>Clear filters</button>}
          </div>}
        </div>
      </section>

      <footer className="app-footer">Changes sync live across every open tab.</footer>
    </main>
  )
}
