export type Tag = [name: 'meta' | 'link', attributes: [name: string, value: string][]]

export const meta = (name: string, content: string): Tag => ['meta', [[/^(og|article):/.test(name) ? 'property' : 'name', name], ['content', content]]]

export const link = (rel: string, href: string, ...more: [string, string][]): Tag => ['link', [['rel', rel], ...more, ['href', href]]]

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const titleHtml = (title: string) => `<title>${escape(title)}</title>`

export const tagHtml = ([name, attributes]: Tag) => `<${name} data-head="" ${attributes.map(([key, value]) => `${key}="${escape(value)}"`).join(' ')}>`

// The prerender (src/entry-server.tsx) takes the head of the page it has just rendered from here.
export const rendered = { head: '' }
