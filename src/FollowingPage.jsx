import { useEffect, useState } from 'react'
import MiniGlobe from './MiniGlobe'
import { getFollowing, getPublicPlaceSummaries } from './socialApi'

function FollowingPage({ userId, onClose, onVisit }) {
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      const following = await getFollowing(userId)
      const summaries = await getPublicPlaceSummaries(following.map((p) => p.id))

      const built = following.map((person) => {
        const mine = summaries.filter((s) => s.user_id === person.id)
        // Face the globe toward their most recently added place.
        const latest = [...mine].sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        )[0]

        return {
          person,
          places: mine.map((s) => ({ lat: s.lat, lng: s.lng })),
          center: latest ? { lat: latest.lat, lng: latest.lng } : null,
          placeCount: mine.length,
          countryCount: new Set(mine.map((s) => s.country_code).filter(Boolean))
            .size,
        }
      })

      if (!cancelled) setCards(built)
    }

    load().catch((err) => {
      console.error(err)
      if (!cancelled) setError("Couldn't load your following list.")
    })

    return () => {
      cancelled = true
    }
  }, [userId])

  return (
    <div className="following-page">
      <div className="following-header">
        <h2>Following</h2>
        <button className="close-button" onClick={onClose}>
          ×
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {!cards && !error && <p className="hint">Loading...</p>}
      {cards && cards.length === 0 && (
        <p className="hint">
          You're not following anyone yet. Use People to find someone.
        </p>
      )}

      <div className="following-grid">
        {cards &&
          cards.map((card) => (
            <div className="follow-card" key={card.person.id}>
              <div className="avatar">
                {card.person.username.charAt(0).toUpperCase()}
              </div>
              <p className="follow-name">@{card.person.username}</p>
              <MiniGlobe
                size={120}
                places={card.places}
                center={card.center}
              />
              <p className="follow-stats">
                {card.countryCount} {card.countryCount === 1 ? 'country' : 'countries'}
                {' · '}
                {card.placeCount} {card.placeCount === 1 ? 'place' : 'places'}
              </p>
              <button onClick={() => onVisit(card.person)}>Visit globe</button>
            </div>
          ))}
      </div>

      <p className="hint following-note">Stats count public places only.</p>
    </div>
  )
}

export default FollowingPage