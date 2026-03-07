# How To

## Prerequisites
- Node.js 18+
- npm

## Development Setup

```bash
# Install dependencies
npm install

# Start dev server (auto-reload)
npm run dev

# Start production server
npm start
```

The server runs on `http://localhost:3000` by default. Set the `PORT` environment variable to change it.

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `MAX_USERS_PER_ROOM` | `30` | Max users allowed per room |
| `IDLE_TIMEOUT_MS` | `900000` | Idle disconnect timeout (15 min) |

## Docker Deployment

```bash
docker build -t chatter98 .
docker run -p 3000:3000 chatter98
```

## Chat Commands

| Command | Example | Description |
|---------|---------|-------------|
| `//roll` | `//roll` | Roll 1d20 |
| `//roll NdS` | `//roll 2d6` | Roll N dice with S sides |
| `*text*` | `*hello*` | **Bold** text |
| `_text_` | `_hello_` | _Italic_ text |

## Creating Rooms

1. Click "People Connection" or use the room browser
2. Choose "Create Room"
3. Enter a room name and optional topic
4. Choose Public or Private
5. Private rooms are only joinable if you know the exact name
