import { supabase } from './lib/supabaseClient'
import { isDateValue } from './dateUtils'

const BUCKET = 'photos'

// Database row -> the shape the app uses.
// photos = file paths in storage, photoUrls = temporary viewing links.
function fromRow(row, urlMap = {}) {
  const paths = row.photos || []
  return {
    id: row.id,
    name: row.name,
    country: row.country || '',
    countryCode: row.country_code || '',
    lat: row.lat,
    lng: row.lng,
    visited: row.visited || '',
    note: row.note || '',
    photos: paths,
    photoUrls: paths.map((p) => urlMap[p] || ''),
    isPublic: row.is_public,
  }
}

function toRow(place, photoPaths) {
  return {
    name: place.name,
    country: place.country || null,
    country_code: place.countryCode || null,
    lat: place.lat,
    lng: place.lng,
    visited: isDateValue(place.visited) ? place.visited : null,
    note: place.note || null,
    photos: photoPaths,
    is_public: place.isPublic ?? false,
  }
}

// Asks Supabase for temporary links (valid one hour) to private files.
async function signUrls(paths) {
  if (paths.length === 0) return {}
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, 3600)
  if (error) throw error
  const map = {}
  data.forEach((item) => {
    if (item.signedUrl) map[item.path] = item.signedUrl
  })
  return map
}

async function removeFiles(paths) {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.error('Could not delete photo files:', error)
}

// Uploads the new photos and returns the final list of file paths.
// Photos that already have a path are kept as they are.
async function resolvePhotos(items, userId) {
  const paths = []
  const uploaded = []
  try {
    for (const item of items) {
      if (item.path) {
        paths.push(item.path)
        continue
      }
      const blob = await (await fetch(item.src)).blob()
      const path = `${userId}/${crypto.randomUUID()}.jpg`
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: 'image/jpeg' })
      if (error) throw error
      uploaded.push(path)
      paths.push(path)
    }
  } catch (err) {
    await removeFiles(uploaded) // don't leave half-uploaded files behind
    throw err
  }
  return { paths, uploaded }
}

export async function fetchPlaces(userId) {
  const { data, error } = await supabase
    .from('places')
    .select('*')
    .eq('user_id', userId)
    .order('created_at')
  if (error) throw error

  const allPaths = data.flatMap((row) => row.photos || [])
  const urlMap = await signUrls(allPaths).catch(() => ({}))
  return data.map((row) => fromRow(row, urlMap))
}

export async function addPlace(place, items, userId) {
  const { paths, uploaded } = await resolvePhotos(items, userId)
  let row
  try {
    const { data, error } = await supabase
      .from('places')
      .insert(toRow(place, paths))
      .select()
      .single()
    if (error) throw error
    row = data
  } catch (err) {
    await removeFiles(uploaded)
    throw err
  }
  return fromRow(row, await signUrls(paths).catch(() => ({})))
}

export async function editPlace(place, items, userId) {
  const { paths, uploaded } = await resolvePhotos(items, userId)
  let row
  try {
    const { data, error } = await supabase
      .from('places')
      .update(toRow(place, paths))
      .eq('id', place.id)
      .select()
      .single()
    if (error) throw error
    row = data
  } catch (err) {
    await removeFiles(uploaded)
    throw err
  }
  // Delete files for photos the user removed.
  const removed = (place.photos || []).filter((p) => !paths.includes(p))
  await removeFiles(removed)
  return fromRow(row, await signUrls(paths).catch(() => ({})))
}

export async function deletePlace(place) {
  const { error } = await supabase.from('places').delete().eq('id', place.id)
  if (error) throw error
  await removeFiles(place.photos || [])
}