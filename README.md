# SYSTEM — Personal Quest

A dark, mobile-first personal planner. Runs as an installable offline web app on iPhone and desktop. No build step, analytics, third-party scripts or AI API required.

## Features

- Editable 8-direction matrix with 64 cells and a central goal.
- Three daily quests from distinct enabled directions; completed milestones do not repeat.
- Goals, journal, mood, energy and personal quotations.
- Russian, English and Japanese interface. User text remains in its original language.
- Local storage, JSON import/export compatible with the Windows SYSTEM client.
- Optional Supabase login and whole-state synchronization with the Windows client.
- Offline shell via service worker. Open once online to cache the app.

## Install on iPhone

Open the site in Safari → Share → Add to Home Screen → Open as Web App.
Browser and installed app storage can differ. In Settings, choose Open personal link and paste your link, or import a backup there. You can also use the cloud account to transfer data.

## Personal data

The public shell starts with an empty matrix. Personal bootstrap files, if present, contain an AES-256-GCM encrypted snapshot only. The random key is delivered separately in the personal link's URL fragment; it is not committed to this repository or sent in HTTP requests. Treat that link like a private backup. The app removes the fragment from its address after import. There is no public recovery mechanism for a lost key. Local application data is not encrypted against other people with access to the device/browser.

## Cloud setup

1. Create a Supabase project and an email/password user.
2. Execute `schema.sql` in its SQL editor. This enables row-level policies for the authenticated owner's record.
3. In the app settings, enter `https://PROJECT.supabase.co`, a publishable/anon key, email and password. Never use a secret or service-role key.
4. Enter the same settings in the Windows application's Cloud Sync section. Connect, then press Sync.
5. Sync before switching devices. Cloud sync uses full snapshots and the latest modification timestamp, matching Windows. It does not merge simultaneous offline edits. The web app keeps one previous local snapshot when downloading or importing; export periodic backups.

Passwords are never persisted. Access and refresh tokens are stored in session storage. Project URL, public key and email remain in local storage on your device. A fresh standalone session may require signing in again.

## Development

Serve this directory over HTTP on localhost or HTTPS. Use a static file server, for example `python -m http.server 4173 --bind 127.0.0.1`. Run `node --test tests/*.test.js` for data-format and quest-generation checks. GitHub Pages serves the root of `main`.
