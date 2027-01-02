import { useEffect, useState } from 'react'
import {
  searchUsers,
  getFollowing,
  getCounts,
  followUser,
  unfollowUser,
} from './socialApi'

function PeoplePanel({ userId, onClose, onVisit }) {  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searched, setSearched] = useState(false)
  const [following, setFollowing] = useState([])
  const [counts, setCounts] = useState({ followers: 0, following: 0 })
  const [message, setMessage] = useState('')

  const followingIds = following.map((p) => p.id)

  // Load who you follow and your counts when the panel opens.
  useEffect(() => {
    Promise.all([getFollowing(userId), getCounts(userId)])
      .then(([list, c]) => {
        setFollowing(list)
        setCounts(c)
      })
      .catch((err) => {
        console.error(err)
        setMessage("Couldn't load your people. Try again.")
      })
  }, [userId])

  async function handleSearch() {
    setMessage('')
    try {
      setResults(await searchUsers(query, userId))
      setSearched(true)
    } catch (err) {
      console.error(err)
      setMessage('Search failed. Try again.')
    }
  }

  async function handleFollow(person) {
    try {
      await followUser(person.id)
      setFollowing((current) => [...current, person])
      setCounts((c) => ({ ...c, following: c.following + 1 }))
    } catch (err) {
      console.error(err)
      setMessage("Couldn't follow. Try again.")
    }
  }

  async function handleUnfollow(person) {
    try {
      await unfollowUser(userId, person.id)
      setFollowing((current) => current.filter((p) => p.id !== person.id))
      setCounts((c) => ({ ...c, following: c.following - 1 }))
    } catch (err) {
      console.error(err)
      setMessage("Couldn't unfollow. Try again.")
    }
  }

  return (
    <div className="people-panel">
      <button className="close-button" onClick={onClose}>
        ×
      </button>
      <h2>People</h2>
      <p className="meta">
        {counts.followers} followers · {counts.following} following
      </p>

      <div className="search-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Search usernames"
        />
        <button className="search-button" onClick={handleSearch}>
          Search
        </button>
      </div>

      {message && <p className="error">{message}</p>}

      {results.map((person) => (
        <div className="person-row" key={person.id}>
          <button className="link-button" onClick={() => onVisit(person)}>@{person.username}</button>
          {followingIds.includes(person.id) ? (
            <button onClick={() => handleUnfollow(person)}>Unfollow</button>
          ) : (
            <button className="primary" onClick={() => handleFollow(person)}>
              Follow
            </button>
          )}
        </div>
      ))}

      {searched && results.length === 0 && (
        <p className="hint">No one found.</p>
      )}

      <h3>Following</h3>
      {following.length === 0 && <p className="hint">You're not following anyone yet.</p>}
      {following.map((person) => (
        <div className="person-row" key={person.id}>
          <button className="link-button" onClick={() => onVisit(person)}>@{person.username}</button>
          <button onClick={() => handleUnfollow(person)}>Unfollow</button>
        </div>
      ))}
    </div>
  )
}

export default PeoplePanel