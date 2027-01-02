import { useId, useMemo } from 'react'
import { geoOrthographic, geoPath, geoDistance } from 'd3-geo'
import { feature } from 'topojson-client'
import worldData from 'world-atlas/land-110m.json'

// Converted once, when the app loads.
const land = feature(worldData, worldData.objects.land)

// A small flat drawing of the Earth, turned to face "center",
// with an orange dot for each place.
function MiniGlobe({ size = 120, places = [], center = null }) {
  const gradientId = 'ocean' + useId().replace(/:/g, '')
  const r = size / 2

  const lat = center ? center.lat : 20
  const lng = center ? center.lng : 0

  const { landPath, dots } = useMemo(() => {
    const projection = geoOrthographic()
      .rotate([-lng, -lat])
      .translate([r, r])
      .scale(r - 2)
      .clipAngle(90)

    // Only draw dots on the side facing us.
    const visible = places
      .filter((p) => geoDistance([p.lng, p.lat], [lng, lat]) < Math.PI / 2 - 0.05)
      .map((p) => projection([p.lng, p.lat]))

    return { landPath: geoPath(projection)(land), dots: visible }
  }, [places, lat, lng, r])

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#1f4f8f" />
          <stop offset="100%" stopColor="#07122b" />
        </radialGradient>
      </defs>
      <circle cx={r} cy={r} r={r - 2} fill={`url(#${gradientId})`} />
      <path d={landPath} fill="#3f7d58" opacity="0.9" />
      {dots.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={Math.max(2, size / 40)}
          fill="#ffb347"
          stroke="#0b1020"
          strokeWidth="0.8"
        />
      ))}
      <circle
        cx={r}
        cy={r}
        r={r - 2}
        fill="none"
        stroke="rgba(255,255,255,0.25)"
      />
    </svg>
  )
}

export default MiniGlobe