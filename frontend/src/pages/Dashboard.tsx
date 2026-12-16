
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Film,
  LayoutDashboard,
  LogOut,
  MapPin,
  Ticket,
  UserRound,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import type { AuthSession } from '../components/AuthModal'
import '../styles/Dashboard.css'

type Booking = {
  bookingId: number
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
  status: 'CONFIRMED' | 'CANCELLED' | string
  bookingTime: string
}

type DashboardProps = {
  session: AuthSession
  onBack: () => void
  onLogout: () => void
}

type DashboardTab = 'overview' | 'tickets' | 'profile'

function formatDate(value: string, includeTime = false) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime
      ? { hour: 'numeric', minute: '2-digit' }
      : {}),
  })
}

function formatTime(value: string) {
  if (!value) return 'Time unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Time unavailable'

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function Dashboard({
  session,
  onBack,
  onLogout,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/v1/bookings/my', {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
      })

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Unable to load your bookings. Please try again.',
        )
      }

      const data: Booking[] = await response.json()

      if (!Array.isArray(data)) {
        throw new Error('Unexpected booking response from the server.')
      }

      setBookings(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.',
      )
    } finally {
      setLoading(false)
    }
  }, [session.token])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  const confirmedBookings = useMemo(
    () => bookings.filter((booking) => booking.status === 'CONFIRMED'),
    [bookings],
  )

  const cancelledBookings = useMemo(
    () => bookings.filter((booking) => booking.status === 'CANCELLED'),
    [bookings],
  )

  const totalSpent = useMemo(
    () =>
      bookings
        .filter((booking) => booking.status === 'CONFIRMED')
        .reduce((total, booking) => total + Number(booking.totalAmount), 0),
    [bookings],
  )

  const handleCancelBooking = async () => {
    if (!selectedBooking) return

    try {
      setCancelling(true)
      setCancelError('')

      const response = await fetch(
        `/api/v1/bookings/${selectedBooking.bookingId}`,
        {
          method: 'DELETE',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${session.token}`,
          },
        },
      )

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          result?.message || 'Unable to cancel this booking.',
        )
      }

      setSelectedBooking(null)
      setSuccessMessage('Your booking has been cancelled successfully.')
      await fetchBookings()
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Cancellation failed.',
      )
    } finally {
      setCancelling(false)
    }
  }

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
    { id: 'tickets' as const, label: 'My Tickets', icon: Ticket },
    { id: 'profile' as const, label: 'Profile', icon: UserRound },
  ]

  return (
    <div className="dashboard-shell">
      <header className="dashboard-topbar">
        <button className="dashboard-back" onClick={onBack} type="button">
          <ArrowLeft size={17} />
          <span>Back to CineBook</span>
        </button>

        <div className="dashboard-brand">
          <span className="dashboard-brand-icon">
            <Film size={19} />
          </span>
          cine<span>book</span>
          <small>MY ACCOUNT</small>
        </div>

        <button className="dashboard-logout" onClick={onLogout} type="button">
          <LogOut size={16} />
          <span>Log out</span>
        </button>
      </header>

      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <div className="dashboard-user-card">
            <div className="dashboard-avatar">
              {session.name?.charAt(0).toUpperCase() || 'C'}
            </div>
            <div className="dashboard-user-info">
              <strong>{session.name}</strong>
              <span>{session.email}</span>
            </div>
            <span className="customer-badge">CUSTOMER</span>
          </div>

          <div className="dashboard-nav-label">YOUR ACCOUNT</div>

          <nav className="dashboard-nav">
            {tabs.map((tab) => {
              const Icon = tab.icon

              return (
                <button
                  key={tab.id}
                  className={`dashboard-nav-item ${
                    activeTab === tab.id ? 'active' : ''
                  }`}
                  onClick={() => {
                    setActiveTab(tab.id)
                    setSuccessMessage('')
                  }}
                  type="button"
                >
                  <Icon size={18} />
                  {tab.label}
                  {tab.id === 'tickets' && bookings.length > 0 && (
                    <span className="nav-count">{bookings.length}</span>
                  )}
                </button>
              )
            })}
          </nav>

          <div className="dashboard-sidebar-footer">
            <span className="sidebar-footer-icon">
              <Film size={17} />
            </span>
            <div>
              <strong>Made for movie lovers.</strong>
              <span>Your cinema, reimagined.</span>
            </div>
          </div>
        </aside>

        <main className="dashboard-main">
          <div className="dashboard-heading">
            <div>
              <div className="dashboard-eyebrow">CINEBOOK / MY ACCOUNT</div>
              <h1>
                {activeTab === 'overview' && 'Welcome back.'}
                {activeTab === 'tickets' && 'Your tickets.'}
                {activeTab === 'profile' && 'Your profile.'}
              </h1>
              <p>
                {activeTab === 'overview' &&
                  'Your movie nights, all in one place.'}
                {activeTab === 'tickets' &&
                  'All your bookings, right where you need them.'}
                {activeTab === 'profile' &&
                  'Your account information and details.'}
              </p>
            </div>

            <button
              className="dashboard-refresh"
              onClick={fetchBookings}
              disabled={loading}
              type="button"
              title="Refresh bookings"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              Refresh
            </button>
          </div>

          {successMessage && (
            <div className="dashboard-success">
              <CheckCircle2 size={17} />
              {successMessage}
              <button
                onClick={() => setSuccessMessage('')}
                type="button"
                aria-label="Dismiss message"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {error && (
            <div className="dashboard-error">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button onClick={fetchBookings} type="button">
                Retry
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              <section className="dashboard-stats">
                <div className="dashboard-stat-card">
                  <span className="stat-icon pink"><Ticket size={19} /></span>
                  <span className="stat-label">TOTAL BOOKINGS</span>
                  <strong>{loading ? '—' : bookings.length}</strong>
                  <small>Across your account</small>
                </div>

                <div className="dashboard-stat-card">
                  <span className="stat-icon green"><CheckCircle2 size={19} /></span>
                  <span className="stat-label">CONFIRMED</span>
                  <strong>{loading ? '—' : confirmedBookings.length}</strong>
                  <small>Active bookings</small>
                </div>

                <div className="dashboard-stat-card">
                  <span className="stat-icon purple"><CalendarDays size={19} /></span>
                  <span className="stat-label">CANCELLED</span>
                  <strong>{loading ? '—' : cancelledBookings.length}</strong>
                  <small>Kept in your history</small>
                </div>

                <div className="dashboard-stat-card">
                  <span className="stat-icon amber"><Ticket size={19} /></span>
                  <span className="stat-label">CONFIRMED VALUE</span>
                  <strong>{loading ? '—' : `₹${totalSpent.toLocaleString('en-IN')}`}</strong>
                  <small>Confirmed bookings only</small>
                </div>
              </section>

              <section className="dashboard-content-card">
                <div className="dashboard-section-heading">
                  <div>
                    <span className="dashboard-eyebrow">YOUR ACTIVITY</span>
                    <h2>Recent bookings</h2>
                  </div>
                  <button
                    className="text-action"
                    onClick={() => setActiveTab('tickets')}
                    type="button"
                  >
                    View all <ArrowLeft size={14} />
                  </button>
                </div>

                {loading ? (
                  <div className="dashboard-loading">Loading your bookings...</div>
                ) : bookings.length === 0 ? (
                  <EmptyBookings onBrowse={onBack} />
                ) : (
                  <div className="recent-bookings-list">
                    {[...bookings]
                      .sort(
                        (a, b) =>
                          new Date(b.bookingTime).getTime() -
                          new Date(a.bookingTime).getTime(),
                      )
                      .slice(0, 3)
                      .map((booking) => (
                        <BookingRow
                          key={booking.bookingId}
                          booking={booking}
                          onView={() => setActiveTab('tickets')}
                        />
                      ))}
                  </div>
                )}
              </section>

              <div className="dashboard-tip">
                <span><Film size={20} /></span>
                <div>
                  <strong>Your next movie night is waiting.</strong>
                  <p>Explore the latest films and find your perfect seat.</p>
                </div>
                <button onClick={onBack} type="button">
                  Explore movies <ArrowLeft size={15} />
                </button>
              </div>
            </>
          )}

          {activeTab === 'tickets' && (
            <section className="tickets-section">
              <div className="tickets-summary">
                <span>{bookings.length} booking{bookings.length === 1 ? '' : 's'} found</span>
                <span>Confirmed and cancelled tickets</span>
              </div>

              {loading ? (
                <div className="dashboard-loading">Loading your tickets...</div>
              ) : bookings.length === 0 ? (
                <EmptyBookings onBrowse={onBack} />
              ) : (
                <div className="digital-ticket-list">
                  {[...bookings]
                    .sort(
                      (a, b) =>
                        new Date(b.bookingTime).getTime() -
                        new Date(a.bookingTime).getTime(),
                    )
                    .map((booking) => (
                      <DigitalTicket
                        key={booking.bookingId}
                        booking={booking}
                        onCancel={() => {
                          setCancelError('')
                          setSelectedBooking(booking)
                        }}
                      />
                    ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="profile-section">
              <div className="profile-card">
                <div className="profile-card-heading">
                  <div className="profile-avatar-large">
                    {session.name?.charAt(0).toUpperCase() || 'C'}
                  </div>
                  <div>
                    <span className="dashboard-eyebrow">CUSTOMER ACCOUNT</span>
                    <h2>{session.name}</h2>
                    <p>Your CineBook membership</p>
                  </div>
                </div>

                <div className="profile-details">
                  <div>
                    <span>FULL NAME</span>
                    <strong>{session.name}</strong>
                  </div>
                  <div>
                    <span>EMAIL ADDRESS</span>
                    <strong>{session.email}</strong>
                  </div>
                  <div>
                    <span>ACCOUNT TYPE</span>
                    <strong>Customer</strong>
                  </div>
                  <div>
                    <span>ACCOUNT STATUS</span>
                    <strong className="profile-active">
                      <CheckCircle2 size={15} /> Signed in
                    </strong>
                  </div>
                </div>

                <div className="profile-note">
                  <AlertCircle size={17} />
                  Profile editing is not currently available. Your account
                  information is displayed as registered.
                </div>

                <button
                  className="profile-logout"
                  onClick={onLogout}
                  type="button"
                >
                  <LogOut size={16} /> Log out of CineBook
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {selectedBooking && (
        <div
          className="cancel-modal-backdrop"
          onClick={() => !cancelling && setSelectedBooking(null)}
        >
          <div
            className="cancel-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="cancel-modal-close"
              onClick={() => setSelectedBooking(null)}
              disabled={cancelling}
              type="button"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="cancel-modal-icon">
              <AlertCircle size={25} />
            </div>
            <span className="dashboard-eyebrow">BOOKING #{selectedBooking.bookingId}</span>
            <h2 id="cancel-title">Cancel this booking?</h2>
            <p>
              You're about to cancel your booking for{' '}
              <strong>{selectedBooking.movieTitle}</strong>, with seats{' '}
              <strong>{selectedBooking.seatNumbers.join(', ')}</strong>.
            </p>
            <p className="cancel-warning">
              This action cannot be undone. The ticket will remain in your
              booking history with a cancelled status.
            </p>

            {cancelError && (
              <div className="cancel-error">{cancelError}</div>
            )}

            <div className="cancel-modal-actions">
              <button
                className="cancel-keep-button"
                onClick={() => setSelectedBooking(null)}
                disabled={cancelling}
                type="button"
              >
                Keep booking
              </button>
              <button
                className="cancel-confirm-button"
                onClick={handleCancelBooking}
                disabled={cancelling}
                type="button"
              >
                {cancelling ? 'Cancelling...' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BookingRow({
  booking,
  onView,
}: {
  booking: Booking
  onView: () => void
}) {
  return (
    <button className="recent-booking-row" onClick={onView} type="button">
      <div className="recent-booking-poster">
        {booking.posterUrl ? (
          <img src={booking.posterUrl} alt="" />
        ) : (
          <Film size={20} />
        )}
      </div>
      <div className="recent-booking-info">
        <strong>{booking.movieTitle}</strong>
        <span>Booking #{booking.bookingId} · {booking.seatNumbers.join(', ')}</span>
        <small>{formatDate(booking.bookingTime)}</small>
      </div>
      <div className="recent-booking-right">
        <strong>₹{Number(booking.totalAmount).toLocaleString('en-IN')}</strong>
        <StatusBadge status={booking.status} />
      </div>
    </button>
  )
}

function DigitalTicket({
  booking,
  onCancel,
}: {
  booking: Booking
  onCancel: () => void
}) {
  const confirmed = booking.status === 'CONFIRMED'

  return (
    <article className={`digital-ticket ${!confirmed ? 'ticket-cancelled' : ''}`}>
      <div className="digital-ticket-main">
        <div className="digital-ticket-poster">
          {booking.posterUrl ? (
            <img src={booking.posterUrl} alt={`${booking.movieTitle} poster`} />
          ) : (
            <Film size={30} />
          )}
          <span className="ticket-poster-overlay" />
        </div>

        <div className="digital-ticket-details">
          <div className="digital-ticket-topline">
            <span className="ticket-id">CINEBOOK · #{booking.bookingId}</span>
            <StatusBadge status={booking.status} />
          </div>

          <h2>{booking.movieTitle}</h2>
          <div className="ticket-movie-meta">
            <span>{booking.language}</span>
            <span>·</span>
            <span>{booking.durationMinutes} min</span>
          </div>

          <div className="ticket-information-grid">
            <div>
              <span><CalendarDays size={13} /> SHOW DATE</span>
              <strong>{formatDate(booking.showStartTime)}</strong>
            </div>
            <div>
              <span><Clock3 size={13} /> SHOW TIME</span>
              <strong>{formatTime(booking.showStartTime)}</strong>
            </div>
            <div>
              <span><MapPin size={13} /> THEATRE</span>
              <strong>{booking.theatreName}</strong>
              <small>{booking.theatreCity}</small>
            </div>
            <div>
              <span><Film size={13} /> SCREEN</span>
              <strong>{booking.screenName}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="digital-ticket-stub">
        <div className="ticket-stub-top">
          <div>
            <span>YOUR SEATS</span>
            <strong>{booking.seatNumbers.join(', ')}</strong>
          </div>
          <div>
            <span>TOTAL AMOUNT</span>
            <strong>₹{Number(booking.totalAmount).toLocaleString('en-IN')}</strong>
          </div>
        </div>

        <div className="ticket-stub-bottom">
          <div>
            <span>BOOKED ON</span>
            <strong>{formatDate(booking.bookingTime, true)}</strong>
          </div>
          <div>
            <span>BOOKING REFERENCE</span>
            <strong>CB-{String(booking.bookingId).padStart(6, '0')}</strong>
          </div>
        </div>

        {booking.theatreAddress && (
          <div className="ticket-address">
            <MapPin size={13} /> {booking.theatreAddress}
          </div>
        )}

        {confirmed && (
          <button className="ticket-cancel-button" onClick={onCancel} type="button">
            Cancel booking
          </button>
        )}

        {!confirmed && (
          <div className="cancelled-ticket-note">
            <AlertCircle size={15} /> This booking has been cancelled. It remains
            in your booking history.
          </div>
        )}
      </div>
    </article>
  )
}

function StatusBadge({ status }: { status: string }) {
  const confirmed = status === 'CONFIRMED'

  return (
    <span className={`ticket-status-badge ${confirmed ? 'confirmed' : 'cancelled'}`}>
      {confirmed ? <CheckCircle2 size={13} /> : <X size={13} />}
      {status}
    </span>
  )
}

function EmptyBookings({ onBrowse }: { onBrowse: () => void }) {
  return (
    <div className="dashboard-empty">
      <span><Ticket size={28} /></span>
      <h3>No bookings yet</h3>
      <p>Your movie tickets will appear here once you book your first show.</p>
      <button onClick={onBrowse} type="button">
        Explore movies <ArrowLeft size={15} />
      </button>
    </div>
  )
}

export default Dashboard
