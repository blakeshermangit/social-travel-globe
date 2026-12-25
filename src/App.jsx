import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { samplePlaces } from './places'
import AddPlaceForm from './AddPlaceForm'
import PhotoGallery from './PhotoGallery' // NEW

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

// NEW: saves the list. Gives back true if it worked, false if the
// browser refused (for example, because storage is full).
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

  // NEW: true when the last save didn't work.
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = selected === null
    controls.autoRotateSpeed = 0.5
  }, [selected])

  // NEW: one place that both updates the screen AND saves.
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

  function handleRemovePlace(id) {
    updatePlaces(places.filter((place) => place.id !== id))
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

      {/* NEW: warning if saving failed */}
      {saveFailed && (
        <div className="warning-banner">
          Your browser's storage is full, so your latest change won't be
          remembered after a refresh. Remove a photo or a place to free space.
        </div>
      )}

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

          {/* NEW: the key makes the gallery start fresh for each place */}
          <PhotoGallery key={selected.id} photos={selected.photos} />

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