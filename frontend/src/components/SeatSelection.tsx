
import { useEffect, useMemo, useState } from 'react'
import {
  Armchair,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Ticket,
  AlertCircle,
  LogIn,
} from 'lucide-react'
import apiClient from '../api'
import '../styles/SeatSelection.css'

type ShowSeat = {
  showSeatId: number
  seatNumber: string
  seatType: string
  status: string
}

type BookingResponse = {
  bookingId: number
  showId: number
  movieTitle: string
  seatNumbers: string[]
  totalAmount: number
  status: string
  bookingTime: string
}

type SeatSelectionProps = {
  showId: number
  ticketPrice: number
  isAuthenticated: boolean
  onRequestLogin: () => void
  movieTitle: string
  showStartTime: string
  theatreName: string
  screenName: string
}

const LOCK_DURATION_SECONDS = 5 * 60

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = error.response as { data?: unknown }

    if (typeof response?.data === 'string') {
      return response.data
    }

    if (
      typeof response?.data === 'object' &&
      response.data !== null &&
      'message' in response.data &&
      typeof response.data.message === 'string'
    ) {
      return response.data.message
    }
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
}

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function SeatSelection({
  showId,
  ticketPrice,
  isAuthenticated,
  onRequestLogin,
  movieTitle,
  showStartTime,
  theatreName,
  screenName,
}: SeatSelectionProps) {
  const [seats, setSeats] = useState<ShowSeat[]>([])
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [locking, setLocking] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [locked, setLocked] = useState(false)
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState(LOCK_DURATION_SECONDS)
  const [error, setError] = useState('')
  const [booking, setBooking] = useState<BookingResponse | null>(null)

  async function fetchSeats() {
    try {
      setLoading(true)
      setError('')
      setSelectedSeatIds([])
      setLocked(false)
      setExpiresAt(null)

      const response = await apiClient.get<ShowSeat[]>(
        `/v1/shows/${showId}/seats`,
      )

      if (!Array.isArray(response.data)) {
        throw new Error('Unexpected response from the seat availability API.')
      }

      setSeats(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    async function loadSeats() {
      try {
        setLoading(true)
        setError('')
        setSelectedSeatIds([])
        setLocked(false)
        setExpiresAt(null)
        setBooking(null)

        const response = await apiClient.get<ShowSeat[]>(
          `/v1/shows/${showId}/seats`,
        )

        if (!Array.isArray(response.data)) {
          throw new Error('Unexpected response from the seat availability API.')
        }

        if (active) {
          setSeats(response.data)
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadSeats()

    return () => {
      active = false
    }
  }, [showId])

  // Run the countdown against the lock's recorded expiry time.
  useEffect(() => {
    if (!locked || expiresAt === null) {
      return
    }

    const updateCountdown = () => {
      const secondsLeft = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000),
      )

      setRemainingSeconds(secondsLeft)

      if (secondsLeft === 0) {
        setLocked(false)
        setExpiresAt(null)
        setSelectedSeatIds([])
        setError('Your seat lock has expired. Please select your seats again.')
        void fetchSeats()
      }
    }

    updateCountdown()

    const intervalId = window.setInterval(updateCountdown, 1000)

    return () => window.clearInterval(intervalId)
  }, [locked, expiresAt])

  const seatRows = useMemo(() => {
    const grouped = new Map<string, ShowSeat[]>()

    seats.forEach((seat) => {
      const row = seat.seatNumber.match(/^[A-Za-z]+/)?.[0] ?? ''

      if (!grouped.has(row)) {
        grouped.set(row, [])
      }

      grouped.get(row)?.push(seat)
    })

    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([row, rowSeats]) => ({
        row,
        seats: rowSeats.sort((a, b) => {
          const numberA = Number(a.seatNumber.replace(/^[A-Za-z]+/, ''))
          const numberB = Number(b.seatNumber.replace(/^[A-Za-z]+/, ''))
          return numberA - numberB
        }),
      }))
  }, [seats])

  const selectedSeats = seats.filter((seat) =>
    selectedSeatIds.includes(seat.showSeatId),
  )

  const totalAmount = selectedSeatIds.length * Number(ticketPrice)

  function toggleSeat(seat: ShowSeat) {
    if (locked || booking || seat.status !== 'AVAILABLE') {
      return
    }

    setError('')

    setSelectedSeatIds((current) => {
      if (current.includes(seat.showSeatId)) {
        return current.filter((id) => id !== seat.showSeatId)
      }

      if (current.length >= 10) {
        setError('You can select a maximum of 10 seats.')
        return current
      }

      return [...current, seat.showSeatId]
    })
  }

  async function handleLockSeats() {
    if (!isAuthenticated) {
      onRequestLogin()
      return
    }

    if (selectedSeatIds.length === 0) {
      setError('Please select at least one seat.')
      return
    }

    try {
      setLocking(true)
      setError('')

      await apiClient.post('/v1/bookings/lock', {
        showId,
        showSeatIds: selectedSeatIds,
      })

      const expiry = Date.now() + LOCK_DURATION_SECONDS * 1000

      setExpiresAt(expiry)
      setRemainingSeconds(LOCK_DURATION_SECONDS)
      setLocked(true)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLocking(false)
    }
  }

  async function handleConfirmBooking() {
    if (!locked || selectedSeatIds.length === 0) {
      return
    }

    if (expiresAt !== null && Date.now() >= expiresAt) {
      setLocked(false)
      setExpiresAt(null)
      setSelectedSeatIds([])
      setError('Your seat lock has expired. Please select your seats again.')
      await fetchSeats()
      return
    }

    try {
      setConfirming(true)
      setError('')

      const response = await apiClient.post<BookingResponse>(
        '/v1/bookings',
        {
          showId,
          showSeatIds: selectedSeatIds,
        },
      )

      setBooking(response.data)
      setLocked(false)
      setExpiresAt(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setConfirming(false)
    }
  }

  if (booking) {
    return (
      <section className="seat-selection-section">
        <div className="booking-success">
          <div className="booking-success-icon">
            <CheckCircle2 size={32} />
          </div>

          <span className="seat-section-kicker">BOOKING CONFIRMED</span>
          <h3>Your movie night is booked!</h3>
          <p>Your seats have been successfully reserved.</p>

          <div className="booking-receipt">
            <div>
              <span>Booking ID</span>
              <strong>#{booking.bookingId}</strong>
            </div>
            <div>
              <span>Movie</span>
              <strong>{booking.movieTitle || movieTitle}</strong>
            </div>
            <div>
              <span>Show</span>
              <strong>
                {new Date(showStartTime).toLocaleString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </strong>
            </div>
            <div>
              <span>Theatre</span>
              <strong>{theatreName}</strong>
            </div>
            <div>
              <span>Screen</span>
              <strong>{screenName}</strong>
            </div>
            <div>
              <span>Seats</span>
              <strong>{booking.seatNumbers.join(', ')}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{booking.status}</strong>
            </div>
            <div className="receipt-total">
              <span>Total amount</span>
              <strong>₹{Number(booking.totalAmount).toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="seat-selection-section">
      <div className="seat-section-heading">
        <div>
          <span className="seat-section-kicker">PICK YOUR PERFECT SPOT</span>
          <h3>Select your seats</h3>
          <p>Choose up to 10 seats for your movie experience.</p>
        </div>

        {locked ? (
          <div
            className="seat-countdown"
            role="timer"
            aria-label={`Time remaining ${formatCountdown(remainingSeconds)}`}
          >
            <strong className={remainingSeconds <= 60 ? 'is-urgent' : ''}>
              {formatCountdown(remainingSeconds)}
            </strong>
          </div>
        ) : (
          <button
            className="seat-refresh-button"
            onClick={fetchSeats}
            disabled={loading || locking || confirming}
            type="button"
            aria-label="Refresh seat availability"
            title="Refresh availability"
          >
            <RefreshCw size={16} />
          </button>
        )}
      </div>

      {loading && (
        <div className="seat-loading">
          <LoaderCircle className="seat-spinner" size={22} />
          Loading seat availability...
        </div>
      )}

      {error && (
        <div className="seat-error">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {!loading && !error && seats.length === 0 && (
        <div className="seat-empty">
          No seats are available for this show.
        </div>
      )}

      {!loading && seats.length > 0 && (
        <>
          <div className="cinema-screen">
            <div className="screen-curve" />
            <span>SCREEN THIS WAY</span>
          </div>

          <div className="seat-legend">
            <span><i className="legend-seat available" /> Available</span>
            <span><i className="legend-seat selected" /> Selected</span>
            <span><i className="legend-seat booked" /> Booked</span>
          </div>

          <div className="seat-map">
            {seatRows.map(({ row, seats: rowSeats }) => (
              <div className="seat-row" key={row}>
                <span className="seat-row-label">{row}</span>

                <div className="seat-row-items">
                  {rowSeats.map((seat) => {
                    const isSelected = selectedSeatIds.includes(seat.showSeatId)
                    const isAvailable = seat.status === 'AVAILABLE'

                    return (
                      <button
                        key={seat.showSeatId}
                        type="button"
                        className={[
                          'cinema-seat',
                          isSelected ? 'is-selected' : '',
                          !isAvailable ? 'is-booked' : '',
                          seat.seatType === 'PREMIUM' ? 'is-premium' : '',
                        ].filter(Boolean).join(' ')}
                        onClick={() => toggleSeat(seat)}
                        disabled={!isAvailable || locked}
                        title={`${seat.seatNumber} · ${seat.seatType} · ${seat.status}`}
                        aria-label={`${seat.seatNumber}, ${seat.status}`}
                        aria-pressed={isSelected}
                      >
                        <Armchair size={15} />
                      </button>
                    )
                  })}
                </div>

                <span className="seat-row-label">{row}</span>
              </div>
            ))}
          </div>

          <div className="seat-selection-summary">
            <div className="seat-summary-top">
              <div>
                <span className="seat-summary-label">SELECTED SEATS</span>
                <strong>
                  {selectedSeats.length > 0
                    ? selectedSeats.map((seat) => seat.seatNumber).join(', ')
                    : 'No seats selected'}
                </strong>
              </div>
              <div className="seat-count">{selectedSeats.length}/10</div>
            </div>

            <div className="seat-summary-divider" />

            <div className="seat-summary-total">
              <div>
                <span>Ticket price</span>
                <strong>
                  ₹{Number(ticketPrice).toFixed(0)} × {selectedSeats.length}
                </strong>
              </div>
              <div className="seat-total-price">
                <span>Total amount</span>
                <strong>₹{totalAmount.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          {locked ? (
            <div className="seat-locked-panel">
              <div className="seat-locked-message">
                <ShieldCheck size={19} />
                <div>
                  <strong>Your seats are temporarily locked</strong>
                  <span>Complete your booking before the timer expires.</span>
                </div>
              </div>

              <button
                type="button"
                className="seat-primary-button"
                onClick={handleConfirmBooking}
                disabled={confirming || remainingSeconds === 0}
              >
                {confirming ? (
                  <>
                    <LoaderCircle className="seat-spinner" size={17} />
                    Confirming...
                  </>
                ) : (
                  <>
                    <Ticket size={17} />
                    Confirm booking
                  </>
                )}
              </button>
            </div>
          ) : selectedSeatIds.length > 0 && !isAuthenticated ? (
            <div className="seat-signin-panel">
              <div className="seat-signin-icon">
                <LogIn size={20} />
              </div>
              <div className="seat-signin-copy">
                <strong>Sign in to reserve your seats</strong>
                <span>
                  Your seat selection is ready. Sign in to continue with your
                  booking.
                </span>
              </div>
              <button
                type="button"
                className="seat-primary-button"
                onClick={onRequestLogin}
              >
                <LogIn size={17} />
                Sign in to continue
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="seat-primary-button"
              onClick={handleLockSeats}
              disabled={selectedSeatIds.length === 0 || locking}
            >
              {locking ? (
                <>
                  <LoaderCircle className="seat-spinner" size={17} />
                  Locking seats...
                </>
              ) : (
                <>
                  <ShieldCheck size={17} />
                  Lock selected seats
                </>
              )}
            </button>
          )}

          {!locked && (
            <div className="seat-lock-note">
              <Clock3 size={14} />
              Selected seats are held for 5 minutes after locking.
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default SeatSelection
