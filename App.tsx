import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, Clock3,
  Moon, Plus, Sun, Trash2, X, BookOpen, BriefcaseBusiness, UserRound, CalendarCheck,
} from 'lucide-react'

type Category = 'School' | 'Werk' | 'Persoonlijk'
type EventItem = { id: string; title: string; date: string; start: string; end: string; category: Category; note: string }
type Theme = 'light' | 'dark'

const STORAGE_KEY = 'myweek-events-v1'
const THEME_KEY = 'myweek-theme-v1'
const categories: Category[] = ['School', 'Werk', 'Persoonlijk']
const categoryClass: Record<Category, string> = { School: 'school', Werk: 'work', Persoonlijk: 'personal' }
const categoryIcon = { School: BookOpen, Werk: BriefcaseBusiness, Persoonlijk: UserRound }

function dateKey(date: Date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 10)
}
function mondayOf(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return d
}
function addDays(date: Date, count: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + count)
  return d
}
function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('nl-BE', { month: 'long', year: 'numeric' }).format(date)
}
function formatShort(date: Date) {
  return new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric' }).format(date)
}
function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}
function loadEvents(): EventItem[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value ? JSON.parse(value) as EventItem[] : []
  } catch { return [] }
}

export default function App() {
  const [events, setEvents] = useState<EventItem[]>(loadEvents)
  const [week, setWeek] = useState(() => mondayOf(new Date()))
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem(THEME_KEY) as Theme) || 'light')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()))
  const [filter, setFilter] = useState<'Alles' | Category>('Alles')
  const [form, setForm] = useState({ title: '', date: dateKey(new Date()), start: '09:00', end: '10:00', category: 'School' as Category, note: '' })

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)) }, [events])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week])
  const visibleEvents = useMemo(() => events
    .filter(e => days.some(d => dateKey(d) === e.date))
    .filter(e => filter === 'Alles' || e.category === filter)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)), [events, days, filter])
  const todayKey = dateKey(new Date())
  const weekEnd = addDays(week, 6)
  const weekLabel = `${week.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })} – ${weekEnd.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' })}`

  function openAdd(date = selectedDate) {
    setSelectedDate(date)
    setForm({ title: '', date, start: '09:00', end: '10:00', category: 'School', note: '' })
    setModalOpen(true)
  }
  function saveEvent(e: FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || form.end <= form.start) return
    setEvents(prev => [...prev, { ...form, title: form.title.trim(), id: createId() }])
    setModalOpen(false)
  }
  function removeEvent(id: string) {
    setEvents(prev => prev.filter(event => event.id !== id))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="./" aria-label="MyWeek startpagina">
          <span className="brand-mark"><CalendarCheck size={21} /></span>
          <span>MyWeek</span>
        </a>
        <div className="top-actions">
          <span className="saved-indicator"><span className="saved-dot" /> Automatisch opgeslagen</span>
          <button className="icon-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Wissel thema">
            {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
          </button>
        </div>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">JOUW OVERZICHT</p>
          <h1>Plan je week. <span>Op jouw manier.</span></h1>
          <p className="subtitle">Alles voor school, werk en je vrije tijd op één plek.</p>
        </div>
        <button className="primary-button add-main" onClick={() => openAdd(todayKey)}><Plus size={18} /> Moment toevoegen</button>
      </section>

      <section className="planner-card">
        <div className="planner-toolbar">
          <div className="week-heading">
            <div className="calendar-tile"><CalendarDays size={21} /></div>
            <div><h2>Mijn week</h2><p>{formatMonth(week)}</p></div>
          </div>
          <div className="week-controls">
            <span className="week-range">{weekLabel}</span>
            <button className="icon-button small" aria-label="Vorige week" onClick={() => setWeek(addDays(week, -7))}><ArrowLeft size={17} /></button>
            <button className="icon-button small" aria-label="Volgende week" onClick={() => setWeek(addDays(week, 7))}><ArrowRight size={17} /></button>
            <button className="today-button" onClick={() => setWeek(mondayOf(new Date()))}>Vandaag</button>
          </div>
        </div>

        <div className="filter-row">
          <div className="filters">
            {(['Alles', ...categories] as const).map(item => (
              <button key={item} className={`filter-chip ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>
          <span className="event-count">{visibleEvents.length} {visibleEvents.length === 1 ? 'moment' : 'momenten'}</span>
        </div>

        <div className="week-grid">
          {days.map(day => {
            const key = dateKey(day)
            const dayEvents = visibleEvents.filter(event => event.date === key)
            const isToday = key === todayKey
            return (
              <section className={`day-column ${isToday ? 'is-today' : ''}`} key={key}>
                <button className="day-header" onClick={() => openAdd(key)}>
                  <span className="day-name">{formatShort(day).split(' ')[0]}</span>
                  <span className="day-number">{day.getDate()}</span>
                  {isToday && <span className="today-label">Vandaag</span>}
                </button>
                <div className="day-content">
                  {dayEvents.length === 0 ? (
                    <button className="empty-day" onClick={() => openAdd(key)}><Plus size={15} /><span>Toevoegen</span></button>
                  ) : dayEvents.map(event => {
                    const Icon = categoryIcon[event.category]
                    return (
                      <article className={`event-card ${categoryClass[event.category]}`} key={event.id}>
                        <div className="event-top"><span className="event-time"><Clock3 size={12} />{event.start}</span>
                          <button className="delete-event" onClick={() => removeEvent(event.id)} aria-label={`${event.title} verwijderen`}><Trash2 size={13} /></button>
                        </div>
                        <strong>{event.title}</strong>
                        <span className="event-category"><Icon size={12} />{event.category}</span>
                        {event.note && <p className="event-note">{event.note}</p>}
                        <span className="event-end">tot {event.end}</span>
                      </article>
                    )
                  })}
                  <button className="add-day" onClick={() => openAdd(key)}><Plus size={14} /> Nieuw</button>
                </div>
              </section>
            )
          })}
        </div>
        <div className="planner-footer"><span><span className="legend-dot school-dot" /> School</span><span><span className="legend-dot work-dot" /> Werk</span><span><span className="legend-dot personal-dot" /> Persoonlijk</span><span className="footer-hint">Tip: klik op een dag om iets toe te voegen.</span></div>
      </section>

      <footer className="page-footer">MyWeek <span>·</span> Een beetje meer overzicht, elke week opnieuw.</footer>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <form className="event-modal" onSubmit={saveEvent}>
            <div className="modal-heading"><div><p className="eyebrow">NIEUW MOMENT</p><h2>Wat staat er op de planning?</h2></div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)} aria-label="Sluiten"><X size={19} /></button></div>
            <label className="field-label">Naam van het moment<input autoFocus required maxLength={70} placeholder="Bijv. Wiskunde leren" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
            <label className="field-label">Datum<input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
            <div className="time-fields">
              <label className="field-label">Begint om<input required type="time" value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} /></label>
              <label className="field-label">Eindigt om<input required type="time" value={form.end} onChange={e => setForm({ ...form, end: e.target.value })} /></label>
            </div>
            <label className="field-label">Categorie<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>
              {categories.map(category => <option key={category}>{category}</option>)}
            </select></label>
            <label className="field-label">Notitie <span className="optional">(optioneel)</span><textarea rows={2} maxLength={140} placeholder="Extra informatie..." value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
            {form.end <= form.start && <p className="validation">Het einduur moet na het beginuur liggen.</p>}
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Annuleren</button>
              <button className="primary-button" type="submit" disabled={!form.title.trim() || form.end <= form.start}><Check size={17} /> Opslaan</button></div>
          </form>
        </div>
      )}
    </main>
  )
}
