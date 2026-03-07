# Changelog

All notable changes to this project will be documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] - 2026-03-07

### Added
- AOL sign-on screen with modem dial-up sound
- Room browser (People Connection) with create/join/private rooms
- Real-time chat with Socket.IO WebSocket communication
- `//roll NdS` dice rolling (e.g. `//roll 2d6`, `//roll` defaults to 1d20)
- OnlineHost system messages for join/leave/roll events
- Private instant messages (double-click user to open IM window)
- Editable member profiles (location, hobbies, occupation, quote)
- People Here sidebar with Get Info, Send IM, Ignore, Warn buttons
- Right-click context menu on users
- Warning system with accumulating percentage
- Chat text formatting: `*bold*` and `_italic_`
- Per-message font color and size selection
- Chat log download as .txt file
- Door open/close synthesized sounds on join/leave
- IM received chime sound
- Rate limiting (5 messages per 3 seconds)
- Idle timeout (15 minutes)
- Room capacity cap (30 users per room)
- Windows 98 CSS design system (beveled borders, classic scrollbars, window chrome)
- AOL toolbar with keyword bar
- Windows 98 taskbar with clock
- Dockerfile for containerized deployment
