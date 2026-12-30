import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const HOUR = 36e5
const seed = () => ({
  rate: 30, capacity: 24,
  vehicles: [
    { epc: 'E2000017221101441890A1B2', plate: 'WB54 A 1234', owner: 'Asha Sen' },
    { epc: 'E2000017221101441890C3D4', plate: 'KA05 MN 7788', owner: 'Ravi Kumar' },
    { epc: 'E2000017221101441890E5F6', plate: 'WB53 C 4501', owner: 'Imran Ali' }],
  sessions: [{ id: 1, epc: 'E2000017221101441890A1B2', in: Date.now() - 2 * HOUR, out: null, slot: 3, fee: 0 }]
})
const load = () => { try { return JSON.parse(localStorage.getItem('parking')) || seed() } catch { return seed() } }
const time = t => t ? new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Parked'
const csv = (name, rows) => {
  const text = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click()
}
const Table = ({ head, rows }) => <div className="scroll"><table>
  <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
  <tbody>{rows.length ? rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)
    : <tr><td colSpan={head.length}>Nothing here yet.</td></tr>}</tbody></table></div>

function Login({ onDone }) {
  const [error, setError] = useState('')
  const submit = e => { e.preventDefault(); const f = new FormData(e.target)
    f.get('user') === 'admin' && f.get('pass') === 'admin123' ? onDone() : setError('Use admin / admin123 in demo mode.') }
  return <form className="login" onSubmit={submit}><h1>Parking Console</h1><p>Demo data</p>
    <input name="user" placeholder="Username" required /><input name="pass" type="password" placeholder="Password" required />
    <button>Sign in</button><p role="alert">{error}</p></form>
}

function App() {
  const [auth, setAuth] = useState(false)
  const [page, setPage] = useState('Overview')
  const [db, setDb] = useState(load)
  const [msg, setMsg] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => { try { localStorage.setItem('parking', JSON.stringify(db)) } catch {} }, [db])
  if (!auth) return <Login onDone={() => setAuth(true)} />

  const open = db.sessions.filter(s => !s.out)
  const plate = epc => db.vehicles.find(v => v.epc === epc)?.plate || epc
  const earned = db.sessions.reduce((n, s) => n + s.fee, 0)

  // One tag read at the gate: entry if the car is outside, exit if it is parked
  const scan = epc => {
    const s = open.find(x => x.epc === epc)
    if (s) {
      const fee = Math.max(1, Math.ceil((Date.now() - s.in) / HOUR)) * db.rate
      setDb({ ...db, sessions: db.sessions.map(x => x === s ? { ...x, out: Date.now(), fee } : x) })
      return setMsg(`${plate(epc)} left. Collect ₹${fee}.`)
    }
    const slot = Array.from({ length: db.capacity }, (_, i) => i + 1).find(n => !open.some(x => x.slot === n))
    if (!slot) return setMsg('Parking is full.')
    setDb({ ...db, sessions: [...db.sessions, { id: Date.now(), epc, in: Date.now(), out: null, slot, fee: 0 }] })
    setMsg(`${plate(epc)} entered. Go to slot ${slot}.`)
  }
  const addVehicle = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target))
    v.epc = v.epc.replace(/\s/g, '').toUpperCase()
    if (db.vehicles.some(x => x.epc === v.epc)) return setMsg('That tag is already registered.')
    setDb({ ...db, vehicles: [...db.vehicles, v] }); e.target.reset(); setMsg('Vehicle added.') }
  const remove = epc => open.some(s => s.epc === epc) ? setMsg('Check the vehicle out before deleting it.')
    : setDb({ ...db, vehicles: db.vehicles.filter(v => v.epc !== epc) })
  const history = [...db.sessions].reverse().map(s => [plate(s.epc), s.slot, time(s.in), time(s.out), s.fee])
  const head = ['Vehicle', 'Slot', 'Entry', 'Exit', 'Fee (₹)']

  return <>
    <nav>{['Overview', 'Vehicles', 'Reports', 'Settings'].map(p =>
      <button key={p} aria-current={page === p} onClick={() => { setPage(p); setMsg('') }}>{p}</button>)}
      <button onClick={() => setAuth(false)}>Sign out</button></nav>
    <main><h1>{page}</h1><p role="status">{msg}</p>
      {page === 'Overview' && <>
        <p>{open.length} of {db.capacity} slots occupied. ₹{earned} collected.</p>
        <div className="bays">{Array.from({ length: db.capacity }, (_, i) => {
          const s = open.find(x => x.slot === i + 1)
          return <div key={i} className={s ? 'bay taken' : 'bay'}><b>{i + 1}</b>{s ? plate(s.epc) : 'Free'}</div> })}</div>
        <h2>Simulate a gate scan</h2>
        {db.vehicles.map(v => <button key={v.epc} onClick={() => scan(v.epc)}>
          {open.some(s => s.epc === v.epc) ? 'Exit' : 'Enter'} {v.plate}</button>)}
      </>}
      {page === 'Vehicles' && <>
        <form onSubmit={addVehicle}><input name="plate" placeholder="Number plate" required />
          <input name="owner" placeholder="Owner" required /><input name="epc" placeholder="Tag EPC" required /><button>Add vehicle</button></form>
        <input placeholder="Search plate or owner" value={query} onChange={e => setQuery(e.target.value)} />
        <button onClick={() => csv('vehicles.csv', [['Plate', 'Owner', 'EPC'], ...db.vehicles.map(v => [v.plate, v.owner, v.epc])])}>Export CSV</button>
        <Table head={['Plate', 'Owner', 'Tag EPC', '']} rows={db.vehicles
          .filter(v => (v.plate + v.owner).toLowerCase().includes(query.toLowerCase()))
          .map(v => [v.plate, v.owner, v.epc, <button onClick={() => remove(v.epc)}>Delete</button>])} />
      </>}
      {page === 'Reports' && <><button onClick={() => csv('sessions.csv', [head, ...history])}>Export CSV</button>
        <Table head={head} rows={history} /></>}
      {page === 'Settings' && <>
        <label>Rate per started hour (₹)<input type="number" min="0" value={db.rate} onChange={e => setDb({ ...db, rate: +e.target.value })} /></label>
        <label>Total slots<input type="number" min={Math.max(1, ...open.map(s => s.slot))} max="200" value={db.capacity}
          onChange={e => setDb({ ...db, capacity: Math.min(200, Math.max(+e.target.value, 1, ...open.map(s => s.slot))) })} /></label>
        <button onClick={() => setDb(seed())}>Reset demo data</button>
      </>}
    </main></>
}
createRoot(document.getElementById('root')).render(<App />)
