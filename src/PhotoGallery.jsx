import { useState } from 'react'

// Shows one photo at a time with arrows. Click the photo to see it big.
function PhotoGallery({ photos }) {
  const [index, setIndex] = useState(0)
  const [enlarged, setEnlarged] = useState(false)

  // No photos? Show nothing at all.
  if (!photos || photos.length === 0) return null

  function showPrevious() {
    // The % keeps the number looping around instead of going past the ends.
    setIndex((index - 1 + photos.length) % photos.length)
  }

  function showNext() {
    setIndex((index + 1) % photos.length)
  }

  return (
    <>
      <div className="gallery">
        <img
          src={photos[index]}
          alt={`Travel photo ${index + 1}`}
          onClick={() => setEnlarged(true)}
        />

        {photos.length > 1 && (
          <>
            <button className="gallery-nav prev" onClick={showPrevious}>
              ‹
            </button>
            <button className="gallery-nav next" onClick={showNext}>
              ›
            </button>
            <span className="gallery-count">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {enlarged && (
        <div className="lightbox" onClick={() => setEnlarged(false)}>
          <img src={photos[index]} alt={`Travel photo ${index + 1}`} />
        </div>
      )}
    </>
  )
}

export default PhotoGallery