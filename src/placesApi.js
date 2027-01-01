import { supabase } from './lib/supabaseClient'
import { isDateValue } from './dateUtils'

// Database row -> the shape the app uses.
// (The database uses country_code; the app uses countryCode.)
function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    country: row.country || '',
    countryCode: row.country_code || '',
    lat: row.lat,
    lng: row.lng,
    visited: row.visited || '',
    note: row.note || '',
    photos: row.photos || [],
  }
}

// App place -> database row. user_id fills itself in from the login.
function toRow(place) {
  return {
    name: place.name,
    country: place.country || null,
    country_code: place.countryCode || null,
    lat: place.lat,
    lng: place.lng,
    visited: isDateValue(place.visited) ? place.visited : null,
    note: place.note || null,
    photos: place.photos || [],
  }
}

export async function fetchPlaces() {
  const { data, error } = await supabase
    .from('places')
    .select('*')
    .order('created_at')
  if (error) throw error
  return data.map(fromRow)
}

export async function insertPlace(place) {
  const { data, error } = await supabase
    .from('places')
    .insert(toRow(place))
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function updatePlaceRow(place) {
  const { data, error } = await supabase
    .from('places')
    .update(toRow(place))
    .eq('id', place.id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function deletePlaceRow(id) {
  const { error } = await supabase.from('places').delete().eq('id', id)
  if (error) throw error
}