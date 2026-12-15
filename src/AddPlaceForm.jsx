import { useState } from 'react'

// The blank starting values for the form.
const emptyForm = {
  name: '',
  country: '',
  coords: '',
  visited: '',
  note: '',
}

// "props" are the things App.jsx hands to this component.
// onAdd = what to do with a finished place, onCancel = what to do on Cancel.
function AddPlaceForm({ onAdd, onCancel }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  // Runs every time you type in any field. event.target tells us
  // which field changed (by its name) and its new value.
  function handleChange(event) {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
  }

  // Runs when you press the Add button.
  function handleSubmit(event) {
    event.preventDefault() // stops the browser from reloading the page

    if (!form.name.trim()) {
      setError('Please enter a place name.')
      return
    }

    // Turn "48.8566, 2.3522" into two numbers.
    const parts = form.coords.split(',')
    const lat = parseFloat(parts[0])
    const lng = parseFloat(parts[1])

    if (parts.length !== 2 || Number.isNaN(lat) || Number.isNaN(lng)) {
      setError('Coordinates should look like: 48.8566, 2.3522')
      return
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Latitude must be -90 to 90 and longitude -180 to 180.')
      return
    }

    onAdd({
      id: Date.now(), // a unique number: the current time in milliseconds
      name: form.name.trim(),
      country: form.country.trim(),
      lat,
      lng,
      visited: form.visited.trim(),
      note: form.note.trim(),
    })

    setForm(emptyForm)
    setError('')
  }

  return (
    <form className="form-panel" onSubmit={handleSubmit}>
      <h2>Add a place</h2>

      <label>
        Place name
        <input name="name" value={form.name} onChange={handleChange} placeholder="Paris" />
      </label>

      <label>
        Country
        <input name="country" value={form.country} onChange={handleChange} placeholder="France" />
      </label>

      <label>
        Coordinates
        <input name="coords" value={form.coords} onChange={handleChange} placeholder="48.8566, 2.3522" />
      </label>
      <p className="hint">
        In Google Maps, right-click a spot and click the numbers at the top of
        the menu. That copies the coordinates. Paste them here.
      </p>

      <label>
        When did you visit?
        <input name="visited" value={form.visited} onChange={handleChange} placeholder="June 2023" />
      </label>

      <label>
        Memory
        <textarea name="note" value={form.note} onChange={handleChange} rows="3" placeholder="What do you remember?" />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-buttons">
        <button type="submit">Add to globe</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default AddPlaceForm