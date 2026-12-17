# Noxiyra

**Your space, in flow.** A modern all-in-one workspace for notes, planning, projects, creativity and everyday tools.

## Stack
- Next.js App Router
- React + TypeScript
- CSS design system
- Lucide icons

## Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Current working features
- Responsive dark workspace dashboard and navigation
- Notes: create, edit, delete, search, browser-local persistence
- Tasks: create, complete and delete, browser-local persistence
- Calendar: create and delete events, browser-local persistence
- Calculator
- Personal finance tracker for income and expenses
- Subscription plan presentation (checkout is not connected)
- Local search and basic settings

## Roadmap / infrastructure required
Authentication, encrypted cloud storage, cross-device sync, real AI provider, file processing, payments, team collaboration, calls, external integrations and server-side automations require backend services and credentials. They are intentionally labelled as not yet connected.

## Important
The app currently stores its demo workspace data in the browser's localStorage. It is not yet a multi-user cloud SaaS, and the subscription cards do not process payments.
