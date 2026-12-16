
import { useCallback, useEffect, useState } from 'react'
import {
  Building2,
  Clapperboard,
  MapPin,
  Monitor,
  Plus,
  Pencil,
  Trash2,
  Armchair,
  RefreshCw,
  X,
  Layers3,
} from 'lucide-react'
import apiClient from '../api'
import '../styles/Management.css'

type Theatre = {
  id: number
  name: string
  city: string
  address: string
}

type Screen = {
  id: number
  name: string
  totalSeats: number
  theatre?: Theatre
  seatCount: number
}

type ModalType = 'theatre' | 'screen' | 'seats' | null

function errorMessage(error: unknown) {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error
  ) {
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
      'The operation could not be completed.'
    )
  }

  return 'Unable to connect to the CineBook server.'
}

export default function TheatreManagement() {
  const [theatres, setTheatres] = useState<Theatre[]>([])
  const [screens, setScreens] = useState<Record<number, Screen[]>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState<ModalType>(null)
  const [editingTheatre, setEditingTheatre] = useState<Theatre | null>(null)
  const [editingScreen, setEditingScreen] = useState<Screen | null>(null)
  const [selectedScreen, setSelectedScreen] = useState<Screen | null>(null)

  const [theatreForm, setTheatreForm] = useState({
    name: '',
    city: 'Kolkata',
    address: '',
  })

  const [screenForm, setScreenForm] = useState({
    name: '',
    totalSeats: '100',
    theatreId: '',
  })

  const [seatForm, setSeatForm] = useState({
    numberOfRows: '10',
    seatsPerRow: '10',
  })

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const theatreResponse = await apiClient.get<Theatre[]>('/v1/theatres')
      const theatreList = Array.isArray(theatreResponse.data)
        ? theatreResponse.data
        : []

      const screenEntries = await Promise.all(
        theatreList.map(async (theatre) => {
          const response = await apiClient.get<Screen[]>(
            `/v1/screens/theatre/${theatre.id}`,
          )

          const theatreScreens = Array.isArray(response.data)
            ? response.data
            : []

          const screensWithCounts = await Promise.all(
            theatreScreens.map(async (screen) => {
              try {
                const seatResponse = await apiClient.get<unknown[]>(
                  `/v1/seats/screen/${screen.id}`,
                )

                return {
                  ...screen,
                  seatCount: Array.isArray(seatResponse.data)
                    ? seatResponse.data.length
                    : 0,
                }
              } catch {
                return { ...screen, seatCount: 0 }
              }
            }),
          )

          return [theatre.id, screensWithCounts] as const
        }),
      )

      setTheatres(theatreList)
      setScreens(Object.fromEntries(screenEntries))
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
      window.removeEventListener('cinebook-management-refresh', handleRefresh)
    }
  }, [fetchData])

  const openTheatreModal = (theatre?: Theatre) => {
    setEditingTheatre(theatre || null)
    setTheatreForm(
      theatre
        ? {
            name: theatre.name,
            city: theatre.city,
            address: theatre.address,
          }
        : { name: '', city: 'Kolkata', address: '' },
    )
    setModal('theatre')
    setError('')
  }

  const openScreenModal = (theatreId: number, screen?: Screen) => {
    setEditingScreen(screen || null)
    setScreenForm(
      screen
        ? {
            name: screen.name,
            totalSeats: String(screen.totalSeats),
            theatreId: String(theatreId),
          }
        : {
            name: '',
            totalSeats: '100',
            theatreId: String(theatreId),
          },
    )
    setModal('screen')
    setError('')
  }

  const openSeatModal = (screen: Screen) => {
    setSelectedScreen(screen)
    setSeatForm({
      numberOfRows: '10',
      seatsPerRow: String(Math.max(1, Math.floor(screen.totalSeats / 10))),
    })
    setModal('seats')
    setError('')
  }

  const closeModal = () => {
    if (saving) return
    setModal(null)
    setEditingTheatre(null)
    setEditingScreen(null)
    setSelectedScreen(null)
  }

  const saveTheatre = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      if (editingTheatre) {
        await apiClient.put(`/v1/theatres/${editingTheatre.id}`, theatreForm)
      } else {
        await apiClient.post('/v1/theatres', theatreForm)
      }

      setModal(null)
      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const saveScreen = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        name: screenForm.name.trim(),
        totalSeats: Number(screenForm.totalSeats),
        theatreId: Number(screenForm.theatreId),
      }

      if (editingScreen) {
        await apiClient.put(`/v1/screens/${editingScreen.id}`, payload)
      } else {
        await apiClient.post('/v1/screens', payload)
      }

      setModal(null)
      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const generateSeats = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedScreen) return

    const rows = Number(seatForm.numberOfRows)
    const seatsPerRow = Number(seatForm.seatsPerRow)

    if (rows * seatsPerRow !== selectedScreen.totalSeats) {
      setError(
        `Rows × seats per row must equal ${selectedScreen.totalSeats}.`,
      )
      return
    }

    try {
      setSaving(true)
      setError('')

      await apiClient.post(
        `/v1/seats/screen/${selectedScreen.id}/generate`,
        {
          numberOfRows: rows,
          seatsPerRow,
        },
      )

      setModal(null)
      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const deleteTheatre = async (theatre: Theatre) => {
    if (
      !window.confirm(
        `Delete "${theatre.name}"? The backend will prevent deletion if it still has screens.`,
      )
    ) {
      return
    }

    try {
      setError('')
      await apiClient.delete(`/v1/theatres/${theatre.id}`)
      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const deleteScreen = async (screen: Screen) => {
    if (
      !window.confirm(
        `Delete "${screen.name}"? Screens with scheduled shows or booking history cannot be deleted.`,
      )
    ) {
      return
    }

    try {
      setError('')
      await apiClient.delete(`/v1/screens/${screen.id}`)
      await fetchData()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const totalScreens = Object.values(screens).reduce(
    (total, theatreScreens) => total + theatreScreens.length,
    0,
  )

  return (
    <section className="management-panel theatre-management">
      <div className="management-heading">
        <div>
          <span className="admin-eyebrow">CINEMA INFRASTRUCTURE</span>
          <h3>Theatres &amp; Screens</h3>
          <p>Manage cinema locations, screens and seating layouts.</p>
        </div>

        <button
          type="button"
          className="management-primary"
          onClick={() => openTheatreModal()}
        >
          <Plus size={17} />
          Add theatre
        </button>
      </div>

      <div className="theatre-overview">
        <div>
          <Building2 size={19} />
          <span>
            <strong>{theatres.length}</strong>
            Theatres
          </span>
        </div>

        <div>
          <Monitor size={19} />
          <span>
            <strong>{totalScreens}</strong>
            Screens
          </span>
        </div>

        <div>
          <Armchair size={19} />
          <span>
            <strong>
              {Object.values(screens).reduce(
                (total, items) =>
                  total +
                  items.reduce((count, screen) => count + screen.seatCount, 0),
                0,
              )}
            </strong>
            Generated seats
          </span>
        </div>
      </div>

      {error && (
        <div className="management-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="management-empty">
          <RefreshCw size={22} className="admin-spinning" />
          Loading theatres and screens...
        </div>
      ) : theatres.length === 0 ? (
        <div className="management-empty">
          <Building2 size={27} />
          No theatres yet. Add your first cinema location.
        </div>
      ) : (
        <div className="theatre-list">
          {theatres.map((theatre) => {
            const theatreScreens = screens[theatre.id] || []

            return (
              <article className="theatre-card" key={theatre.id}>
                <div className="theatre-card-heading">
                  <div className="theatre-title">
                    <div className="theatre-icon">
                      <Clapperboard size={21} />
                    </div>

                    <div>
                      <h4>{theatre.name}</h4>
                      <p>
                        <MapPin size={13} />
                        {theatre.city} · {theatre.address}
                      </p>
                    </div>
                  </div>

                  <div className="management-actions">
                    <button
                      type="button"
                      onClick={() => openTheatreModal(theatre)}
                      title="Edit theatre"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="management-danger"
                      onClick={() => void deleteTheatre(theatre)}
                      title="Delete theatre"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="theatre-screen-heading">
                  <div>
                    <Layers3 size={16} />
                    <strong>Screens</strong>
                    <span>{theatreScreens.length}</span>
                  </div>

                  <button
                    type="button"
                    className="management-secondary"
                    onClick={() => openScreenModal(theatre.id)}
                  >
                    <Plus size={15} />
                    Add screen
                  </button>
                </div>

                {theatreScreens.length === 0 ? (
                  <div className="theatre-no-screens">
                    No screens added to this theatre yet.
                  </div>
                ) : (
                  <div className="theatre-screen-grid">
                    {theatreScreens.map((screen) => (
                      <div className="theatre-screen-card" key={screen.id}>
                        <div className="theatre-screen-icon">
                          <Monitor size={19} />
                        </div>

                        <div className="theatre-screen-details">
                          <strong>{screen.name}</strong>
                          <span>{screen.totalSeats} seat capacity</span>
                          <span>
                            {screen.seatCount > 0
                              ? `${screen.seatCount} seats generated`
                              : 'Seat layout not generated'}
                          </span>
                        </div>

                        <div className="theatre-screen-actions">
                          {screen.seatCount === 0 && (
                            <button
                              type="button"
                              onClick={() => openSeatModal(screen)}
                            >
                              <Armchair size={14} />
                              Generate seats
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openScreenModal(theatre.id, screen)}
                            title="Edit screen"
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            className="management-danger"
                            onClick={() => void deleteScreen(screen)}
                            title="Delete screen"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {modal && (
        <div className="management-modal-backdrop">
          <div className="management-modal">
            <div className="management-modal-heading">
              <div>
                <span className="admin-eyebrow">
                  {modal === 'theatre'
                    ? 'CINEMA LOCATION'
                    : modal === 'screen'
                      ? 'SCREEN CONFIGURATION'
                      : 'SEATING LAYOUT'}
                </span>

                <h3>
                  {modal === 'theatre'
                    ? editingTheatre
                      ? 'Edit theatre'
                      : 'Add theatre'
                    : modal === 'screen'
                      ? editingScreen
                        ? 'Edit screen'
                        : 'Add screen'
                      : 'Generate seat layout'}
                </h3>
              </div>

              <button type="button" onClick={closeModal} disabled={saving}>
                <X size={21} />
              </button>
            </div>

            {modal === 'theatre' && (
              <form onSubmit={saveTheatre}>
                <div className="management-form-grid">
                  <label className="management-wide">
                    Theatre name
                    <input
                      required
                      value={theatreForm.name}
                      onChange={(event) =>
                        setTheatreForm({
                          ...theatreForm,
                          name: event.target.value,
                        })
                      }
                      placeholder="e.g. INOX South City"
                    />
                  </label>

                  <label>
                    City
                    <input
                      required
                      value={theatreForm.city}
                      onChange={(event) =>
                        setTheatreForm({
                          ...theatreForm,
                          city: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label className="management-wide">
                    Full address
                    <textarea
                      required
                      rows={3}
                      value={theatreForm.address}
                      onChange={(event) =>
                        setTheatreForm({
                          ...theatreForm,
                          address: event.target.value,
                        })
                      }
                      placeholder="Street, area, city"
                    />
                  </label>
                </div>

                <div className="management-modal-actions">
                  <button
                    type="button"
                    className="management-secondary"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="management-primary"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save theatre'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'screen' && (
              <form onSubmit={saveScreen}>
                <div className="management-form-grid">
                  <label className="management-wide">
                    Screen name
                    <input
                      required
                      value={screenForm.name}
                      onChange={(event) =>
                        setScreenForm({
                          ...screenForm,
                          name: event.target.value,
                        })
                      }
                      placeholder="e.g. Screen 2"
                    />
                  </label>

                  <label>
                    Total seat capacity
                    <input
                      required
                      type="number"
                      min="1"
                      value={screenForm.totalSeats}
                      onChange={(event) =>
                        setScreenForm({
                          ...screenForm,
                          totalSeats: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Theatre
                    <select
                      required
                      value={screenForm.theatreId}
                      onChange={(event) =>
                        setScreenForm({
                          ...screenForm,
                          theatreId: event.target.value,
                        })
                      }
                    >
                      {theatres.map((theatre) => (
                        <option key={theatre.id} value={theatre.id}>
                          {theatre.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {editingScreen && editingScreen.seatCount > 0 && (
                  <p className="management-hint">
                    This screen already has generated seats. Its capacity
                    cannot be changed.
                  </p>
                )}

                <div className="management-modal-actions">
                  <button
                    type="button"
                    className="management-secondary"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="management-primary"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save screen'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'seats' && selectedScreen && (
              <form onSubmit={generateSeats}>
                <p className="management-hint">
                  Configure the rows and seats per row for{' '}
                  <strong>{selectedScreen.name}</strong>. The total must equal
                  its capacity of <strong>{selectedScreen.totalSeats}</strong>{' '}
                  seats. Seat labels will be generated automatically (A1, A2,
                  B1, B2...).
                </p>

                <div className="management-form-grid">
                  <label>
                    Number of rows
                    <input
                      required
                      type="number"
                      min="1"
                      max="26"
                      value={seatForm.numberOfRows}
                      onChange={(event) =>
                        setSeatForm({
                          ...seatForm,
                          numberOfRows: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Seats per row
                    <input
                      required
                      type="number"
                      min="1"
                      max="50"
                      value={seatForm.seatsPerRow}
                      onChange={(event) =>
                        setSeatForm({
                          ...seatForm,
                          seatsPerRow: event.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                <p className="management-hint">
                  Planned seats: {Number(seatForm.numberOfRows || 0) *
                    Number(seatForm.seatsPerRow || 0)} /{' '}
                  {selectedScreen.totalSeats}
                </p>

                <div className="management-modal-actions">
                  <button
                    type="button"
                    className="management-secondary"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="management-primary"
                    disabled={saving}
                  >
                    {saving ? 'Generating...' : 'Generate seats'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
