---
order: 1
name: Kufa Grad Tracking Platform
description: Graduate tracking and jobs platform for the University of Kufa: a Go API with notifications, chat and scheduled jobs, a bilingual Next.js web app, and a QA portal for testers.
url: https://grads.uokufa.edu.iq
language: go
wip: false
isPrivate: true
sourceType: company
role: Main author
image: /projects/kufa-grad-tracking.webp
imageAlt: The start page of grads.uokufa.edu.iq, with a search for jobs and a graduate in cap and gown
imageWidth: 1600
imageHeight: 890
impact: Built and maintained since 2023: Go API, Next.js app, FastAPI QA portal, Sentry, Playwright
stack:
  - Go
  - PostgreSQL
  - Next.js
  - React
  - FastAPI
  - Playwright
---

The University of Kufa uses this platform to follow its graduates and connect them with jobs. I have built and maintained it since 2023, and I wrote most of the code.

## What I built

- A Go API with clean architecture: graduate records, job matching, notifications, chat, scheduled jobs, and translations.
- A Next.js web app in Arabic and English, with translations managed in Crowdin and deployed to Cloudflare.
- A QA portal (FastAPI and React) where testers get assigned test runs and report results.
- Error tracking with Sentry, and end-to-end tests with Playwright.

## Stack

Go, PostgreSQL, Next.js, React, TanStack Query, next-intl, FastAPI, Sentry, Playwright, Vitest, Docker.
