/// <reference types="vite/client" />
import 'react'

declare global {
  /** The month of the build, set in vite.config.ts. */
  const BUILD_MONTH: number
}

// Inline styles may set the stylesheet's own custom properties.
declare module 'react' {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined
  }
}
