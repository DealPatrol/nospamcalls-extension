# NoSpamCalls — Chrome Extension

A Chrome extension for [NoSpamCalls](https://nospamcalls.vercel.app) that brings
spam/scam number lookup and text-scam checking to every page you browse.

## Features

- **Scan this page** — find every phone number in the visible page and look it up
  with one click.
- **Look up a number** — open the NoSpamCalls report for any number.
- **Report as spam** — jump to the report form pre-filled with the number.
- **Check a text message** — paste a suspicious SMS and the extension calls the
  NoSpamCalls `/api/text-scan` endpoint (analyzed in memory, never stored).
- **Right-click a number** — context-menu actions to look up or report a selected
  number anywhere on the web.

## Install (developer mode)

1. Clone this repo.
2. In Chrome, go to `chrome://extensions`, enable **Developer mode**.
3. Click **Load unpacked** and select this folder.

## API

The extension talks to the public NoSpamCalls API:

- `POST /api/text-scan` — body `{ "message": "...", "sender": "..." }`, returns
  a risk verdict.
- `GET /number/{e164}` and `GET /report?number=...` — human-facing pages.

The site origin is configurable in `background.js`/`popup.js` (currently
`https://nospamcalls.vercel.app`); point it at your production domain before
publishing.

## Publish

Zip the folder and upload at the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
A store listing, privacy policy, and review are required for public distribution.

## License

MIT
