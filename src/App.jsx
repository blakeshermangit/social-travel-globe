import PeoplePanel from './PeoplePanel'
import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import PlaceForm from './PlaceForm'
import PhotoGallery from './PhotoGallery'
import { formatVisited } from './dateUtils'
import {
  fetchPlaces,
  addPlace,
  editPlace,
  deletePlace,
} from './placesApi'

function App({ user, profile, onSignOut }) {
  const globeRef = useRef()
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  const [peopleOpen, setPeopleOpen] = useState(false)
  const [places, setPlaces] = useState([])
  const [loadingPlaces, setLoadingPlaces] = useState(true)
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Load this user's places from the database when the app opens.
  useEffect(() => {
    fetchPlaces(user.id)
      .then(setPlaces)
      .catch((err) => {
        console.error(err)
        setErrorMessage("Couldn't load your places. Try refreshing.")
      })
      .finally(() => setLoadingPlaces(false))
  }, [user.id])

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

  // Each handler waits for the database, then updates the screen.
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
        selected.isPublic ? 'Public' : 'Private',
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
      Sign out · @{profile.username}      </button>

      <button className="people-button" onClick={() => setPeopleOpen(!peopleOpen)}>
        People
      </button>

      {peopleOpen && (
        <PeoplePanel userId={user.id} onClose={() => setPeopleOpen(false)} />
      )}
      {peopleOpen && (
        <PeoplePanel userId={user.id} onClose={() => setPeopleOpen(false)} />
      )}
      
      {errorMessage && <div className="warning-banner">{errorMessage}</div>}

      {!loadingPlaces && places.length === 0 && !formOpen && (
        <p className="empty-hint">
          Your globe is empty. Click "+ Add place" to mark somewhere you've been.
        </p>
      )}

      {!formOpen && !editing && (
        <button className="add-button" onClick={() => setFormOpen(true)}>
          + Add place
        </button>
      )}

      {formOpen && (
        <PlaceForm
          onSave={handleAddPlace}
          onCancel={() => setFormOpen(false)}
        />
      )}

      {editing && (
        <PlaceForm
          key={editing.id}
          place={editing}
          onSave={handleEditPlace}
          onCancel={() => setEditing(null)}
        />
      )}

      {selected && !editing && (
        <div className="info-panel">          <button className="close-button" onClick={() => setSelected(null)}>
            ×
          </button>
          <h2>{selected.name}</h2>
          <p className="meta">{metaLine}</p>

          <PhotoGallery
            key={`${selected.id}-${(selected.photoUrls || []).length}`}
            photos={selected.photoUrls}
          />
          
          <p>{selected.note}</p>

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
        </div>
      )}
    </>
  )
}

export default App