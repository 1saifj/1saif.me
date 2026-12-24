import React from 'react'

/** The opening of a page: its title, and what goes with it. */
export const PageHead: React.FC<React.PropsWithChildren> = ({ children }) => <header className="wrap page-head">{children}</header>
