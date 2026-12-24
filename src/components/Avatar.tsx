import React from 'react'

export interface Author {
  id: number
  login: string
  name: string | null
}

// The ID is enough for GitHub's avatar CDN, so the site stores no picture URL.
const avatarUrl = (id: number, size: number) => `https://avatars.githubusercontent.com/u/${id}?s=${size * 2}&v=4`

// A picture that does not load leaves the first letter of the name.
export const Avatar: React.FC<{ author: Author; size: number }> = ({ author, size }) => (
  <span className="avatar" data-letter={Array.from(author.name || author.login)[0]} aria-hidden="true">
    {/* GitHub serves the picture; no-referrer keeps the post address from it. */}
    <img src={avatarUrl(author.id, size)} alt="" width={size} height={size} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />
  </span>
)
