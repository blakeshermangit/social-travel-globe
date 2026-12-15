import { useState } from 'react'

// The blank starting values for the text fields.
const emptyForm = {
  name: '',
  visited: '',
  note: '',
}

function AddPlaceForm({ onAdd, onCancel }) {
  const [form, setForm] = useState(emptyForm)

  // What you typed into the search box.
  const [query, setQuery] = useState('')
  // The list of matches that came back from the search.
  const [results, setResults] = useState([])
  // The match you picked (holds the coordinates and country).
  const [chosen, setChosen] = useState(null)
  // True while we're waiting for the search to answer.
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
  }

  // Sends the search to Nominatim. "async" lets us use "await" below.
  async function handleSearch() {
    const text = query.trim()
    if (!text) return

    setSearching(true)
    setError('')
    setResults([])

    try {
      // URLSearchParams safely builds the "?q=...&format=..." part.
      const url =
        'https://nominatim.openstreetmap.org/search?' +
        new URLSearchParams({
          q: text,
          format: 'jsonv2',
          addressdetails: '1', // also give us the country
          limit: '5', // at most 5 matches
        })

      // "await" pauses here until the internet answers.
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

  // Runs when you click one of the search results.
  function handleChoose(result) {
    // Nominatim sends lat/lon as text, so we convert them to numbers.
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

  // Lets you go back and search again.
  function handleChange_place() {
    setChosen(null)
    setQuery('')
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
    })

    setForm(emptyForm)
    setChosen(null)
    setQuery('')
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
                  // Enter would normally submit the whole form.
                  // Here we make it run the search instead.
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
          <button type="button" onClick={handleChange_place}>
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

      {error && <p className="error">{error}</p>}

      <div className="form-buttons">
        <button type="submit">Add to globe</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <p className="credit">Place search © OpenStreetMap contributors</p>
    </form>
  )
}

export default AddPlaceForm