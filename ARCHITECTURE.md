# Architecture

## Overview

Chatter98 is a real-time chat application using a standard client-server WebSocket architecture.

```
Browser (Client)                    Node.js (Server)
+-----------------------+          +------------------------+
| index.html            |          | server.js              |
| css/win98.css         |  WS/HTTP | - Express static serve |
| css/aol.css           |<-------->| - Socket.IO hub        |
| js/chat.js            |          | - Room manager         |
| js/im.js              |          | - User manager         |
| js/sounds.js          |          | - Dice engine          |
| js/ui.js              |          | - Rate limiter         |
+-----------------------+          +------------------------+
```

## Server (`server.js`)

Single-file server handling:
- **Room Manager** — Tracks rooms, membership, capacity (30 max). Default lobby + user-created rooms.
- **User Manager** — Screen name registry, profiles, warning levels, idle tracking.
- **Message Router** — Broadcasts to rooms, routes private IMs, formats OnlineHost system messages.
- **Dice Engine** — Parses `//roll NdS` syntax, generates results via `crypto.randomInt()`, broadcasts as OnlineHost.
- **Rate Limiter** — Per-user sliding window (5 messages / 3 seconds).

## Client

### Views
1. **Sign-On** — Screen name entry, AOL branding
2. **Room Browser** — People Connection lobby, room list, create room
3. **Chat Room** — Main chat interface with People Here sidebar

### CSS Layers
- `win98.css` — Windows 98 widget toolkit (borders, buttons, scrollbars, window chrome)
- `aol.css` — AOL-specific theming (toolbar, chat layout, color scheme)

### JS Modules
- `chat.js` — Socket.IO connection, message handling, dice commands, chat formatting
- `im.js` — Private IM window lifecycle
- `sounds.js` — Web Audio API synthesized AOL sounds
- `ui.js` — Window dragging, menus, context menus, profile modals

## Data Flow

1. User signs on → server registers screen name, assigns to lobby
2. User joins room → server adds to room, broadcasts `OnlineHost: [user] has entered the room`
3. User sends message → server rate-checks, broadcasts to room members
4. User types `//roll 2d6` → server rolls dice, broadcasts `OnlineHost: [user] rolled 2d6: [3, 5] = 8`
5. User double-clicks name → client opens IM window, messages route via server
6. User leaves → server broadcasts `OnlineHost: [user] has left the room`, plays door close
