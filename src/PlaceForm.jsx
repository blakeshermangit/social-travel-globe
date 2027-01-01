import { useState } from 'react'
import { compressImage } from './imageUtils'
import { isDateValue } from './dateUtils'

const emptyForm = {
  name: '',
  visited: '',
  note: '',
}

const MAX_PHOTOS = 4

// "place" is optional. If App hands us one, we are EDITING it.
// If not, we are ADDING a new one.
// onSave is called with the finished place; onCancel closes the form.
function PlaceForm({ place, onSave, onCancel }) {
  const editing = Boolean(place)

  // The () => ... form means "work out the starting value once".
  const [form, setForm] = useState(() =>
    place
      ? {
          name: place.name || '',
          visited: place.visited || '',
          note: place.note || '',
        }
      : emptyForm
  )

  // When editing, the location is already known, so we start with it chosen.
  const [chosen, setChosen] = useState(() =>
    place
      ? {
          lat: place.lat,
          lng: place.lng,
          country: place.country || '',
          countryCode: place.countryCode || '',
          label: [place.name, place.country].filter(Boolean).join(', '),
        }
      : null
  )

  // Each photo is { id, path, src }. path is null until it's uploaded.
  const [photos, setPhotos] = useState(() =>
    place
      ? (place.photos || []).map((path, i) => ({
          id: path,
          path,
          src: (place.photoUrls || [])[i],
        }))
      : []
  )

  const [isPublic, setIsPublic] = useState(() => (place ? place.isPublic : false))
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  // True when the saved date is old free text like "June 2023".
  const legacyDate = form.visited !== '' && !isDateValue(form.visited)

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

  async function handlePhotos(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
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

    for (const file of files.slice(0, room)) {
      try {
                added.push({
          id: crypto.randomUUID(),
          path: null,
          src: await compressImage(file),
        })
      } catch (err) {
        console.error(err)
        skipped += 1
      }
    }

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

    // "...place" copies every field the place already had, then the lines
    // after it overwrite the ones the form controls. When adding, "place"
    // is undefined and the spread does nothing.
    onSave({
      ...place,
      id: editing ? place.id : Date.now(),
      name: form.name.trim(),
      country: chosen.country,
      countryCode: chosen.countryCode,
      lat: chosen.lat,
      lng: chosen.lng,
      visited: form.visited,
      note: form.note.trim(),
      photoItems: photos,
      isPublic
    })
  }

  return (
    <form className="form-panel" onSubmit={handleSubmit}>
      <h2>{editing ? 'Edit place' : 'Add a place'}</h2>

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
          {editing ? (
            <span className="chosen-note">
              To move this place, remove it and add it again.
            </span>
          ) : (
            <button type="button" onClick={handleChangePlace}>
              Change place
            </button>
          )}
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
          type="date"
          name="visited"
          value={isDateValue(form.visited) ? form.visited : ''}
          onChange={handleChange}
        />
      </label>

      {legacyDate && (
        <p className="hint">
          Previously entered as "{form.visited}". Pick a date above to replace it.
        </p>
      )}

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
          {photos.map((item, i) => (
            <div className="thumb" key={item.i}>
              <img src={item.src} alt={`Selected photo ${i + 1}`} />
              <button type="button" onClick={() => removePhoto(i)}>
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
        />
        Make this place public
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-buttons">
        <button type="submit" disabled={processing}>
          {editing ? 'Save changes' : 'Add to globe'}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <p className="credit">Place search © OpenStreetMap contributors</p>
    </form>
  )
}

export default PlaceForm