
import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  LoaderCircle,
  ArrowRight,
} from 'lucide-react'
import apiClient from '../api'
import '../styles/Showtimes.css'

export type ApiShow = {
  id: number
  startTime: string
  endTime: string
  ticketPrice: number
  movie: {
    id: number
    title: string
  }
  screen: {
    id: number
    name: string
    theatre: {
      name: string
      city: string
    }
  }
}

type ShowtimesProps = {
  movieId: number
  onSelectShow: (show: ApiShow) => void
}

type DateOption = {
  key: string
  date: Date
  label: string
  day: string
}

function getLocalDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatShowTime(value: string) {
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function createDateOptions(): DateOption[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() + index)

    return {
      key: getLocalDateKey(date),
      date,
      label: date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      }),
      day:
        index === 0
          ? 'Today'
          : index === 1
            ? 'Tomorrow'
            : date.toLocaleDateString('en-IN', { weekday: 'short' }),
    }
  })
}

function Showtimes({ movieId, onSelectShow }: ShowtimesProps) {
  const [shows, setShows] = useState<ApiShow[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const dateOptions = useMemo(() => createDateOptions(), [])

  useEffect(() => {
    let active = true

    async function fetchShows() {
      try {
        setLoading(true)
        setError('')

        const response = await apiClient.get<ApiShow[]>('/v1/shows')

        if (!Array.isArray(response.data)) {
          throw new Error('Unexpected response from the shows API.')
        }

        const now = new Date()

        const upcomingShows = response.data
          .filter(
            (show) =>
              show.movie?.id === movieId &&
              new Date(show.startTime) > now,
          )
          .sort(
            (a, b) =>
              new Date(a.startTime).getTime() -
              new Date(b.startTime).getTime(),
          )

        if (active) {
          setShows(upcomingShows)
        }
      } catch {
        if (active) {
          setError('Unable to load showtimes. Please try again.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchShows()

    return () => {
      active = false
    }
  }, [movieId])

  useEffect(() => {
    if (loading) return

    const availableDates = new Set(
      shows.map((show) => show.startTime.slice(0, 10)),
    )

    setSelectedDate((current) => {
      if (current && availableDates.has(current)) {
        return current
      }

      return (
        dateOptions.find((option) => availableDates.has(option.key))?.key ??
        dateOptions[0].key
      )
    })
  }, [shows, dateOptions, loading])

  const selectedDateShows = shows.filter(
    (show) => show.startTime.slice(0, 10) === selectedDate,
  )

  const groupedShows = selectedDateShows.reduce<
    {
      key: string
      theatreName: string
      city: string
      screenName: string
      shows: ApiShow[]
    }[]
  >((groups, show) => {
    const theatreName = show.screen.theatre.name
    const city = show.screen.theatre.city
    const screenName = show.screen.name
    const key = `${theatreName}-${screenName}`

    let group = groups.find((item) => item.key === key)

    if (!group) {
      group = {
        key,
        theatreName,
        city,
        screenName,
        shows: [],
      }
      groups.push(group)
    }

    group.shows.push(show)
    return groups
  }, [])

  return (
    <section className="showtimes-section">
      <div className="showtimes-heading">
        <div>
          <span className="showtimes-kicker">CHOOSE YOUR SHOW</span>
          <h3>Available showtimes</h3>
        </div>

        <span className="showtimes-location">
          <MapPin size={13} /> Kolkata
        </span>
      </div>

      <div className="showtimes-date-heading">
        <CalendarDays size={16} />
        <span>Select a date</span>
      </div>

      <div className="showtimes-date-strip">
        {dateOptions.map((option) => {
          const count = shows.filter(
            (show) => show.startTime.slice(0, 10) === option.key,
          ).length

          return (
            <button
              key={option.key}
              type="button"
              className={`showtimes-date-button ${
                selectedDate === option.key ? 'active' : ''
              }`}
              onClick={() => setSelectedDate(option.key)}
              disabled={loading}
            >
              <span className="showtimes-date-day">{option.day}</span>
              <strong>{option.label}</strong>
              <span className="showtimes-date-count">
                {count > 0 ? `${count} ${count === 1 ? 'show' : 'shows'}` : 'No shows'}
              </span>
            </button>
          )
        })}
      </div>

      {loading && (
        <div className="showtimes-message">
          <LoaderCircle size={19} className="showtimes-spinner" />
          Loading showtimes...
        </div>
      )}

      {error && (
        <div className="showtimes-message showtimes-error">
          {error}
        </div>
      )}

      {!loading && !error && selectedDateShows.length === 0 && (
        <div className="showtimes-message showtimes-empty">
          No upcoming shows are available on this date. Please select another date.
        </div>
      )}

      {!loading && !error && selectedDateShows.length > 0 && (
        <div className="showtimes-groups">
          {groupedShows.map((group) => (
            <div className="showtimes-theatre-group" key={group.key}>
              <div className="showtimes-theatre-heading">
                <div>
                  <h4>{group.theatreName}</h4>
                  <span>
                    {group.city} <span className="showtimes-dot">·</span>{' '}
                    {group.screenName}
                  </span>
                </div>
              </div>

              <div className="showtimes-list">
                {group.shows.map((show) => (
                  <article className="showtime-card" key={show.id}>
                    <div className="showtime-details">
                      <div className="showtime-time">
                        <Clock3 size={15} />
                        {formatShowTime(show.startTime)}
                      </div>
                    </div>

                    <div className="showtime-booking">
                      <span className="showtime-price">
                        ₹{Number(show.ticketPrice).toFixed(0)}
                      </span>

                      <button
                        type="button"
                        className="showtime-select-button"
                        onClick={() => onSelectShow(show)}
                      >
                        Select <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="showtimes-note">
        <Ticket size={14} />
        Select a show to continue to seat selection.
      </div>
    </section>
  )
}

export default Showtimes
