import { useState } from 'react'
import { compressImage } from './imageUtils' // NEW

const emptyForm = {
  name: '',
  visited: '',
  note: '',
}

// NEW: the most photos allowed on one place for now.
const MAX_PHOTOS = 4

function AddPlaceForm({ onAdd, onCancel }) {
  const [form, setForm] = useState(emptyForm)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [chosen, setChosen] = useState(null)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  // NEW: the shrunken photos for this place, and whether we're busy shrinking.
  const [photos, setPhotos] = useState([])
  const [processing, setProcessing] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
  }

  async function handleSearch() {
    const text = query.trim()
    if (!text) return

    setSearching(true)
    setError('')
    setResults([])

    try {
      const url =
        'https://nominatim.openstreetmap.org/search?' +
        new URLSearchParams({
          q: text,
          format: 'jsonv2',
          addressdetails: '1',
          limit: '5',
        })

      const response = await fetch(url)
      if (!response.ok) {
        throw new Error('Search failed')
      }
      const data = await response.json()

      if (data.length === 0) {
        setError('No matches. Try another spelling, or add the country.')
      }
      setResults(data)
    } catch (err) {
      console.error(err)
      setError('Search is unavailable right now. Try again in a moment.')
    }

    setSearching(false)
  }

  function handleChoose(result) {
    const shortName = result.name || result.display_name.split(',')[0]

    setChosen({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      country: result.address?.country || '',
      countryCode: (result.address?.country_code || '').toUpperCase(),
      label: result.display_name,
    })
    setForm({ ...form, name: shortName })
    setResults([])
    setError('')
  }

  function handleChangePlace() {
    setChosen(null)
    setQuery('')
  }

  // NEW: runs when you pick photo files.
  async function handlePhotos(event) {
    const files = Array.from(event.target.files)
    event.target.value = '' // lets you pick the same file again later
    if (files.length === 0) return

    const room = MAX_PHOTOS - photos.length
    if (room <= 0) {
      setError(`Up to ${MAX_PHOTOS} photos per place for now.`)
      return
    }

    setProcessing(true)
    setError('')

    const added = []
    let skipped = 0

    // Shrink the photos one at a time.
    for (const file of files.slice(0, room)) {
      try {
        added.push(await compressImage(file))
      } catch (err) {
        console.error(err)
        skipped += 1
      }
    }

    // The (current) => ... form always uses the latest list of photos.
    setPhotos((current) => [...current, ...added])

    if (skipped > 0) {
      setError(
        "Some files couldn't be read. Phone HEIC photos often aren't supported; try a JPG or PNG."
      )
    } else if (files.length > room) {
      setError(`Only ${MAX_PHOTOS} photos per place for now, so extras were skipped.`)
    }

    setProcessing(false)
  }

  // NEW: removes one photo from the list by its position.
  function removePhoto(position) {
    setPhotos(photos.filter((photo, i) => i !== position))
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!chosen) {
      setError('Search for a place and pick one of the results first.')
      return
    }
    if (!form.name.trim()) {
      setError('Please enter a place name.')
      return
    }

    onAdd({
      id: Date.now(),
      name: form.name.trim(),
      country: chosen.country,
      countryCode: chosen.countryCode,
      lat: chosen.lat,
      lng: chosen.lng,
      visited: form.visited.trim(),
      note: form.note.trim(),
      photos, // NEW
    })

    setForm(emptyForm)
    setChosen(null)
    setQuery('')
    setPhotos([]) // NEW
    setError('')
  }

  return (
    <form className="form-panel" onSubmit={handleSubmit}>
      <h2>Add a place</h2>

      {!chosen && (
        <>
          <label>
            Search for a place
            <div className="search-row">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleSearch()
                  }
                }}
                placeholder="Paris, Eiffel Tower, Detroit..."
              />
              <button
                type="button"
                className="search-button"
                onClick={handleSearch}
                disabled={searching}
              >
                {searching ? '...' : 'Search'}
              </button>
            </div>
          </label>

          {results.length > 0 && (
            <ul className="result-list">
              {results.map((result) => (
                <li key={result.place_id}>
                  <button type="button" onClick={() => handleChoose(result)}>
                    {result.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {chosen && (
        <div className="chosen">
          <p>{chosen.label}</p>
          <button type="button" onClick={handleChangePlace}>
            Change place
          </button>
        </div>
      )}

      <label>
        Name on your globe
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Fills in when you pick a result"
        />
      </label>

      <label>
        When did you visit?
        <input
          name="visited"
          value={form.visited}
          onChange={handleChange}
          placeholder="June 2023"
        />
      </label>

      <label>
        Memory
        <textarea
          name="note"
          value={form.note}
          onChange={handleChange}
          rows="3"
          placeholder="What do you remember?"
        />
      </label>

      {/* NEW: photo picker and thumbnails */}
      <label>
        Photos (up to {MAX_PHOTOS})
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handlePhotos}
          disabled={processing}
        />
      </label>

      {processing && <p className="hint">Preparing photos...</p>}

      {photos.length > 0 && (
        <div className="thumb-row">
          {photos.map((src, i) => (
            <div className="thumb" key={i}>
              <img src={src} alt={`Selected photo ${i + 1}`} />
              <button type="button" onClick={() => removePhoto(i)}>
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="form-buttons">
        <button type="submit" disabled={processing}>
          Add to globe
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <p className="credit">Place search © OpenStreetMap contributors</p>
    </form>
  )
}

export default AddPlaceForm