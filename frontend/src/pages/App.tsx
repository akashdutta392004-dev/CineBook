
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clapperboard,
  Clock3,
  Film,
  Menu,
  Play,
  Search,
  ShieldCheck,
  Star,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react'

import AuthModal, { type AuthSession } from '../components/AuthModal'
import Showtimes, { type ApiShow } from '../components/Showtimes'
import SeatSelection from '../components/SeatSelection'
import Dashboard from './Dashboard'
import AdminDashboard from './AdminDashboard'

import '../styles/App.css'

type ApiMovie = {
  id: number
  title: string
  description: string | null
  genre: string
  durationMinutes: number
  language: string
  releaseDate: string
  posterUrl: string | null
  backdropUrl: string | null
  rating: number | null
  featured: boolean
}

type Movie = {
  id: number
  title: string
  genre: string
  language: string
  duration: string
  year: string
  rating: string
  description: string
  accent: string
  poster: string
  backdrop: string
  featured: boolean
}

const API_URL = '/api/v1/movies'

function mapApiMovie(movie: ApiMovie): Movie {
  const accentByGenre: Record<string, string> = {
    'Sci-Fi': 'violet',
    Action: 'blue',
    Adventure: 'amber',
    Drama: 'red',
  }

  const durationMinutes = Number(movie.durationMinutes) || 0
  const hours = Math.floor(durationMinutes / 60)
  const minutes = durationMinutes % 60

  return {
    id: movie.id,
    title: movie.title,
    genre: movie.genre,
    language: movie.language,
    duration: `${hours}h ${minutes.toString().padStart(2, '0')}m`,
    year: movie.releaseDate ? movie.releaseDate.slice(0, 4) : '',
    rating:
      movie.rating == null ? 'N/A' : Number(movie.rating).toFixed(1),
    description: movie.description ?? '',
    accent: accentByGenre[movie.genre] ?? 'violet',
    poster: movie.posterUrl ?? '',
    backdrop: movie.backdropUrl ?? '',
    featured: Boolean(movie.featured),
  }
}

