import React from 'react'
import { ProjectName } from './ProjectName'

/** The title of a page. Its longest word fits its column. */
export const Title: React.FC<{ text: string; lang?: string }> = ({ text, lang }) => (
  <h1 className="title" lang={lang} style={{ '--word': Math.max(...text.split(/[\s_-]+/).map(word => word.length)) }}><ProjectName name={text} /></h1>
)
