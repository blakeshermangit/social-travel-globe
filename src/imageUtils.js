// Shrinks a photo so it fits in browser storage.
// Takes the file you picked and gives back a small JPEG as text
// (a "data URL"), which can be saved and shown like any image.

export function compressImage(file, maxSize = 800, quality = 0.7) {
  // A "Promise" is JavaScript's way of saying "this will finish later".
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onerror = () => reject(new Error('Could not read file'))

    reader.onload = () => {
      const img = new Image()

      img.onerror = () => reject(new Error('Not a valid image'))

      img.onload = () => {
        // Work out how much to shrink. Never enlarge (max scale is 1).
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))

        // A canvas is an invisible drawing board. We draw the photo
        // onto it at the smaller size, then export it as a JPEG.
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas
          .getContext('2d')
          .drawImage(img, 0, 0, canvas.width, canvas.height)

        resolve(canvas.toDataURL('image/jpeg', quality))
      }

      img.src = reader.result
    }

    reader.readAsDataURL(file)
  })
}