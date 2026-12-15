import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { samplePlaces } from './places'
import AddPlaceForm from './AddPlaceForm'

// The name we save under in the browser's storage.
const STORAGE_KEY = 'travel-globe-places'

// Looks for saved places. If there are none (first visit), use the samples.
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

function App() {
  const globeRef = useRef()

  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  // NEW: the list of places is now state, starting with the samples.
  const [places, setPlaces] = useState(loadPlaces)

  const [selected, setSelected] = useState(null)

  // NEW: is the "Add a place" form showing?
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Saves the places to the browser every time the list changes.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(places))
    } catch (error) {
      console.error('Could not save places:', error)
    }
  }, [places])

  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = selected === null
    controls.autoRotateSpeed = 0.5
  }, [selected])

  // Fly to a place and select it. Used by clicks and by newly added places.
  function focusPlace(place) {
    setSelected(place)
    globeRef.current.pointOfView(
      { lat: place.lat, lng: place.lng, altitude: 1.8 },
      1000
    )
  }

  // NEW: add a place. [...places, newPlace] makes a new list with the
  // old places plus the new one at the end.
  function handleAddPlace(newPlace) {
    setPlaces([...places, newPlace])
    setFormOpen(false)
    focusPlace(newPlace)
  }

  // NEW: remove a place. filter keeps every place EXCEPT the one with
  // the matching id.
  function handleRemovePlace(id) {
    setPlaces(places.filter((place) => place.id !== id))
    setSelected(null)
  }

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

      {!formOpen && (
        <button className="add-button" onClick={() => setFormOpen(true)}>
          + Add place
        </button>
      )}

      {formOpen && (
        <AddPlaceForm
          onAdd={handleAddPlace}
          onCancel={() => setFormOpen(false)}
        />
      )}

      {selected && (
        <div className="info-panel">
          <button className="close-button" onClick={() => setSelected(null)}>
            ×
          </button>
          <h2>{selected.name}</h2>
          <p className="meta">
            {selected.country} · {selected.visited}
          </p>
          <p>{selected.note}</p>
          <button
            className="remove-button"
            onClick={() => handleRemovePlace(selected.id)}
          >
            Remove from globe
          </button>
        </div>
      )}
    </>
  )
}

export default App