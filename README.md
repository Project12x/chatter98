# Chatter98

A faithful recreation of the AOL chatroom experience circa 1998, built for RP communities. Supports 25-30 concurrent users with real-time chat, dice rolling, private IMs, and authentic Windows 98 / AOL visual styling.

## Features

- **Authentic AOL UI** — Windows 98 chrome, AOL toolbar, keyword bar, OnlineHost system messages
- **RP Dice Rolling** — `//roll 2d6`, `//roll 1d20`, bare `//roll` defaults to 1d20
- **Private IMs** — Double-click a user to open a private instant message window
- **Room System** — Browse, create, and join public/private rooms via People Connection lobby
- **Member Profiles** — Editable profiles with location, hobbies, occupation, personal quote
- **Chat Customization** — Per-message font color and size, bold (`*text*`), italic (`_text_`)
- **Sound Effects** — Synthesized AOL door open/close, IM chime (Web Audio API)
- **Moderation** — Warning system, ignore list, rate limiting, idle timeout
- **Chat Logs** — Download transcript as .txt

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Deployment

```bash
# Docker
docker build -t chatter98 .
docker run -p 3000:3000 chatter98

# Or deploy to Render / Railway / Fly.io with the included Dockerfile
```

## Tech Stack

- Node.js + Express + Socket.IO
- Vanilla HTML / CSS / JS (no framework)

## License

MIT
