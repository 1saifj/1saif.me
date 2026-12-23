import React from 'react'

// The night band every inner page opens with. Its children sit in the .split columns (see .page-head in index.css).
export const PageHead: React.FC<React.PropsWithChildren> = ({ children }) => (
  <header className="page-head night"><div className="wrap split page-head-body">{children}</div></header>
)
