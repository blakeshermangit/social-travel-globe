import FollowingPage from './FollowingPage'
import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import PlaceForm from './PlaceForm'
import PhotoGallery from './PhotoGallery'
import PeoplePanel from './PeoplePanel'
import { formatVisited } from './dateUtils'
import { fetchPlaces, addPlace, editPlace, deletePlace } from './placesApi'

function App({ user, profile, onSignOut }) {
  const globeRef = useRef()

  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  const [followingOpen, setFollowingOpen] = useState(false)
  const [places, setPlaces] = useState([])
  const [loadingPlaces, setLoadingPlaces] = useState(true)
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [peopleOpen, setPeopleOpen] = useState(false)

  // null means "my own globe"; otherwise the person whose globe we're viewing.
  const [viewing, setViewing] = useState(null)

  const isOwnGlobe = viewing === null
  const globeOwnerId = viewing ? viewing.id : user.id

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Loads whichever globe we're looking at, and reloads when it changes.
  useEffect(() => {
    let cancelled = false

    setLoadingPlaces(true)
    setPlaces([])
    setSelected(null)
    setEditing(null)
    setFormOpen(false)
    setErrorMessage('')
    globeRef.current?.pointOfView({ lat: 20, lng: 0, altitude: 2.5 }, 1000)

    fetchPlaces(globeOwnerId)
      .then((list) => {
        if (!cancelled) setPlaces(list)
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) setErrorMessage("Couldn't load places. Try refreshing.")
      })
      .finally(() => {
        if (!cancelled) setLoadingPlaces(false)
      })

    return () => {
      cancelled = true
    }
  }, [globeOwnerId])

  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = selected === null
    controls.autoRotateSpeed = 0.5
  }, [selected])

  function focusPlace(place) {
    setSelected(place)
    globeRef.current.pointOfView(
      { lat: place.lat, lng: place.lng, altitude: 1.8 },
      1000
    )
  }

  async function handleAddPlace(newPlace) {
    try {
      const saved = await addPlace(newPlace, newPlace.photoItems || [], user.id)
      setPlaces((current) => [...current, saved])
      setFormOpen(false)
      setErrorMessage('')
      focusPlace(saved)
    } catch (err) {
      console.error(err)
      setErrorMessage("Couldn't save that place. Please try again.")
    }
  }

  async function handleEditPlace(updated) {
    try {
      const saved = await editPlace(updated, updated.photoItems || [], user.id)
      setPlaces((current) => current.map((p) => (p.id === saved.id ? saved : p)))
      setEditing(null)
      setSelected(saved)
      setErrorMessage('')
    } catch (err) {
      console.error(err)
      setErrorMessage("Couldn't save your changes. Please try again.")
    }
  }

  async function handleRemovePlace(id) {
    try {
      await deletePlace(places.find((p) => p.id === id))
      setPlaces((current) => current.filter((p) => p.id !== id))
      setSelected(null)
      setEditing(null)
      setErrorMessage('')
    } catch (err) {
      console.error(err)
      setErrorMessage("Couldn't remove that place. Please try again.")
    }
  }

  function startEditing(place) {
    setFormOpen(false)
    setEditing(place)
  }

  const metaLine = selected
    ? [
        selected.country,
        formatVisited(selected.visited),
        isOwnGlobe ? (selected.isPublic ? 'Public' : 'Private') : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  return (
    <>
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
        pointsData={places}
        pointLat="lat"
        pointLng="lng"
        pointColor={() => '#ffb347'}
        pointAltitude={0.06}
        pointRadius={0.4}
        pointLabel="name"
        onPointClick={focusPlace}
      />

      <button className="signout-button" onClick={onSignOut}>
        Sign out · @{profile.username}
      </button>

      <button
        className="people-button"
        onClick={() => setPeopleOpen(!peopleOpen)}
      >
        People
      </button>

      <button
        className="people-button following-button"
        onClick={() => setFollowingOpen(true)}
      >
        Following
      </button>

      {followingOpen && (
        <FollowingPage
          userId={user.id}
          onClose={() => setFollowingOpen(false)}
          onVisit={(person) => {
            setViewing(person)
            setFollowingOpen(false)
          }}
        />
      )}

      {peopleOpen && (
        <PeoplePanel
          userId={user.id}
          onClose={() => setPeopleOpen(false)}
          onVisit={(person) => {
            setViewing(person)
            setPeopleOpen(false)
          }}
        />
      )}

      {viewing && (
        <div className="viewing-banner">
          <span>@{viewing.username}'s globe</span>
          <button onClick={() => setViewing(null)}>Back to my globe</button>
        </div>
      )}

      {errorMessage && <div className="warning-banner">{errorMessage}</div>}

      {!loadingPlaces && places.length === 0 && !formOpen && (
        <p className="empty-hint">
          {isOwnGlobe
            ? 'Your globe is empty. Click "+ Add place" to mark somewhere you\'ve been.'
            : `@${viewing.username} hasn't shared any public places yet.`}
        </p>
      )}

      {isOwnGlobe && !formOpen && !editing && (
        <button className="add-button" onClick={() => setFormOpen(true)}>
          + Add place
        </button>
      )}

      {isOwnGlobe && formOpen && (
        <PlaceForm
          onSave={handleAddPlace}
          onCancel={() => setFormOpen(false)}
        />
      )}

      {isOwnGlobe && editing && (
        <PlaceForm
          key={editing.id}
          place={editing}
          onSave={handleEditPlace}
          onCancel={() => setEditing(null)}
        />
      )}

      {selected && !editing && (
        <div className="info-panel">
          <button className="close-button" onClick={() => setSelected(null)}>
            ×
          </button>
          <h2>{selected.name}</h2>
          <p className="meta">{metaLine}</p>

          <PhotoGallery
            key={`${selected.id}-${(selected.photoUrls || []).length}`}
            photos={selected.photoUrls}
          />

          <p>{selected.note}</p>

          {isOwnGlobe && (
            <div className="panel-actions">
              <button
                className="edit-button"
                onClick={() => startEditing(selected)}
              >
                Edit
              </button>
              <button
                className="remove-button"
                onClick={() => handleRemovePlace(selected.id)}
              >
                Remove from globe
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default App