import React from 'react'

// Crédito visível de uma foto do registro (src/lib/photos.js).
// Usa link apenas quando a fonte original está registrada.
export default function PhotoCredit({ photo, className = '' }) {
  if (!photo?.credit) return null

  return (
    <p className={`photo-credit ${className}`}>
      <span>Foto:</span>
      {photo.sourceUrl ? (
        <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
          {photo.credit}
        </a>
      ) : (
        <span>{photo.credit}</span>
      )}
      {photo.license && <span>· {photo.license}</span>}
    </p>
  )
}
