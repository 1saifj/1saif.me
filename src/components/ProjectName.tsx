import React from 'react'

/** A package name is one long word, so a line may end after its underscores. */
export const ProjectName: React.FC<{ name: string }> = ({ name }) => (
  <>{name.split('_').map((part, i) => i ? <React.Fragment key={part}>_<wbr />{part}</React.Fragment> : part)}</>
)