function App() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [activeGenre, setActiveGenre] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null)
  const [selectedShow, setSelectedShow] = useState<ApiShow | null>(null)
  const [seatModalOpen, setSeatModalOpen] = useState(false)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Dashboard navigation
  const [showDashboard, setShowDashboard] = useState(false)

  // Authentication
  const [authOpen, setAuthOpen] = useState(false)

  const [authSession, setAuthSession] = useState<AuthSession | null>(() => {
    try {
      const stored = localStorage.getItem('cinebook_session')

      if (!stored) return null

      const session = JSON.parse(stored) as AuthSession

      if (
        session?.token &&
        session?.email &&
        session?.name &&
        (session?.role === 'CUSTOMER' || session?.role === 'ADMIN')
      ) {
        return session
      }

      localStorage.removeItem('cinebook_session')
      return null
    } catch {
      localStorage.removeItem('cinebook_session')
      return null
    }
  })

  // Authentication handlers
  const handleAuthenticated = (session: AuthSession) => {
    localStorage.setItem('cinebook_session', JSON.stringify(session))
    setAuthSession(session)
    setAuthOpen(false)
    setShowDashboard(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('cinebook_session')
    setAuthSession(null)
    setShowDashboard(false)
    setAuthOpen(false)
    setSeatModalOpen(false)
    setSelectedShow(null)
  }

  // Movie and show selection handlers
  const openMovieDetails = (movie: Movie) => {
    setSeatModalOpen(false)
    setSelectedShow(null)
    setSelectedMovie(movie)
  }

  // Selecting a show only saves the selection.
  // The customer must click "Proceed to booking" to open seat selection.
  const handleShowSelected = (show: ApiShow) => {
    setSelectedShow(show)
    setSeatModalOpen(false)
  }

  const closeSeatModal = () => {
    setSeatModalOpen(false)
  }

  const closeMovieDetails = () => {
    setSeatModalOpen(false)
    setSelectedShow(null)
    setSelectedMovie(null)
  }

  // Seat modal keyboard and scroll behaviour
  useEffect(() => {
    if (!seatModalOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSeatModal()
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleEscape)
    }
  }, [seatModalOpen])

  const genres = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(movies.map((movie) => movie.genre).filter(Boolean)),
      ).sort(),
    ],
    [movies],
  )

  useEffect(() => {
    const controller = new AbortController()

    async function fetchMovies() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(API_URL, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            `Unable to load movies. Server returned ${response.status}.`,
          )
        }

        const data: ApiMovie[] = await response.json()

        if (!Array.isArray(data)) {
          throw new Error('The movie API returned an unexpected response.')
        }

        setMovies(data.map(mapApiMovie))
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(
            err.message || 'Something went wrong while loading movies.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchMovies()

    return () => controller.abort()
  }, [])

  const filteredMovies = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    return movies.filter((movie) => {
      const matchesGenre =
        activeGenre === 'All' || movie.genre === activeGenre

      const matchesSearch =
        movie.title.toLowerCase().includes(normalizedQuery) ||
        movie.genre.toLowerCase().includes(normalizedQuery) ||
        movie.language.toLowerCase().includes(normalizedQuery) ||
        movie.description.toLowerCase().includes(normalizedQuery)

      return matchesGenre && matchesSearch
    })
  }, [movies, activeGenre, searchQuery])

  const featuredMovie =
    movies.find((movie) => movie.featured) ?? movies[0] ?? null

  // Render the admin panel for ADMIN accounts.
  if (authSession?.role === 'ADMIN') {
    return (
      <AdminDashboard
        session={authSession}
        onLogout={handleLogout}
      />
    )
  }

  // Render the customer dashboard when requested.
  if (showDashboard && authSession) {
    return (
      <Dashboard
        session={authSession}
        onBack={() => setShowDashboard(false)}
        onLogout={handleLogout}
      />
    )
  }

  return (
    <div className="app-shell">
      <header className="navbar">
        <a className="brand" href="#home" aria-label="CineBook home">
          <span className="brand-icon">
            <Clapperboard size={21} strokeWidth={2.2} />
          </span>
          <span>
            cine<span>book</span>
            <small>YOUR CINEMA, REIMAGINED</small>
          </span>
        </a>

        <nav className={`nav-links ${mobileMenuOpen ? 'nav-open' : ''}`}>
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>
            Home
          </a>
          <a href="#movies" onClick={() => setMobileMenuOpen(false)}>
            Explore movies
          </a>
          <a href="#experience" onClick={() => setMobileMenuOpen(false)}>
            Experience
          </a>
        </nav>

        <div className="nav-actions">
          {authSession ? (
            <>
              <span className="signin-link">{authSession.name}</span>

              <button
                type="button"
                className="signin-link auth-nav-button"
                onClick={() => setShowDashboard(true)}
              >
                My Dashboard
              </button>

              <button
                type="button"
                className="nav-cta auth-nav-button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="signin-link auth-nav-button"
                onClick={() => setAuthOpen(true)}
              >
                Sign in
              </button>

              <button
                type="button"
                className="nav-cta auth-nav-button"
                onClick={() => setAuthOpen(true)}
              >
                Get started <ArrowUpRight size={15} />
              </button>
            </>
          )}
        </div>

        <button
          className="mobile-menu-button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation"
          type="button"
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-backdrop" />
          <div className="hero-glow" />

          <div className="hero-content">
            <div className="eyebrow">
              <Sparkles size={14} />
              THE CINEMA EXPERIENCE, REDEFINED
            </div>

            <h1>
              Every story
              <br />
              deserves a <span>big screen.</span>
            </h1>

            <p className="hero-description">
              Discover unforgettable movies, find your perfect seat,
              and make every movie night an experience worth remembering.
            </p>

            <div className="hero-actions">
              <a href="#movies" className="primary-button">
                Explore movies <ArrowRight size={17} />
              </a>
              <a href="#experience" className="secondary-button">
                <Play size={15} /> Discover CineBook
              </a>
            </div>

            <div className="hero-proof">
              <div className="proof-item">
                <span className="proof-icon">
                  <Ticket size={17} />
                </span>
                <span>
                  <strong>Easy booking</strong>
                  <small>Few clicks, done</small>
                </span>
              </div>

              <div className="proof-divider" />

              <div className="proof-item">
                <span className="proof-icon">
                  <ShieldCheck size={17} />
                </span>
                <span>
                  <strong>Secure seats</strong>
                  <small>Real-time seat locks</small>
                </span>
              </div>
            </div>
          </div>

          {featuredMovie && (
            <div className="hero-feature">
              <div className="featured-label">
                <span className="live-dot" /> FEATURED FILM
              </div>

              <h2>{featuredMovie.title}</h2>

              <div className="featured-meta">
                <span>{featuredMovie.year}</span>
                <span className="meta-dot" />
                <span>{featuredMovie.genre}</span>
                <span className="meta-dot" />
                <span>{featuredMovie.duration}</span>
              </div>

              <button
                className="featured-button"
                onClick={() => openMovieDetails(featuredMovie)}
                type="button"
              >
                Discover film <ArrowUpRight size={16} />
              </button>
            </div>
          )}

          <div className="hero-scroll">
            <span /> SCROLL TO EXPLORE
          </div>
        </section>

        <section className="trust-strip">
          <div>
            <Film size={18} />
            <span>Discover your next favourite</span>
          </div>
          <div>
            <Ticket size={18} />
            <span>Simple ticket booking</span>
          </div>
          <div>
            <ShieldCheck size={18} />
            <span>Smart seat reservation</span>
          </div>
          <div>
            <Sparkles size={18} />
            <span>Made for movie lovers</span>
          </div>
        </section>

        <section className="movies-section section-container" id="movies">
          <div className="section-heading">
            <div>
              <div className="section-kicker">THE BIG SCREEN STARTS HERE</div>
              <h2>
                Find your <span>next film.</span>
              </h2>
              <p>Stories worth stepping out for.</p>
            </div>

            <div className="movie-count">
              <span>{filteredMovies.length.toString().padStart(2, '0')}</span>
              <small>FILMS TO EXPLORE</small>
            </div>
          </div>

          <div className="movie-toolbar">
            <div className="genre-filters">
              {genres.map((genre) => (
                <button
                  key={genre}
                  className={`genre-chip ${
                    activeGenre === genre ? 'active' : ''
                  }`}
                  onClick={() => setActiveGenre(genre)}
                  type="button"
                >
                  {genre}
                </button>
              ))}
            </div>

            <label className="search-box">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search films..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              {searchQuery && (
                <button
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  type="button"
                >
                  <X size={15} />
                </button>
              )}
            </label>
          </div>

          {loading && (
            <div className="empty-state">
              <Film size={30} />
              <h3>Loading the cinema...</h3>
              <p>Fetching movies from CineBook.</p>
            </div>
          )}

          {error && (
            <div className="empty-state">
              <Film size={30} />
              <h3>Unable to load movies</h3>
              <p>{error}</p>

              <button
                onClick={() => window.location.reload()}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && (
            <div className="movie-grid">
              {filteredMovies.map((movie) => (
                <article className="movie-card" key={movie.id}>
                  <button
                    className="poster-button"
                    onClick={() => openMovieDetails(movie)}
                    aria-label={`View ${movie.title}`}
                    type="button"
                  >
                    <div className={`movie-poster poster-${movie.accent}`}>
                      {movie.poster && (
                        <img
                          src={movie.poster}
                          alt={`${movie.title} poster`}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      )}

                      <div className="poster-overlay" />

                      <span className="poster-rating">
                        {movie.rating !== 'N/A' && (
                          <Star size={12} fill="currentColor" />
                        )}

                        {movie.rating === 'N/A'
                          ? 'N/A'
                          : `${movie.rating}/10`}
                      </span>

                      <span className="poster-play">
                        <Play size={19} fill="currentColor" />
                      </span>
                    </div>
                  </button>

                  <div className="movie-card-info">
                    <div className="movie-card-title-row">
                      <h3>{movie.title}</h3>
                      <span className="movie-year">{movie.year}</span>
                    </div>

                    <div className="movie-card-meta">
                      <span>{movie.genre}</span>
                      <span className="meta-dot" />
                      <span>{movie.duration}</span>
                    </div>

                    <button
                      className="movie-details-link"
                      onClick={() => openMovieDetails(movie)}
                      type="button"
                    >
                      View details <ChevronRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && !error && filteredMovies.length === 0 && (
            <div className="empty-state">
              <Film size={30} />
              <h3>No films found</h3>
              <p>Try a different title or genre.</p>

              <button
                onClick={() => {
                  setSearchQuery('')
                  setActiveGenre('All')
                }}
                type="button"
              >
                Clear filters
              </button>
            </div>
          )}

          <div className="catalogue-note">
            <span>
              <Sparkles size={15} /> CINEMA, CURATED FOR YOU
            </span>
            <span>More films coming to the catalogue</span>
          </div>
        </section>

        <section className="experience-section" id="experience">
          <div className="experience-inner section-container">
            <div className="experience-copy">
              <div className="section-kicker">MORE THAN JUST A TICKET</div>

              <h2>
                Your seat.
                <br />
                Your screen.
                <br />
                <span>Your experience.</span>
              </h2>

              <p>
                No guesswork. No last-minute seat surprises.
                Choose your show, pick your seats, and let the movie magic begin.
              </p>

              <a href="#movies" className="primary-button">
                Find a movie <ArrowRight size={17} />
              </a>
            </div>

            <div className="experience-visual">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />

              <div className="visual-ticket">
                <div className="ticket-top">
                  <span className="ticket-brand">
                    <Clapperboard size={17} /> CINEBOOK
                  </span>

                  <span className="ticket-status">
                    <Check size={12} /> RESERVED
                  </span>
                </div>

                <div className="ticket-movie">
                  <span>YOUR NEXT MOVIE NIGHT</span>
                  <h3>
                    Make it
                    <br />
                    <em>memorable.</em>
                  </h3>
                </div>

                <div className="ticket-bottom">
                  <div>
                    <small>EXPERIENCE</small>
                    <strong>Premium</strong>
                  </div>
                  <div>
                    <small>SEAT</small>
                    <strong>Just yours</strong>
                  </div>
                  <div>
                    <small>STATUS</small>
                    <strong>Ready</strong>
                  </div>
                </div>

                <div className="ticket-perforation" />
              </div>

              <div className="floating-icon floating-ticket">
                <Ticket size={22} />
              </div>

              <div className="floating-icon floating-calendar">
                <CalendarDays size={21} />
              </div>
            </div>
          </div>
        </section>

        <section className="account-section" id="account">
          <div className="account-card">
            <div className="account-icon">
              <Clapperboard size={24} />
            </div>

            <div className="section-kicker">
              {authSession
                ? 'WELCOME TO CINEBOOK'
                : 'YOUR NEXT CHAPTER STARTS HERE'}
            </div>

            <h2>
              {authSession ? (
                <>
                  You're part of <span>the experience.</span>
                </>
              ) : (
                <>
                  Ready when <span>you are.</span>
                </>
              )}
            </h2>

            <p>
              {authSession
                ? `Welcome back, ${authSession.name}. Your next movie night awaits.`
                : 'Create your CineBook account and get ready for your next movie night.'}
            </p>

            <button
              className="primary-button"
              onClick={() => {
                if (authSession) {
                  document.getElementById('movies')?.scrollIntoView({
                    behavior: 'smooth',
                  })
                } else {
                  setAuthOpen(true)
                }
              }}
              type="button"
            >
              {authSession ? 'Explore movies' : 'Get started'}
              <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-icon">
            <Clapperboard size={20} />
          </span>

          <span>
            cine<span>book</span>
            <small>YOUR CINEMA, REIMAGINED</small>
          </span>
        </a>

        <p>Made for the love of cinema.</p>

        <a href="#home" className="back-top">
          BACK TO TOP ↑
        </a>

        <div className="footer-bottom">
          <span>© 2026 CineBook-Dev Akash . All rights reserved.</span>
          <span>Designed &amp; Developed by Akash Dutta</span>
        </div>
      </footer>

      {/* Movie details modal */}
      {selectedMovie && (
        <div
          className="modal-backdrop"
          onClick={closeMovieDetails}
        >
          <div
            className="movie-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedMovie.title} details`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={closeMovieDetails}
              aria-label="Close details"
              type="button"
            >
              <X size={20} />
            </button>

            <div className={`modal-poster poster-${selectedMovie.accent}`}>
              {selectedMovie.poster && (
                <img
                  src={selectedMovie.poster}
                  alt={`${selectedMovie.title} poster`}
                />
              )}

              <div className="poster-overlay" />
            </div>

            <div className="modal-content">
              <div className="section-kicker">CINEBOOK MOVIE GUIDE</div>

              <h2>{selectedMovie.title}</h2>

              <div className="modal-meta">
                <span className="modal-rating">
                  {selectedMovie.rating !== 'N/A' && (
                    <Star size={14} fill="currentColor" />
                  )}

                  {selectedMovie.rating === 'N/A'
                    ? 'N/A'
                    : `${selectedMovie.rating}/10`}
                </span>

                <span>{selectedMovie.year}</span>
                <span>{selectedMovie.genre}</span>

                <span>
                  <Clock3 size={14} /> {selectedMovie.duration}
                </span>
              </div>

              <p>{selectedMovie.description}</p>

              <div className="modal-language">
                {selectedMovie.language}
              </div>

              <Showtimes
                movieId={selectedMovie.id}
                onSelectShow={handleShowSelected}
              />

              {selectedShow &&
                selectedShow.movie.id === selectedMovie.id && (
                  <>
                    <div className="selected-show-summary">
                      <div>
                        <strong>Show selected</strong>

                        <span>
                          {new Date(selectedShow.startTime).toLocaleString(
                            'en-IN',
                            {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                              hour: 'numeric',
                              minute: '2-digit',
                            },
                          )}
                        </span>

                        <span>
                          {selectedShow.screen.theatre.name} ·{' '}
                          {selectedShow.screen.name}
                        </span>
                      </div>

                      <strong>
                        ₹{Number(selectedShow.ticketPrice).toFixed(0)}
                      </strong>
                    </div>

                    <button
                      className="primary-button modal-action"
                      type="button"
                      onClick={() => setSeatModalOpen(true)}
                    >
                      Proceed to booking
                      <ArrowRight size={16} />
                    </button>
                  </>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Independent seat-selection modal */}
      {seatModalOpen && selectedShow && selectedMovie && (
        <div
          className="seat-modal-backdrop"
          onClick={closeSeatModal}
        >
          <div
            className="seat-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Choose your seats"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="seat-modal-header">
              <div>
                <span className="section-kicker">
                  COMPLETE YOUR BOOKING
                </span>

                <h2>Choose your seats</h2>

                <p>
                  {selectedMovie.title} ·{' '}
                  {new Date(selectedShow.startTime).toLocaleString(
                    'en-IN',
                    {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    },
                  )}
                </p>

                <p>
                  {selectedShow.screen.theatre.name} ·{' '}
                  {selectedShow.screen.name}
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeSeatModal}
                aria-label="Close seat selection"
              >
                <X size={20} />
              </button>
            </div>

            <SeatSelection
              key={selectedShow.id}
              showId={selectedShow.id}
              ticketPrice={selectedShow.ticketPrice}
              isAuthenticated={Boolean(authSession)}
              onRequestLogin={() => setAuthOpen(true)}
              movieTitle={selectedMovie.title}
              showStartTime={selectedShow.startTime}
              theatreName={selectedShow.screen.theatre.name}
              screenName={selectedShow.screen.name}
            />
          </div>
        </div>
      )}

      {/* Authentication modal */}
      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}
    </div>
  )
}

export default App
