export interface Project {
  order: number
  name: string
  description: string
  url?: string
  language: 'typescript' | 'javascript' | 'rust' | 'haskell' | 'go' | 'dart' | 'ocaml'
  wip: boolean
  isPrivate: boolean
  sourceType: 'open-source' | 'private' | 'company'
  role?: string
  impact?: string
  // Its site as it is now: workers/live adds the language and, for phones, -phone to this address.
  image?: string
  imageAlt?: string
  // Arabic display text; slugs and links always use the English name.
  ar?: { name?: string; description?: string; role?: string; impact?: string; imageAlt?: string }
}
