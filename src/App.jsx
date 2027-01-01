import { supabase } from './lib/supabaseClient'
import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { samplePlaces } from './places'
import PlaceForm from './PlaceForm' // CHANGED: was AddPlaceForm
import PhotoGallery from './PhotoGallery'
import { formatVisited } from './dateUtils' // NEW

const STORAGE_KEY = 'travel-globe-places'

function loadPlaces() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null) {
      return JSON.parse(saved)
    }
  } catch (error) {
    console.error('Could not read saved places:', error)
  }
  return samplePlaces
}

function savePlaces(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    return true
  } catch (error) {
    console.error('Could not save places:', error)
    return false
  }
}

function App() {
  const globeRef = useRef()

  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  const [places, setPlaces] = useState(loadPlaces)
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  // NEW: the place being edited (null means we're not editing anything).
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

    // TEMPORARY: checks that the app can reach your Supabase project.
  useEffect(() => {
    supabase
      .from('places')
      .select('id')
      .limit(1)
      .then(({ error }) => {
        if (!error) {
          console.log('Supabase: connected')
        } else if (error.code === '42501') {
          console.log('Supabase: connected, and the database is locked to logged-in users')
        } else {
          console.log('Supabase problem:', error.message)
        }
      })
  }, [])

  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = selected === null
    controls.autoRotateSpeed = 0.5
  }, [selected])

  function updatePlaces(newList) {
    setPlaces(newList)
    setSaveFailed(!savePlaces(newList))
  }

  function focusPlace(place) {
    setSelected(place)
    globeRef.current.pointOfView(
      { lat: place.lat, lng: place.lng, altitude: 1.8 },
      1000
    )
  }

  function handleAddPlace(newPlace) {
    updatePlaces([...places, newPlace])
    setFormOpen(false)
    focusPlace(newPlace)
  }

  // NEW: swap the edited place into the list. map goes through every
  // place and keeps it, except the one with the matching id, which is
  // replaced by the updated version.
  function handleEditPlace(updated) {
    updatePlaces(places.map((p) => (p.id === updated.id ? updated : p)))
    setEditing(null)
    setSelected(updated) // so the info panel shows the new details
  }

  function handleRemovePlace(id) {
    updatePlaces(places.filter((place) => place.id !== id))
    setSelected(null)
    setEditing(null)
  }

  function startEditing(place) {
    setFormOpen(false)
    setEditing(place)
  }

  // Shown under the place name: country and date, with a dot between
  // them, skipping whichever is empty.
  const metaLine = selected
    ? [selected.country, formatVisited(selected.visited)]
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

      {saveFailed && (
        <div className="warning-banner">
          Your browser's storage is full, so your latest change won't be
          remembered after a refresh. Remove a photo or a place to free space.
        </div>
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

      {/* The key makes the form start fresh for each place being edited. */}
      {editing && (
        <PlaceForm
          key={editing.id}
          place={editing}
          onSave={handleEditPlace}
          onCancel={() => setEditing(null)}
        />
      )}

      {selected && (
        <div className="info-panel">
          <button className="close-button" onClick={() => setSelected(null)}>
            ×
          </button>
          <h2>{selected.name}</h2>
          <p className="meta">{metaLine}</p>

          {/* The key now includes the photo count, so the gallery resets
              if photos are added or removed during an edit. */}
          <PhotoGallery
            key={`${selected.id}-${(selected.photos || []).length}`}
            photos={selected.photos}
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