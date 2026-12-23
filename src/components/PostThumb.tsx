import React from 'react'

// Small WebP figure generated from the post's featured image (public/articles/thumbs).
export const PostThumb: React.FC<{ src?: string }> = ({ src }) => {
  if (!src) return null
  const name = src.split('/').pop()?.replace(/\.\w+$/, '')

  return <img className="notebook-post-thumb" src={`/articles/thumbs/${name}.webp`} srcSet={`/articles/thumbs/${name}-144.webp 144w, /articles/thumbs/${name}.webp 384w`} sizes="(min-width: 1000px) 168px, 144px" alt="" width="168" height="112" loading="lazy" decoding="async" />
}
