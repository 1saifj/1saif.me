# 1saif.me

The personal site of Saif Aljanahi: work, writing and résumé, in English and Arabic. Live at [1saif.me](https://1saif.me).

## Stack

- Vite, React 18, TypeScript, React Router, plain CSS
- Every route is prerendered to static HTML at build time (`scripts/prerender.mjs`), then hydrated in the browser
- Arabic pages live under `/ar`, right to left, with their own fonts
- Hosted on Cloudflare Pages. Headers and redirects are in `public/_headers` and `public/_redirects`

## Look

- Tokens and shared styles are inline in `index.html`, because the first paint must not wait for a stylesheet. Inner pages add `src/index.css`
- White, ink and one red. The red is for the three dots, thin lines and small marks, never for an area or for text
- The mark is سيف in square Kufic: `src/components/KuficMark.tsx` is the small one, and `src/components/KuficSign.tsx` with the `.sign` rules in `index.html` is the large one, made of boxes that take the size of their place
- `public/favicon.svg` is the first letter of the mark
- Noto Kufi Arabic sets Arabic headings, Vazirmatn sets Arabic text and Inter sets English text. Kufam sets the English name and short titles
- The share cards are the first screen of the built home page. After a change to it or to the favicon, run `npm run build && node scripts/og-card.mjs` to redraw the cards and the icons (needs Chrome)

## Content

- Articles are Markdown files in `content/articles/`, listed in `src/data/blogs.ts`
- Case studies are Markdown files in `content/projects/`, with Arabic versions in `content/projects/ar/`
- Topics are in `src/data/topics.ts`: tags, a name and an intro in both languages. Each has a page at `/blog/topic/<slug>` and needs at least three posts
- `searchTitle` in `src/data/blogs.ts` is a post's title in search results, for a title that lacks the words people search for
- The sitemap and the RSS, Atom and JSON feeds are generated on every build
- The text of a post is English under `/ar` too. That page names the English one as canonical and is not in the sitemap, and the build stops when the two disagree

## Commands

```bash
npm install
npm run dev          # dev server, for this computer only (a phone: npm run dev -- --host)
npm run build        # sitemap, feeds, Vite build, prerender into dist/
npm run preview      # serve dist/ on port 4173
npm test             # unit tests (Vitest)
npm run typecheck
npm run lint
npm run insights     # page speed and view splits from Analytics Engine (README, Activity)
```

Node 22.13 or newer: the Worker tests run their SQL on `node:sqlite`.

## Deploys

| What | Runs when | How |
| --- | --- | --- |
| The site | Every push to `main` | Cloudflare Pages project `1saif-me` builds with `npm run build` and serves `dist` |
| The contact Worker | A push to `main` that changes `workers/contact/*` | Cloudflare Workers Builds on the `1saif-contact` Worker: build command `npx vitest run workers`, deploy command `npx wrangler deploy -c workers/contact/wrangler.jsonc` |
| The reactions Worker | A push to `main` that changes `workers/reactions/*` or `src/utils/slugUtils.ts` | Cloudflare Workers Builds on the `1saif-reactions` Worker: build command `npx vitest run workers`, deploy command `npx wrangler deploy -c workers/reactions/wrangler.jsonc` |
| The live pictures Worker | By hand, after a change in `workers/live` | `npx wrangler@4 deploy -c workers/live/wrangler.jsonc` |

The end of a production build sends the addresses of new and edited pages to [IndexNow](https://www.indexnow.org), which Bing, Yandex and Naver read (`scripts/indexnow.mjs`). After a change to every page, send them all once with `node scripts/indexnow.mjs --all`.

The site and the first two Workers use Cloudflare's GitHub app and Cloudflare-managed build tokens, so the repo holds no deploy secrets. Wrangler keeps the secrets that are already on each Worker. Build logs: Workers & Pages → the Worker → Deployments.

A new post needs no Worker deploy: the Worker bundles the posts published when it was deployed, and it knows a later post by its live page (`isPost` in `workers/reactions/src/index.ts`).

The first deploy of the reactions Worker needs its database tables and two secrets: the client secret of the [1saif.me comments](https://github.com/apps/1saif-me-comments) GitHub App (its client ID is in `wrangler.jsonc`), and a random key that signs the sign-in cookies:

```bash
npx wrangler d1 migrations apply 1saif-reactions --remote -c workers/reactions/wrangler.jsonc
npx wrangler secret put GITHUB_CLIENT_SECRET -c workers/reactions/wrangler.jsonc
openssl rand -base64 32 | npx wrangler secret put SESSION_SECRET -c workers/reactions/wrangler.jsonc
```

Apply each new file in `workers/reactions/migrations/` with the same `migrations apply` command before the deploy that needs it. A new `SESSION_SECRET` signs everyone out.

To deploy or roll back the Worker by hand:

```bash
npx wrangler@4 deploy -c workers/contact/wrangler.jsonc
npx wrangler@4 rollback -c workers/contact/wrangler.jsonc
npx wrangler@4 tail -c workers/contact/wrangler.jsonc
```

## Live pictures

The project pages show pictures of wusool.to and grads.uokufa.edu.iq that are taken again every week. On Monday between 03:00 and 04:45 UTC the Worker in `workers/live` opens them in Cloudflare Browser Run and keeps eight pictures in KV: two sites, two languages, desktop and phone. `/live/<file>` serves them. A page that fails or is not fully loaded never replaces the last good picture, and the next try is a week later. A site that is down (no answer, or a status from 500) keeps its last pictures and is left alone for 60 days: the KV key `down:<site>` holds that pause, and deleting the key ends it. Both cases show as failed under Workers & Pages → `1saif-live` → Settings → Triggers. Without the Worker (local dev, previews, an outage) Pages serves the copy in `public/live`.

## Likes and comments

Post pages show a like button and comments, served by the reactions Worker (`workers/reactions`) from D1. Both need a sign-in with GitHub, and each GitHub account likes a post at most once. The sign-in reads the public profile only: the Worker keeps the account ID, username and name, and never keeps the GitHub token. Readers can edit their own comments, up to 10 times each, and the comment then shows "edited". Only the latest text is kept. Readers can delete their own comments: the text goes at once, and an empty hidden row stays, so the daily cap of 10 comments still counts it. A reply stands under the comment it answers (`reply_to`, one level) and stays when that comment goes.

A new or edited comment shows at once and mails Saif its address (not for Saif's own), so no comment can change after Saif has read it. One account can post at most 10 comments on one post in 24 hours (hidden ones count), so no account can fill a post.

Signed in with the account in `OWNER_GITHUB_ID`, the comments of others have two more tools on the post and on the [Activity](#activity) page, which lists the latest 20, hidden ones too. Hide takes one comment off the post and keeps its text. Block takes all comments of the account off every post, removes its likes and refuses new ones. Both can be taken back there, but the likes do not come back. For an older comment, change the row by hand (`comments.hidden`, `users.blocked`); the post shows that within 30 seconds (the edge cache time).

For an erasure request, delete the account's rows: `DELETE FROM comments WHERE user_id = N`, then the same for `likes`, then `DELETE FROM users WHERE github_id = N`.

To run it locally, start the Worker (port 8797, set in its `wrangler.jsonc`); the Vite dev server sends `/api/posts`, `/api/auth`, `/api/read` and `/api/insights` to it:

```bash
cp workers/reactions/.dev.vars.example workers/reactions/.dev.vars   # then fill in the GitHub App client ID and secret
npx wrangler d1 migrations apply 1saif-reactions --local -c workers/reactions/wrangler.jsonc
npx wrangler dev -c workers/reactions/wrangler.jsonc
VITE_INSIGHTS=1 npm run dev   # without VITE_INSIGHTS, dev sends no page views
```

The GitHub App sends the sign-in back only to its registered callback addresses: `https://1saif.me`, and `http://localhost:5173` and `http://localhost:5180` for dev. `SITE_URL` in `.dev.vars` must name the dev server you use.

## Activity

Open [1saif.me/insights](https://1saif.me/insights) signed in with the GitHub account in `OWNER_GITHUB_ID` (`workers/reactions/wrangler.jsonc`), or follow Activity beside your name in the comment box of a post; everyone else gets a 404 from `/api/insights`. For 7, 30 or 90 days or a year it shows:

- visitors, views, time per visitor, engaged visits (more than one page, or 10 s on one), likes and comments, each against the period before, and the weekday and hour of the visits;
- the latest comments of other people with their tools, and each page with its time, how far its readers get, its likes and its comments;
- where visits start (source, channel, campaign and link), their country, language, device, system and browser, and what visitors did (sent a message; opened the email, the CV, LinkedIn, GitHub, a project or the RSS feed; copied code; shared; searched);
- page speed per device at Google's p75 test, the latest visits one by one, errors in the site's own code, and addresses that do not exist.

Each name in a list filters the whole page, and so does a day in the chart. Filters add up, and the address holds them. Likes and comments belong to a post and not to a visit, so of the filters only a page keeps them. Export CSV saves the page list.

The page asks for the report once. `/api/insights` sends the newest 3,000 rows of `views` without the visitor ID, and `src/utils/activity.ts` counts them, so a range or a filter sends nothing. Past that limit the oldest days are left out, and the chart starts at the first day it has. The report counts people: visits that look automated are left out until you show them. A change shows only when the whole period before was recorded, because a partly recorded one would inflate it. Days are Baghdad time.

- Each page view sends a beacon to `/api/read` when the tab is first hidden. When the reader comes back and stays ten more seconds, reads deeper, does something new or meets an error, a later beacon (`again`) adds that to the row and is not a second view. The path was `/api/collect`, which EasyPrivacy (a default list in uBlock Origin) blocks, so those readers were not counted; the Worker still accepts the old path for tabs opened before the change. The reactions Worker counts each page view in D1 (`views`, one row per visitor, page and day) and in Workers Analytics Engine.
- A visitor ID is a SHA-256 hash of a random salt for the day, the IP address and the User-Agent. The Worker deletes the salts of earlier days (`salts`), so an old ID cannot be matched to an IP address again. There is no cookie and the IP address is not stored. A visitor counts once a day for each page, so a reader on two days counts twice.
- Each row keeps the first view's details: hour, language, country, device, browser and system (families, no versions), and where the visit came from. Later views add to `views`, the visible `seconds` (at most 30 minutes a beacon) and `marks`, and keep the deepest `scroll` in percent, the first `error` and the first measured LCP, INP, CLS and TTFB. The depth of a post ends where its text ends. Rows from before 24 December 2026 measured the whole page, so a finished post shows about 86% there.
- `marks` holds one bit for each thing that happened (`MARKS` in the Worker names them): what shows a person, an address that does not exist, and each action. An action is a name only, never what was typed, searched or copied. `error` is the first error from a file of the site, without its query and without text in double quotes.
- A view counts as a person's when the page scrolled, was touched, or had five pointer moves or key presses, or when it came from a known source. `isPerson` in the Worker is the one rule. The other views are stored and counted apart. So a reader who comes direct and leaves without any of these is left out, and a bot that scrolls or fakes a referrer counts. A tab opened before this rule sends no marks and counts as a person's.
- Where a visit came from is read once, on the page it started on (`entry = 1`). The channel is the first that matches: paid (a paid `utm_medium`, or a click ID such as `gclid` or `msclkid`, of which only the name is sent; share and email IDs such as `igsh` and `mc_cid` mark social and email visits that come with no referrer), email, AI assistants (`utm_source=chatgpt.com` or `utm_source=gemini`, or a Perplexity, Gemini, Claude or Copilot referrer), social, search, referral, then direct. AI comes before search because Gemini is on google.com. `utm_content` names the link, so two posts that share a campaign show apart. An underscore in a tag counts as a space, so `organic_social` is social and `e_mail` is email.
- Automated browsers, speed-test tools and AI agents and crawlers that name themselves (such as `Google-Agent`, or Meta's `meta-externalagent` after a normal browser string) or sign their requests (`Signature-Agent`, such as ChatGPT agent) are not counted, and neither are the owner's own views. A headless browser that hides behind a normal browser string is stored, and the rule above decides whether it counts. Browsers that send Do Not Track or Global Privacy Control are counted the same anonymous way.

For page speed (p75 LCP, INP, CLS and TTFB), referrer, device and country splits by views, and a 30-day forecast, read Analytics Engine with an API token that has Account → Account Analytics → Read. Analytics Engine keeps data for three months. The command leaves out the views that show no person (`blob7`); data points from before 24 December 2026 do not say so, and still count:

```bash
CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... npm run insights -- 30
```

## Costs

The account is on the Workers Free plan with no payment method, so nothing can be billed. The Free limits are hard daily stops for the whole account (all Workers share them) and reset at 00:00 UTC:

| Service | Free limit | What this site uses |
| --- | --- | --- |
| Workers | 100,000 requests a day, 10 ms CPU each | About 2 requests per post view (the page-view beacon, and the likes and comments read near the end), 1 more for a signed-in reader (their own like), 1 per other page view, 1 more when a reader comes back to a tab and reads on, 1 per like, comment, edit or tool of the owner, 2 per sign-in. Cache hits and refused requests count too |
| D1 | 5 million rows read and 100,000 rows written a day | `ALL_LIKES` allows 15 likes a minute and `ALL_CLIENTS_COMMENTS` 10 comments or edits a minute, per location: at most about 36,000 writes, or about 65,000 rows, a day. A beacon writes one `views` row, and `ALL_COLLECT` allows 20 a minute per location (28,800 a day), so one location stays under the limit. A report reads about two rows for each `views` row it sends (measured on a local D1), so at most about 6,000, and each like and comment. Triggers keep the like count, so a like or unlike costs a few rows, whatever the post's count. A read misses the 30 s edge cache at most twice a minute per post and location (and once after each new, edited or deleted comment; a like keeps the cache, and the liker gets the exact count), and reads about 401 rows for a post with 200 comments: the comments, their authors and the count (more when a blocked account's comments sit among them). So a post with 200 comments that one location reads every 30 s costs about 1.2 million rows a day, and about four such posts reach the limit |
| Analytics Engine | 100,000 data points written and 10,000 read queries a day | `ALL_COLLECT` allows 20 page views a minute per location (28,800 a day), plus at most about 36,000 reaction events: about 64,800 in all from one location. The caps count per location, so traffic from many locations at once can go higher; the writes then stop for the day, and nothing is billed. One `npm run insights` run is 11 queries |
| Browser Run | 10 minutes of browser time a day, one picture every 10 seconds | 8 pictures every Monday at about 3.2 seconds each: under half a minute |
| KV | 100,000 reads and 1,000 writes a day | One read for each picture a browser does not have, and 8 writes every Monday |

Every query that a reader can send uses a primary key or an index (`comments_by_post`, and `comments_by_author` for the daily cap), so no request scans a table. The owner's Block reads the likes once. Rate limits are counted per Cloudflare location, so traffic spread over many locations can pass the caps.

Every like and comment needs a GitHub account, and each account is rate limited on its own, so faking them takes many accounts. Under a sustained attack, the Workers request limit is the first to go, because refused requests count too. When a limit is hit, only the `/api/` paths stop until the reset: a D1 limit stops likes and comments on every post, and the Workers request limit also stops page-view counts and the contact form. The site is static on Pages and keeps working. To switch the reactions Worker off at once, run `npx wrangler delete -c workers/reactions/wrangler.jsonc`, or remove its `routes` and deploy; post pages then show that the comments did not load.

The zone's one Free WAF rate limiting rule (Security → Security rules → Rate limiting rules) stops a burst before it reaches any Worker, and blocked requests do not count: `URI Path starts with /api/`, 10 requests per 10 seconds per IP, then a 10-second block. A post view sends at most 3 `/api/` requests, so a reader stays far below it. It does not stop a steady stream: one IP just under it sends about 86,000 requests a day, most of the shared Workers limit.

Known limits, accepted for a personal blog:
- Page views over `ALL_COLLECT` (20 a minute per location) are not counted, so a sudden rush of readers shows lower than it was.
- A reader who leaves before the page's script runs is not counted, as with any script-based count. An edge count would include them, and every bot too.
- After the first beacon, short returns to a tab add up. The last ones are lost when they stay under ten seconds and bring nothing new.
- For a page left by an in-site link, the scroll depth uses the page height seen while scrolling, which can be a loading placeholder, so a short page can show as read to the end.
- Each accepted comment or edit mails Saif, and nothing caps the mails a day: `ALL_CLIENTS_COMMENTS` allows 10 a minute per location.
- The global comment cap counts before the blocked check, because checking first would cost a D1 read per request. So blocked accounts still posting can make others wait for the next minute.
- A post reply read just before a comment is saved can reach the edge cache just after the purge, so that location shows the old reply for up to 30 s more.

## Contact

Saif Aljanahi · [hello@1saif.me](mailto:hello@1saif.me) · [LinkedIn](https://linkedin.com/in/1saifj) · [GitHub](https://github.com/1saifj)
