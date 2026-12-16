import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CalendarDays,
  Plus,
  RefreshCw,
  Clock3,
  Clapperboard,
  History,
  CalendarClock,
} from 'lucide-react'
import apiClient from '../api'
import '../styles/Management.css'

type Movie = {
  id: number
  title: string
}

type Theatre = {
  id: number
  name: string
  city: string
}

type Screen = {
  id: number
  name: string
  totalSeats: number
  theatre: Theatre
}

type Show = {
  id: number
  movie: Movie
  screen: Screen
  startTime: string
  endTime: string
  ticketPrice: number
}

type ShowForm = {
  movieId: string
  screenId: string
  startTime: string
  endTime: string
  ticketPrice: string
}

type ShowFilter = 'ALL' | 'UPCOMING' | 'PAST'

const initialForm: ShowForm = {
  movieId: '',
  screenId: '',
  startTime: '',
  endTime: '',
  ticketPrice: '250',
}

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string
            detail?: string
          }
        }
      }
    ).response

    return (
      response?.data?.message ||
      response?.data?.detail ||
      'Unable to complete the request.'
    )
  }

  return 'Unable to connect to the CineBook server.'
}

function formatDate(value: string) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function getTime(value: string) {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

export default function ShowManagement() {
  const [shows, setShows] = useState<Show[]>([])
  const [movies, setMovies] = useState<Movie[]>([])
  const [screens, setScreens] = useState<Screen[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<ShowForm>(initialForm)
  const [activeFilter, setActiveFilter] = useState<ShowFilter>('ALL')
  const [currentTime, setCurrentTime] = useState(Date.now())

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [showResponse, movieResponse, screenResponse] =
        await Promise.all([
          apiClient.get<Show[]>('/v1/shows'),
          apiClient.get<Movie[]>('/v1/movies'),
          apiClient.get<Screen[]>('/v1/screens'),
        ])

      setShows(
        Array.isArray(showResponse.data) ? showResponse.data : [],
      )

      setMovies(
        Array.isArray(movieResponse.data) ? movieResponse.data : [],
      )

      setScreens(
        Array.isArray(screenResponse.data) ? screenResponse.data : [],
      )
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchData()

    const handleRefresh = () => {
      void fetchData()
    }

    window.addEventListener('cinebook-management-refresh', handleRefresh)

    return () => {
      window.removeEventListener(
        'cinebook-management-refresh',
        handleRefresh,
      )
    }
  }, [fetchData])

  // Keep time-based show categories accurate while the page remains open.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now())
    }, 60000)

    return () => window.clearInterval(interval)
  }, [])

  const upcomingShows = useMemo(() => {
    return shows
      .filter((show) => getTime(show.startTime) > currentTime)
      .sort((a, b) => getTime(a.startTime) - getTime(b.startTime))
  }, [shows, currentTime])

  const pastShows = useMemo(() => {
    return shows
      .filter((show) => getTime(show.endTime) < currentTime)
      .sort((a, b) => getTime(b.startTime) - getTime(a.startTime))
  }, [shows, currentTime])

  const allShows = useMemo(() => {
    return [...shows].sort(
      (a, b) => getTime(a.startTime) - getTime(b.startTime),
    )
  }, [shows])

  const displayedShows =
    activeFilter === 'UPCOMING'
      ? upcomingShows
      : activeFilter === 'PAST'
        ? pastShows
        : allShows

  function updateField<K extends keyof ShowForm>(
    key: K,
    value: ShowForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  function openCreate() {
    setError('')
    setForm({ ...initialForm })
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) return

    setError('')

    if (!form.movieId || !form.screenId) {
      setError('Please select both a movie and a screen.')
      return
    }

    const start = new Date(form.startTime)
    const end = new Date(form.endTime)
    const price = Number(form.ticketPrice)

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      setError('Please enter valid show dates and times.')
      return
    }

    if (end <= start) {
      setError('Show end time must be after its start time.')
      return
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError('Ticket price must be greater than zero.')
      return
    }

    setSaving(true)

    try {
      await apiClient.post('/v1/shows', {
        movieId: Number(form.movieId),
        screenId: Number(form.screenId),
        startTime: form.startTime,
        endTime: form.endTime,
        ticketPrice: price,
      })

      setModalOpen(false)
      setForm({ ...initialForm })
      setCurrentTime(Date.now())

      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const filterOptions: {
    id: ShowFilter
    label: string
    count: number
    icon: typeof CalendarDays
  }[] = [
    {
      id: 'ALL',
      label: 'All Shows',
      count: shows.length,
      icon: CalendarDays,
    },
    {
      id: 'UPCOMING',
      label: 'Upcoming',
      count: upcomingShows.length,
      icon: CalendarClock,
    },
    {
      id: 'PAST',
      label: 'Past',
      count: pastShows.length,
      icon: History,
    },
  ]

  return (
    <section className="admin-panel management-panel">
      <div className="management-heading">
        <div>
          <span className="admin-eyebrow">SCHEDULE CONTROL</span>
          <h3>Show management</h3>
          <p>Schedule screenings and manage the cinema timetable.</p>
        </div>

        <button
          type="button"
          className="management-primary"
          onClick={openCreate}
        >
          <Plus size={17} />
          Schedule show
        </button>
      </div>

      {error && <div className="management-error">{error}</div>}

      <div className="management-toolbar">
        <span>{shows.length} scheduled shows</span>

        <button
          type="button"
          onClick={() => void fetchData()}
          disabled={loading}
        >
          <RefreshCw
            size={15}
            className={loading ? 'admin-spinning' : ''}
          />
          Refresh
        </button>
      </div>

      <div className="admin-filter-tabs management-show-filters">
        {filterOptions.map((option) => {
          const Icon = option.icon

          return (
            <button
              type="button"
              key={option.id}
              className={activeFilter === option.id ? 'active' : ''}
              onClick={() => setActiveFilter(option.id)}
            >
              <Icon size={15} />
              {option.label}
              <span>({option.count})</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="management-empty">
          <RefreshCw className="admin-spinning" />
          Loading shows...
        </div>
      ) : displayedShows.length === 0 ? (
        <div className="management-empty">
          {activeFilter === 'UPCOMING' ? (
            <>
              <CalendarClock size={30} />
              No upcoming shows scheduled.
            </>
          ) : activeFilter === 'PAST' ? (
            <>
              <History size={30} />
              No past shows found.
            </>
          ) : (
            <>
              <CalendarDays size={30} />
              No shows scheduled yet.
            </>
          )}
        </div>
      ) : (
        <div className="management-show-list">
          {displayedShows.map((show) => (
            <article className="management-show-card" key={show.id}>
              <div className="management-show-icon">
                <Clapperboard size={22} />
              </div>

              <div className="management-show-info">
                <h4>
                  {show.movie?.title || 'Movie unavailable'}
                </h4>

                <p>
                  {show.screen?.theatre?.name || 'Theatre'} ·{' '}
                  {show.screen?.name || 'Screen'}
                  {show.screen?.theatre?.city
                    ? ` · ${show.screen.theatre.city}`
                    : ''}
                </p>

                <div className="management-show-time">
                  <Clock3 size={14} />
                  {formatDate(show.startTime)}
                  <span>to</span>
                  {formatDate(show.endTime)}
                </div>
              </div>

              <div className="management-show-price">
                <small>SHOW #{show.id}</small>
                <strong>{formatCurrency(show.ticketPrice)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="management-modal-backdrop">
          <form
            className="management-modal"
            onSubmit={handleSubmit}
          >
            <div className="management-modal-heading">
              <div>
                <span className="admin-eyebrow">NEW SCREENING</span>
                <h3>Schedule a show</h3>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <div className="management-form-grid">
              <label className="management-wide">
                Movie *
                <select
                  required
                  value={form.movieId}
                  onChange={(event) =>
                    updateField('movieId', event.target.value)
                  }
                >
                  <option value="">Select movie</option>

                  {movies.map((movie) => (
                    <option key={movie.id} value={movie.id}>
                      {movie.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="management-wide">
                Screen *
                <select
                  required
                  value={form.screenId}
                  onChange={(event) =>
                    updateField('screenId', event.target.value)
                  }
                >
                  <option value="">Select screen</option>

                  {screens.map((screen) => (
                    <option key={screen.id} value={screen.id}>
                      {screen.theatre?.name || 'Theatre'} —{' '}
                      {screen.name} ({screen.totalSeats} seats)
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Start date & time *
                <input
                  required
                  type="datetime-local"
                  value={form.startTime}
                  onChange={(event) =>
                    updateField('startTime', event.target.value)
                  }
                />
              </label>

              <label>
                End date & time *
                <input
                  required
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(event) =>
                    updateField('endTime', event.target.value)
                  }
                />
              </label>

              <label className="management-wide">
                Ticket price (₹) *
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.ticketPrice}
                  onChange={(event) =>
                    updateField('ticketPrice', event.target.value)
                  }
                />
              </label>
            </div>

            <p className="management-hint">
              Seat inventory will be generated automatically from the
              selected screen. Overlapping shows on the same screen are
              rejected by the backend.
            </p>

            {error && <div className="management-error">{error}</div>}

            <div className="management-modal-actions">
              <button
                type="button"
                className="management-secondary"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="management-primary"
                disabled={
                  saving ||
                  movies.length === 0 ||
                  screens.length === 0
                }
              >
                {saving ? 'Scheduling...' : 'Create show'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}