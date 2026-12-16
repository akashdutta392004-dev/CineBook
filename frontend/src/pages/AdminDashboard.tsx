
import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clapperboard,
  Clock3,
  Film,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Ticket,
  Users,
  Building2,
  XCircle,
} from 'lucide-react'
import type { AuthSession } from '../components/AuthModal'
import apiClient from '../api'
import '../styles/AdminDashboard.css'
import MovieManagement from './MovieManagement'
import ShowManagement from './ShowManagement'
import TheatreManagement from './TheatreManagement'

type AdminDashboardProps = {
  session: AuthSession
  onLogout: () => void
}

type DashboardStats = {
  totalMovies: number
  totalTheatres: number
  totalScreens: number
  totalShows: number
  totalBookings: number
  confirmedBookings: number
  cancelledBookings: number
  totalRevenue: number
}

type AdminBooking = {
  bookingId: number
  customerName: string
  customerEmail: string
  showId: number
  movieTitle: string
  posterUrl: string | null
  language: string
  durationMinutes: number
  showStartTime: string
  showEndTime: string
  theatreName: string
  theatreCity: string
  theatreAddress: string
  screenName: string
  seatNumbers: string[]
  totalAmount: number
  status: string
  bookingTime: string
}

type Section = 'overview' | 'bookings' | 'movies' | 'shows' | 'theatres'
type BookingFilter = 'ALL' | 'CONFIRMED' | 'CANCELLED'

const emptyStats: DashboardStats = {
  totalMovies: 0,
  totalTheatres: 0,
  totalScreens: 0,
  totalShows: 0,
  totalBookings: 0,
  confirmedBookings: 0,
  cancelledBookings: 0,
  totalRevenue: 0,
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0)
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

function getErrorMessage(error: unknown) {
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
      'Unable to load admin data. Please try again.'
    )
  }

  return 'Unable to connect to the CineBook server.'
}

