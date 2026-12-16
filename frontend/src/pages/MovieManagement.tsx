
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Film,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Star,
} from 'lucide-react'
import apiClient from '../api'
import '../styles/Management.css'

type Movie = {
  id: number
  title: string
  description: string
  genre: string
  durationMinutes: number
  language: string
  releaseDate: string
  posterUrl: string | null
  backdropUrl: string | null
  rating: number | null
  featured: boolean
}

type MovieForm = {
  title: string
  description: string
  genre: string
  durationMinutes: number
  language: string
  releaseDate: string
  posterUrl: string
  backdropUrl: string
  rating: number | null
  featured: boolean
}

const emptyForm: MovieForm = {
  title: '',
  description: '',
  genre: '',
  durationMinutes: 120,
  language: '',
  releaseDate: '',
  posterUrl: '',
  backdropUrl: '',
  rating: null,
  featured: false,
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
      'The request could not be completed.'
    )
  }

  return 'Unable to connect to the server.'
}

export default function MovieManagement() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<MovieForm>(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)

  const fetchMovies = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await apiClient.get<Movie[]>('/v1/movies')

      setMovies(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchMovies()

    const handleRefresh = () => {
      void fetchMovies()
    }

    window.addEventListener('cinebook-management-refresh', handleRefresh)

    return () => {
      window.removeEventListener(
        'cinebook-management-refresh',
        handleRefresh,
      )
    }
  }, [fetchMovies])

  function openCreate() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setError('')
    setModalOpen(true)
  }

  function openEdit(movie: Movie) {
    setEditingId(movie.id)

    setForm({
      title: movie.title,
      description: movie.description || '',
      genre: movie.genre || '',
      durationMinutes: movie.durationMinutes,
      language: movie.language || '',
      releaseDate: movie.releaseDate,
      posterUrl: movie.posterUrl || '',
      backdropUrl: movie.backdropUrl || '',
      rating: movie.rating ?? null,
      featured: Boolean(movie.featured),
    })

    setError('')
    setModalOpen(true)
  }

  function updateField<K extends keyof MovieForm>(
    key: K,
    value: MovieForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) return

    setSaving(true)
    setError('')

    const payload = {
      ...form,
      durationMinutes: Number(form.durationMinutes),
      rating:
        form.rating === null || form.rating === undefined
          ? null
          : Number(form.rating),
      posterUrl: form.posterUrl.trim() || null,
      backdropUrl: form.backdropUrl.trim() || null,
    }

    try {
      if (editingId !== null) {
        await apiClient.put(`/v1/movies/${editingId}`, payload)
      } else {
        await apiClient.post('/v1/movies', payload)
      }

      setModalOpen(false)
      setForm({ ...emptyForm })
      setEditingId(null)

      await fetchMovies()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function deleteMovie(movie: Movie) {
    if (deletingId !== null) return

    const confirmed = window.confirm(
      `Delete "${movie.title}"? This action cannot be undone.`,
    )

    if (!confirmed) return

    try {
      setError('')
      setDeletingId(movie.id)

      await apiClient.delete(`/v1/movies/${movie.id}`)

      await fetchMovies()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="admin-panel management-panel">
      <div className="management-heading">
        <div>
          <span className="admin-eyebrow">CATALOGUE CONTROL</span>
          <h3>Movie management</h3>
          <p>Add, update and manage the CineBook movie catalogue.</p>
        </div>

        <button
          type="button"
          className="management-primary"
          onClick={openCreate}
        >
          <Plus size={17} />
          Add movie
        </button>
      </div>

      {error && <div className="management-error">{error}</div>}

      <div className="management-toolbar">
        <span>{movies.length} movies in catalogue</span>

        <button
          type="button"
          onClick={() => void fetchMovies()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="management-empty">
          <RefreshCw className="admin-spinning" />
          Loading movies...
        </div>
      ) : movies.length === 0 ? (
        <div className="management-empty">
          <Film size={30} />
          No movies found. Add your first movie.
        </div>
      ) : (
        <div className="management-movie-grid">
          {movies.map((movie) => (
            <article className="management-movie-card" key={movie.id}>
              <div className="management-poster">
                {movie.posterUrl ? (
                  <img src={movie.posterUrl} alt={movie.title} />
                ) : (
                  <Film size={34} />
                )}

                {movie.featured && (
                  <span className="management-featured">
                    <Star size={12} />
                    Featured
                  </span>
                )}
              </div>

              <div className="management-movie-content">
                <h4>{movie.title}</h4>

                <p>
                  {movie.genre} · {movie.language}
                </p>

                <span>
                  {movie.durationMinutes} min
                  {movie.rating !== null && movie.rating !== undefined
                    ? ` · ★ ${movie.rating}`
                    : ''}
                </span>

                <div className="management-actions">
                  <button
                    type="button"
                    onClick={() => openEdit(movie)}
                  >
                    <Pencil size={14} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="management-danger"
                    onClick={() => void deleteMovie(movie)}
                    disabled={deletingId !== null}
                  >
                    <Trash2 size={14} />
                    {deletingId === movie.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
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
                <span className="admin-eyebrow">
                  {editingId !== null ? 'UPDATE CATALOGUE' : 'NEW RELEASE'}
                </span>

                <h3>
                  {editingId !== null ? 'Edit movie' : 'Add movie'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="management-form-grid">
              <label className="management-wide">
                Movie title *
                <input
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(event) =>
                    updateField('title', event.target.value)
                  }
                />
              </label>

              <label>
                Genre *
                <input
                  required
                  value={form.genre}
                  onChange={(event) =>
                    updateField('genre', event.target.value)
                  }
                />
              </label>

              <label>
                Language *
                <input
                  required
                  value={form.language}
                  onChange={(event) =>
                    updateField('language', event.target.value)
                  }
                />
              </label>

              <label>
                Duration (minutes) *
                <input
                  required
                  type="number"
                  min="1"
                  value={form.durationMinutes}
                  onChange={(event) =>
                    updateField(
                      'durationMinutes',
                      Number(event.target.value),
                    )
                  }
                />
              </label>

              <label>
                Release date *
                <input
                  required
                  type="date"
                  value={form.releaseDate}
                  onChange={(event) =>
                    updateField('releaseDate', event.target.value)
                  }
                />
              </label>

              <label>
                Rating (0–10)
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={form.rating ?? ''}
                  onChange={(event) =>
                    updateField(
                      'rating',
                      event.target.value === ''
                        ? null
                        : Number(event.target.value),
                    )
                  }
                />
              </label>

              <label className="management-wide">
                Poster image URL
                <input
                  type="url"
                  value={form.posterUrl}
                  onChange={(event) =>
                    updateField('posterUrl', event.target.value)
                  }
                />
              </label>

              <label className="management-wide">
                Backdrop image URL
                <input
                  type="url"
                  value={form.backdropUrl}
                  onChange={(event) =>
                    updateField('backdropUrl', event.target.value)
                  }
                />
              </label>

              <label className="management-wide">
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateField('description', event.target.value)
                  }
                />
              </label>

              <label className="management-checkbox management-wide">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) =>
                    updateField('featured', event.target.checked)
                  }
                />
                Mark as featured movie
              </label>
            </div>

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
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save changes'
                    : 'Create movie'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
