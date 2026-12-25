// Checks whether text looks like a date-picker value, e.g. "2023-06-14".
export function isDateValue(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '')
}

// Turns saved text into something nice to read.
// "2023-06-14" becomes "June 14, 2023".
// Older free-text values like "June 2023" are shown unchanged.
export function formatVisited(value) {
  if (!value) return ''

  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value)
  if (!match) return value

  const year = Number(match[1])
  const month = Number(match[2]) - 1 // JavaScript counts months from 0

  if (match[3]) {
    // Building the date from parts avoids the time zone off-by-one-day bug.
    return new Date(year, month, Number(match[3])).toLocaleDateString(
      undefined,
      { year: 'numeric', month: 'long', day: 'numeric' }
    )
  }

  return new Date(year, month, 1).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
  })
}