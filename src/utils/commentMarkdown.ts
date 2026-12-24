import { codeBlockHtml } from './markdownProcessor'

// Visitor text is untrusted, unlike the posts: everything is escaped first, then only these rules add
// markup. No raw HTML or images (a picture would load from any host); links go only to http(s) and are marked nofollow ugc.

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const link = (url: string, label: string) => `<a href="${url}" target="_blank" rel="nofollow ugc noopener noreferrer">${label}</a>`

const inline = (text: string) => text
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')

// The page has its own h2 for the comments, so "#" to "###" in a comment become h3 to h5.
const HEADING = /^(#{1,3}) +(.+?)(?: +#+)?$/

// A Markdown table's second line: dashes, optional colons, and at least one pipe.
const TABLE_RULE = /^(?=.*\|)[\s|:-]*-[\s|:-]*$/

// The start of a bullet, a number and a quote line. A bullet of dashes and pipes only is the rule of a table.
const [BULLET, NUMBER, QUOTE] = [/^ *[-*] (?![\s|:-]*$)/, /^ *(\d{1,9})\. /, /^&gt; ?/]

const kindOf = (line: string) => [BULLET, NUMBER, QUOTE].findIndex(start => start.test(line))

const items = (lines: string[], start: RegExp) => lines.map(line => `<li>${inline(line.replace(start, ''))}</li>`).join('')

const cells = (line: string, tag: 'th' | 'td') => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => `<${tag}>${inline(cell.trim())}</${tag}>`).join('')

export function commentToHtml(markdown: string): string {
  const held: string[] = []
  // A private-use character marks set-aside parts; it is stripped from the input first, so a comment cannot forge one.
  const hold = (html: string) => `\uE000${held.push(html) - 1}\uE000`

  // Code blocks first: codeBlockHtml escapes the code itself. The fence's title and line set are ignored.
  const text = escapeHtml(markdown.replace(/\uE000/g, '').replace(/\r\n?/g, '\n')
    .replace(/```(\w{0,20})[^\n]*\n([\s\S]*?)```/g, (_match, lang: string, code: string) => `\n\n${hold(codeBlockHtml(lang, '', code))}\n\n`))
    .replace(/`([^`\n]+)`/g, (_match, code: string) => hold(`<code>${code}</code>`))
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)\uE000]+)\)/g, (_match, label: string, url: string) => hold(link(url, label)))
    // A bare address becomes a link too; trailing punctuation, and a quote or & escaped above, stay outside it. No
    // address may swallow a held part, or that part's HTML would land inside an href.
    .replace(/(^|\s)(https?:\/\/[^\s<\uE000]+)/g, (match, space: string, address: string) => {
      const [, url, tail] = /^(.*?)((?:[.,;:!?)]|&(?:#39|quot|amp|lt|gt);)*)$/.exec(address) ?? []

      return /^https?:\/\/./.test(url) ? space + hold(link(url, url)) + tail : match
    })

  // Each heading is its own block, so the text right under it becomes a paragraph, as in the posts. A list and a quote
  // need no empty line around them either.
  const html = text.replace(/^#{1,3} .+$/gm, line => `\n\n${line}\n\n`)
    .split('\n').map((line, index, all) => index && kindOf(line) !== kindOf(all[index - 1]) ? `\n${line}` : line).join('\n')
    .trim().split(/\n{2,}/).map(block => {
    const lines = block.split('\n')
    const heading = HEADING.exec(block)

    if (heading) return `<h${heading[1].length + 2}>${inline(heading[2])}</h${heading[1].length + 2}>`

    // The same markup as the posts' tables, so they get the same styles and scroll on narrow screens.
    if (lines.length > 1 && lines[0].includes('|') && TABLE_RULE.test(lines[1])) {
      return `<div class="table-container"><table><thead><tr>${cells(lines[0], 'th')}</tr></thead><tbody>${lines.slice(2).map(line => `<tr>${cells(line, 'td')}</tr>`).join('')}</tbody></table></div>`
    }

    if (/^\uE000\d+\uE000$/.test(block.trim()) && held[Number(block.trim().slice(1, -1))].startsWith('<div')) return block.trim()

    if (BULLET.test(block)) return `<ul>${items(lines, BULLET)}</ul>`

    const number = NUMBER.exec(block)

    if (number) return `<ol${Number(number[1]) === 1 ? '' : ` start="${Number(number[1])}"`}>${items(lines, NUMBER)}</ol>`

    if (QUOTE.test(block)) return `<blockquote><p>${lines.map(line => inline(line.replace(QUOTE, ''))).join('<br>')}</p></blockquote>`

    return `<p>${lines.map(inline).join('<br>')}</p>`
  }).join('')

  // A link label may hold inline code, so a second pass restores what the first one uncovered.
  const restore = (value: string) => value.replace(/\uE000(\d+)\uE000/g, (_match, index: string) => held[Number(index)])

  return restore(restore(html))
}
