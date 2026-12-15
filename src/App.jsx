import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { samplePlaces } from './places'

function App() {
  const globeRef = useRef()

  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  // NEW: remembers which place is currently selected.
  // null means "nothing selected".
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // CHANGED: the globe spins only while nothing is selected.
  // The [selected] at the end means "run this again whenever
  // selected changes".
  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = selected === null
    controls.autoRotateSpeed = 0.5
  }, [selected])

  // NEW: runs when a pin is clicked. It receives the clicked place.
  function handlePointClick(place) {
    setSelected(place)
    globeRef.current.pointOfView(
      { lat: place.lat, lng: place.lng, altitude: 1.8 },
      1000
    )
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
        pointsData={samplePlaces}
        pointLat="lat"
        pointLng="lng"
        pointColor={() => '#ffb347'}
        pointAltitude={0.06}
        pointRadius={0.4}
        pointLabel="name"
        onPointClick={handlePointClick}
      />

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
        </div>
      )}
    </>
  )
}

export default App