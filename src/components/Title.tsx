import React from 'react'
import { ProjectName } from './ProjectName'

/** The title of a page, as large as the page takes: its longest word fits the width, and all of it about half of the height. */
export const Title: React.FC<{ text: string; lang?: string }> = ({ text, lang }) => (
  <h1 className="title" lang={lang} style={{ '--word': Math.max(...text.split(/[\s_-]+/).map(word => word.length)), '--fit': (1 / Math.sqrt(text.length)).toFixed(3) }}><ProjectName name={text} /></h1>
)
