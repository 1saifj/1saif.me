import React from 'react'
import { useLanguage } from '../i18n/language'

const widths = [800, 1600, 2560]

/** The public start page of a project, in the reader's language. The files are in public/projects: <name>-<width>.avif, and <name>.webp for older browsers. */
export const Shot: React.FC<{ image: string; alt: string; sizes: string; first?: boolean }> = ({ image, alt, sizes, first }) => {
  const { language } = useLanguage()
  const name = image.replace('.webp', language === 'ar' ? '-ar' : '')

  return (
    <picture>
      <source type="image/avif" srcSet={widths.map(width => `${name}-${width}.avif ${width}w`).join(', ')} sizes={sizes} />
      <img src={`${name}.webp`} alt={alt} width="1600" height="890" loading={first ? undefined : 'lazy'} decoding="async" />
    </picture>
  )
}