export default function AdminDashboard({
  session,
  onLogout,
}: AdminDashboardProps) {
  const [section, setSection] = useState<Section>('overview')
  const [stats, setStats] = useState<DashboardStats>(emptyStats)
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('ALL')
  const [loadingStats, setLoadingStats] = useState(true)
  const [loadingBookings, setLoadingBookings] = useState(false)
  const [error, setError] = useState('')

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true)

      const response = await apiClient.get<DashboardStats>(
        '/v1/admin/dashboard/stats',
      )

      setStats(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingStats(false)
    }
  }, [])

  const fetchBookings = useCallback(async () => {
    try {
      setLoadingBookings(true)
      setError('')

      const params =
        bookingFilter === 'ALL'
          ? {}
          : { status: bookingFilter }

      const response = await apiClient.get<AdminBooking[]>(
        '/v1/admin/bookings',
        { params },
      )

      setBookings(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingBookings(false)
    }
  }, [bookingFilter])

  useEffect(() => {
    void fetchStats()
  }, [fetchStats])

  useEffect(() => {
    if (section === 'bookings') {
      void fetchBookings()
    }
  }, [section, fetchBookings])

  const refreshCurrentSection = () => {
    if (section === 'overview') {
      void fetchStats()
    } else if (section === 'bookings') {
      void fetchBookings()
    } else {
      window.dispatchEvent(new Event('cinebook-management-refresh'))
    }
  }

  const statCards = [
    {
      label: 'Total movies',
      value: stats.totalMovies,
      icon: Film,
      note: 'In catalogue',
    },
    {
      label: 'Theatres',
      value: stats.totalTheatres,
      icon: Clapperboard,
      note: 'Cinema locations',
    },
    {
      label: 'Screens',
      value: stats.totalScreens,
      icon: LayoutDashboard,
      note: 'Across theatres',
    },
    {
      label: 'Scheduled shows',
      value: stats.totalShows,
      icon: CalendarDays,
      note: 'Available showtimes',
    },
    {
      label: 'Total bookings',
      value: stats.totalBookings,
      icon: Ticket,
      note: 'All booking records',
    },
    {
      label: 'Confirmed',
      value: stats.confirmedBookings,
      icon: CheckCircle2,
      note: 'Successful bookings',
    },
    {
      label: 'Cancelled',
      value: stats.cancelledBookings,
      icon: XCircle,
      note: 'Cancelled bookings',
    },
    {
      label: formatCurrency(stats.totalRevenue),
      value: null,
      icon: Activity,
      note: 'Confirmed booking revenue',
      revenue: true,
    },
  ]

  const sectionTitles: Record<Section, string> = {
    overview: 'Overview',
    bookings: 'Booking management',
    movies: 'Movie management',
    shows: 'Show management',
    theatres: 'Theatres & Screens',
  }

  const sectionDescriptions: Record<Section, string> = {
    overview: 'Monitor your cinema platform at a glance.',
    bookings: 'Review customer reservations and booking activity.',
    movies: 'Manage your movie catalogue.',
    shows: 'Create and manage cinema show schedules.',
    theatres: 'Manage cinema locations, screens and seating layouts.',
  }

  return (
    <div className="admin-shell">

<aside className="admin-sidebar">
  <a className="admin-brand" href="/" aria-label="CineBook">
    <span className="admin-brand-icon">
      <Clapperboard size={22} />
    </span>

    <span>
      cine<span>book</span>
      <small>ADMIN CONSOLE</small>
    </span>
  </a>

  <div className="admin-profile">
    <div className="admin-avatar">
      {(session.name || 'A').charAt(0).toUpperCase()}
    </div>

    <div>
      <strong>{session.name}</strong>
      <span>Administrator</span>
    </div>
  </div>

  <div className="admin-nav-label">WORKSPACE</div>

  <nav className="admin-nav">
    <button
      type="button"
      className={section === 'overview' ? 'active' : ''}
      onClick={() => {
        setSection('overview')
        setError('')
      }}
    >
      <LayoutDashboard size={18} />
      <span>Overview</span>
    </button>

    <button
      type="button"
      className={section === 'bookings' ? 'active' : ''}
      onClick={() => {
        setSection('bookings')
        setError('')
      }}
    >
      <Ticket size={18} />
      <span>Bookings</span>
    </button>

    <button
      type="button"
      className={section === 'movies' ? 'active' : ''}
      onClick={() => {
        setSection('movies')
        setError('')
      }}
    >
      <Film size={18} />
      <span>Movies</span>
    </button>

    <button
      type="button"
      className={section === 'shows' ? 'active' : ''}
      onClick={() => {
        setSection('shows')
        setError('')
      }}
    >
      <CalendarDays size={18} />
      <span>Shows</span>
    </button>

    <button
      type="button"
      className={section === 'theatres' ? 'active' : ''}
      onClick={() => {
        setSection('theatres')
        setError('')
      }}
    >
      <Building2 size={18} />
      <span>Theatres &amp; Screens</span>
    </button>
  </nav>

  <div className="admin-sidebar-bottom">
    <button
      type="button"
      className="admin-logout"
      onClick={onLogout}
    >
      <LogOut size={17} />
      <span>Sign out</span>
    </button>
  </div>
</aside>




      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              CINEBOOK <span>/</span> ADMIN
            </div>

            <h1>{sectionTitles[section]}</h1>
            <p>{sectionDescriptions[section]}</p>
          </div>

          <button
            type="button"
            className="admin-refresh"
            onClick={refreshCurrentSection}
            disabled={loadingStats || loadingBookings}
          >
            <RefreshCw
              size={16}
              className={
                loadingStats || loadingBookings ? 'admin-spinning' : ''
              }
            />
            Refresh
          </button>
        </header>

        {error && (
          <div className="admin-error">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>
              Dismiss
            </button>
          </div>
        )}

        {section === 'overview' && (
          <>
            <section className="admin-welcome">
              <div>
                <span className="admin-eyebrow">CONTROL CENTRE</span>
                <h2>
                  Welcome back,{' '}
                  <span>{session.name.split(' ')[0]}.</span>
                </h2>
                <p>
                  Here's what's happening across your CineBook platform.
                </p>
              </div>

              <div className="admin-welcome-icon">
                <Activity size={34} />
              </div>
            </section>

            <section className="admin-stats-grid">
              {statCards.map((card) => {
                const Icon = card.icon

                return (
                  <article
                    className={`admin-stat-card ${
                      'revenue' in card && card.revenue
                        ? 'revenue-card'
                        : ''
                    }`}
                    key={card.label}
                  >
                    <div className="admin-stat-top">
                      <span>{card.label}</span>
                      <span className="admin-stat-icon">
                        <Icon size={18} />
                      </span>
                    </div>

                    <strong className="admin-stat-value">
                      {loadingStats
                        ? '—'
                        : 'revenue' in card && card.revenue
                          ? card.label
                          : card.value?.toLocaleString('en-IN')}
                    </strong>

                    <small>{card.note}</small>
                  </article>
                )
              })}
            </section>

            <section className="admin-overview-bottom">
              <article className="admin-panel admin-booking-summary">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">PERFORMANCE</span>
                    <h3>Booking summary</h3>
                  </div>
                  <Ticket size={20} />
                </div>

                <div className="admin-summary-row">
                  <span>
                    <CheckCircle2 size={16} />
                    Confirmed bookings
                  </span>
                  <strong>{stats.confirmedBookings}</strong>
                </div>

                <div className="admin-summary-track">
                  <span
                    className="confirmed-track"
                    style={{
                      width: `${
                        stats.totalBookings
                          ? (stats.confirmedBookings / stats.totalBookings) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="admin-summary-row">
                  <span>
                    <XCircle size={16} />
                    Cancelled bookings
                  </span>
                  <strong>{stats.cancelledBookings}</strong>
                </div>

                <div className="admin-summary-track">
                  <span
                    className="cancelled-track"
                    style={{
                      width: `${
                        stats.totalBookings
                          ? (stats.cancelledBookings / stats.totalBookings) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </article>

              <article className="admin-panel admin-revenue-panel">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">REVENUE</span>
                    <h3>Confirmed sales</h3>
                  </div>
                  <ArrowUpRight size={20} />
                </div>

                <strong className="admin-revenue-value">
                  {loadingStats ? '—' : formatCurrency(stats.totalRevenue)}
                </strong>

                <p>
                  Revenue calculated from confirmed bookings only.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setBookingFilter('CONFIRMED')
                    setSection('bookings')
                  }}
                >
                  View confirmed bookings <ArrowDownRight size={15} />
                </button>
              </article>
            </section>
          </>
        )}

        {section === 'bookings' && (
          <section className="admin-panel admin-bookings-panel">
            <div className="admin-panel-heading admin-bookings-heading">
              <div>
                <span className="admin-eyebrow">RESERVATION RECORDS</span>
                <h3>All bookings</h3>
                <p>Customer reservations across all scheduled shows.</p>
              </div>

              <div className="admin-booking-total">
                <Users size={17} />
                {bookings.length} records
              </div>
            </div>

            <div className="admin-filter-tabs">
              {(['ALL', 'CONFIRMED', 'CANCELLED'] as BookingFilter[]).map(
                (filter) => (
                  <button
                    type="button"
                    key={filter}
                    className={bookingFilter === filter ? 'active' : ''}
                    onClick={() => setBookingFilter(filter)}
                  >
                    {filter === 'ALL'
                      ? 'All bookings'
                      : filter.charAt(0) +
                        filter.slice(1).toLowerCase()}
                  </button>
                ),
              )}
            </div>

            {loadingBookings ? (
              <div className="admin-table-state">
                <RefreshCw size={22} className="admin-spinning" />
                Loading booking records...
              </div>
            ) : bookings.length === 0 ? (
              <div className="admin-table-state">
                <Ticket size={26} />
                No bookings found for this filter.
              </div>
            ) : (
              <div className="admin-bookings-list">
                {bookings.map((booking) => (
                  <article
                    className="admin-booking-card"
                    key={booking.bookingId}
                  >
                    <div className="admin-booking-poster">
                      {booking.posterUrl ? (
                        <img
                          src={booking.posterUrl}
                          alt={booking.movieTitle}
                        />
                      ) : (
                        <Film size={23} />
                      )}
                    </div>

                    <div className="admin-booking-info">
                      <div className="admin-booking-title-row">
                        <h4>{booking.movieTitle}</h4>
                        <span
                          className={`admin-booking-status ${
                            booking.status === 'CONFIRMED'
                              ? 'confirmed'
                              : 'cancelled'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <p className="admin-customer-line">
                        {booking.customerName} · {booking.customerEmail}
                      </p>

                      <div className="admin-booking-meta">
                        <span>
                          <CalendarDays size={14} />
                          {formatDate(booking.showStartTime)}
                        </span>

                        <span>
                          <Clapperboard size={14} />
                          {booking.theatreName} · {booking.screenName}
                        </span>

                        <span>
                          <Ticket size={14} />
                          Seats: {booking.seatNumbers?.join(', ') || '—'}
                        </span>

                        <span>
                          <Clock3 size={14} />
                          Booked {formatDate(booking.bookingTime)}
                        </span>
                      </div>
                    </div>

                    <div className="admin-booking-price">
                      <small>BOOKING #{booking.bookingId}</small>
                      <strong>{formatCurrency(booking.totalAmount)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {section === 'movies' && <MovieManagement />}

        {section === 'shows' && <ShowManagement />}

        {section === 'theatres' && <TheatreManagement />}
      </main>
    </div>
  )
}
