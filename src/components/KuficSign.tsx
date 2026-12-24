import React from 'react'

const strokes = ['tail', 'head', 'stem', undefined, undefined, undefined, undefined]

/** سيف in boxes, so it takes the proportions of any screen. The rules are in index.html (.sign). */
export const KuficSign: React.FC = () => (
  <div className="sign" aria-hidden="true">
    {strokes.map((part, i) => <i key={i} className={part} style={{ '--n': i }} />)}
    <i className="lid" />
    <i className="lid" />
    <i className="base" />
    <i className="dot" />
    <i className="dot" />
    <i className="dot" />
  </div>
)
