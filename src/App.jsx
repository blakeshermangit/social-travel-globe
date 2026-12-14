import { useEffect, useRef, useState } from 'react'
import Globe from 'react-globe.gl'

function App() {
  // A "ref" is a handle that lets us reach into the globe and control it.
  const globeRef = useRef()

  // "State" is data React watches. When it changes, the screen redraws.
  // We store the window size so the globe always fills the screen.
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  // This runs once, when the app first appears. It listens for the
  // window being resized and updates the size.
  useEffect(() => {
    function handleResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // This runs once too. It turns on slow automatic rotation.
  useEffect(() => {
    const controls = globeRef.current.controls()
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.5
  }, [])

  return (
    <Globe
      ref={globeRef}
      width={size.width}
      height={size.height}
      globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
      bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
      backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
    />
  )
}

export default App