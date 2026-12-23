/// <reference types="vite/client" />
import 'react'

// Inline styles may set the stylesheet's own custom properties.
declare module 'react' {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined
  }
}
