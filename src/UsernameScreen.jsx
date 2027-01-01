import { useState } from 'react'
import { saveUsername } from './profileApi'

function UsernameScreen({ userId, onDone }) {
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const name = username.trim().toLowerCase()

    if (!/^[a-z0-9_]{3,20}$/.test(name)) {
      setMessage('Use 3 to 20 characters: letters, numbers, or underscores.')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      onDone(await saveUsername(userId, name))
    } catch (err) {
      console.error(err)
      setMessage(
        err.code === '23505'
          ? 'That username is taken. Try another.'
          : "Couldn't save your username. Please try again."
      )
    }
    setBusy(false)
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Pick a username</h1>
        <p className="auth-tagline">This is how others will find you.</p>

        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="blake_travels"
            autoFocus
          />
        </label>

        {message && <p className="auth-message">{message}</p>}

        <button type="submit" disabled={busy}>
          {busy ? '...' : 'Continue'}
        </button>
      </form>
    </div>
  )
}

export default UsernameScreen