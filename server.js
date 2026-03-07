const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');
const { handleBattleCommand } = require('./battle/battleCommands');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;
const MAX_USERS_PER_ROOM = parseInt(process.env.MAX_USERS_PER_ROOM) || 30;
const IDLE_TIMEOUT_MS = parseInt(process.env.IDLE_TIMEOUT_MS) || 15 * 60 * 1000;
const RATE_LIMIT_COUNT = 5;
const RATE_LIMIT_WINDOW_MS = 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

// rooms: Map<roomName, { topic, isPrivate, createdBy, users: Set<socketId> }>
const rooms = new Map();
// users: Map<socketId, { screenName, room, profile, warningLevel, lastActivity, messageTimes[] }>
const users = new Map();
// screenNames: Set<lowerCaseName> — uniqueness check
const screenNames = new Set();

// Default room
rooms.set('Town Square', {
  topic: 'Welcome to AOL! Pull up a chair.',
  isPrivate: false,
  createdBy: 'AOL',
  users: new Set()
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sanitize(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isValidScreenName(name) {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 16 && /^[a-zA-Z0-9 ]+$/.test(trimmed);
}

function rateLimitOk(user) {
  const now = Date.now();
  user.messageTimes = user.messageTimes.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (user.messageTimes.length >= RATE_LIMIT_COUNT) return false;
  user.messageTimes.push(now);
  return true;
}

function rollDice(input) {
  // Parse //roll or //roll NdS
  const trimmed = (input || '').trim();
  let n = 1, s = 20;

  if (trimmed.length > 0) {
    const match = trimmed.match(/^(\d+)[dD](\d+)$/);
    if (!match) return null;
    n = parseInt(match[1]);
    s = parseInt(match[2]);
    if (n < 1 || n > 100 || s < 2 || s > 1000) return null;
  }

  const results = [];
  for (let i = 0; i < n; i++) {
    results.push(crypto.randomInt(1, s + 1));
  }
  const total = results.reduce((a, b) => a + b, 0);
  return { n, s, results, total };
}

function getRoomList() {
  const list = [];
  for (const [name, room] of rooms) {
    if (!room.isPrivate) {
      list.push({
        name,
        topic: room.topic,
        userCount: room.users.size,
        maxUsers: MAX_USERS_PER_ROOM
      });
    }
  }
  return list;
}

function getUsersInRoom(roomName) {
  const room = rooms.get(roomName);
  if (!room) return [];
  const list = [];
  for (const sid of room.users) {
    const u = users.get(sid);
    if (u) list.push({ screenName: u.screenName, warningLevel: u.warningLevel });
  }
  return list;
}

function broadcastToRoom(roomName, event, data) {
  const room = rooms.get(roomName);
  if (!room) return;
  for (const sid of room.users) {
    io.to(sid).emit(event, data);
  }
}

function onlineHost(roomName, message) {
  broadcastToRoom(roomName, 'system-message', {
    from: 'OnlineHost',
    text: message,
    timestamp: Date.now()
  });
}

function leaveRoom(socket) {
  const user = users.get(socket.id);
  if (!user || !user.room) return;

  const roomName = user.room;
  const room = rooms.get(roomName);
  if (room) {
    room.users.delete(socket.id);
    onlineHost(roomName, `${sanitize(user.screenName)} has left the room.`);
    broadcastToRoom(roomName, 'user-list', getUsersInRoom(roomName));

    // Clean up empty user-created rooms (keep Town Square)
    if (room.users.size === 0 && roomName !== 'Town Square') {
      rooms.delete(roomName);
      io.emit('room-list', getRoomList());
    }
  }
  user.room = null;
}

// ---------------------------------------------------------------------------
// Socket.IO
// ---------------------------------------------------------------------------

io.on('connection', (socket) => {
  console.log(`Connection: ${socket.id}`);

  // Idle timeout
  let idleTimer = null;
  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    const user = users.get(socket.id);
    if (user) user.lastActivity = Date.now();
    idleTimer = setTimeout(() => {
      const u = users.get(socket.id);
      if (u && u.room) {
        onlineHost(u.room, `${sanitize(u.screenName)} has been disconnected (idle).`);
      }
      socket.emit('kicked', 'You have been disconnected due to inactivity.');
      socket.disconnect(true);
    }, IDLE_TIMEOUT_MS);
  }

  // -- Sign On --
  socket.on('sign-on', (data, callback) => {
    const name = (data.screenName || '').trim();
    if (!isValidScreenName(name)) {
      return callback({ ok: false, error: 'Screen name must be 3-16 characters (letters, numbers, spaces).' });
    }
    if (screenNames.has(name.toLowerCase())) {
      return callback({ ok: false, error: 'That screen name is already in use.' });
    }

    screenNames.add(name.toLowerCase());
    users.set(socket.id, {
      screenName: name,
      room: null,
      profile: { location: '', hobbies: '', occupation: '', quote: '' },
      warningLevel: 0,
      lastActivity: Date.now(),
      messageTimes: [],
      ignoreList: []
    });

    resetIdleTimer();
    callback({ ok: true, screenName: name });
    socket.emit('room-list', getRoomList());
  });

  // -- Join Room --
  socket.on('join-room', (data, callback) => {
    const user = users.get(socket.id);
    if (!user) return callback({ ok: false, error: 'Not signed on.' });

    const roomName = (data.roomName || '').trim();
    if (!roomName) return callback({ ok: false, error: 'Invalid room name.' });

    // Leave current room first
    if (user.room) leaveRoom(socket);

    let room = rooms.get(roomName);

    // If room doesn't exist and is a private join attempt
    if (!room && data.isPrivate) {
      // Create it on the fly
      room = {
        topic: data.topic || '',
        isPrivate: true,
        createdBy: user.screenName,
        users: new Set()
      };
      rooms.set(roomName, room);
    }

    if (!room) return callback({ ok: false, error: 'Room not found.' });

    if (room.users.size >= MAX_USERS_PER_ROOM) {
      return callback({ ok: false, error: 'Room is full.' });
    }

    room.users.add(socket.id);
    user.room = roomName;
    resetIdleTimer();

    callback({
      ok: true,
      roomName,
      topic: room.topic,
      isPrivate: room.isPrivate
    });

    onlineHost(roomName, `${sanitize(user.screenName)} has entered the room.`);
    broadcastToRoom(roomName, 'user-list', getUsersInRoom(roomName));
    if (!room.isPrivate) io.emit('room-list', getRoomList());
  });

  // -- Create Room --
  socket.on('create-room', (data, callback) => {
    const user = users.get(socket.id);
    if (!user) return callback({ ok: false, error: 'Not signed on.' });

    const roomName = (data.roomName || '').trim();
    if (!roomName || roomName.length > 50) {
      return callback({ ok: false, error: 'Room name must be 1-50 characters.' });
    }
    if (rooms.has(roomName)) {
      return callback({ ok: false, error: 'A room with that name already exists.' });
    }

    rooms.set(roomName, {
      topic: sanitize((data.topic || '').trim().slice(0, 200)),
      isPrivate: !!data.isPrivate,
      createdBy: user.screenName,
      users: new Set()
    });

    if (!data.isPrivate) io.emit('room-list', getRoomList());
    callback({ ok: true, roomName });
  });

  // -- Leave Room --
  socket.on('leave-room', () => {
    leaveRoom(socket);
    socket.emit('room-list', getRoomList());
  });

  // -- Chat Message --
  socket.on('chat-message', (data) => {
    const user = users.get(socket.id);
    if (!user || !user.room) return;
    if (!rateLimitOk(user)) {
      socket.emit('system-message', {
        from: 'OnlineHost',
        text: 'You are sending messages too quickly. Please wait a moment.',
        timestamp: Date.now()
      });
      return;
    }

    resetIdleTimer();
    const text = sanitize((data.text || '').trim().slice(0, 1000));
    if (!text) return;

    // Check for battle commands (//battle and / prefixed during battle)
    if (text.startsWith('//battle') || text.startsWith('/')) {
      const result = handleBattleCommand(text, user, user.room, users);
      if (result.handled) {
        for (const msg of result.messages) {
          onlineHost(user.room, msg);
        }
        return;
      }
    }

    // Check for //roll command
    if (text.startsWith('//roll')) {
      const args = text.slice(6).trim();
      const result = rollDice(args);
      if (result) {
        const diceStr = `${result.n}d${result.s}`;
        const rollDetail = result.n === 1
          ? `${result.total}`
          : `[${result.results.join(', ')}] = ${result.total}`;
        onlineHost(user.room,
          `${sanitize(user.screenName)} rolled ${diceStr}: ${rollDetail}`);
      } else {
        socket.emit('system-message', {
          from: 'OnlineHost',
          text: 'Invalid roll. Use //roll or //roll NdS (e.g. //roll 2d6).',
          timestamp: Date.now()
        });
      }
      return;
    }

    broadcastToRoom(user.room, 'chat-message', {
      from: user.screenName,
      text,
      color: data.color || null,
      fontSize: data.fontSize || null,
      timestamp: Date.now()
    });
  });

  // -- Private IM --
  socket.on('private-message', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    if (!rateLimitOk(user)) return;

    resetIdleTimer();
    const targetName = (data.to || '').trim();
    const text = sanitize((data.text || '').trim().slice(0, 1000));
    if (!text || !targetName) return;

    // Find target socket
    let targetSid = null;
    for (const [sid, u] of users) {
      if (u.screenName.toLowerCase() === targetName.toLowerCase()) {
        targetSid = sid;
        break;
      }
    }

    if (!targetSid) {
      socket.emit('system-message', {
        from: 'OnlineHost',
        text: `${sanitize(targetName)} is not online.`,
        timestamp: Date.now()
      });
      return;
    }

    const targetUser = users.get(targetSid);
    // Check ignore list
    if (targetUser.ignoreList.includes(user.screenName.toLowerCase())) return;

    const msg = {
      from: user.screenName,
      to: targetUser.screenName,
      text,
      timestamp: Date.now()
    };

    io.to(targetSid).emit('private-message', msg);
    socket.emit('private-message', msg); // Echo back to sender
  });

  // -- Get Profile --
  socket.on('get-profile', (data, callback) => {
    const targetName = (data.screenName || '').trim().toLowerCase();
    for (const [, u] of users) {
      if (u.screenName.toLowerCase() === targetName) {
        return callback({
          ok: true,
          screenName: u.screenName,
          profile: u.profile,
          warningLevel: u.warningLevel
        });
      }
    }
    callback({ ok: false, error: 'User not found.' });
  });

  // -- Update Profile --
  socket.on('update-profile', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    user.profile = {
      location: sanitize((data.location || '').trim().slice(0, 100)),
      hobbies: sanitize((data.hobbies || '').trim().slice(0, 200)),
      occupation: sanitize((data.occupation || '').trim().slice(0, 100)),
      quote: sanitize((data.quote || '').trim().slice(0, 200))
    };
  });

  // -- Warn User --
  socket.on('warn-user', (data, callback) => {
    const user = users.get(socket.id);
    if (!user) return callback({ ok: false });

    const targetName = (data.screenName || '').trim().toLowerCase();
    for (const [sid, u] of users) {
      if (u.screenName.toLowerCase() === targetName && sid !== socket.id) {
        u.warningLevel = Math.min(100, u.warningLevel + 5);
        io.to(sid).emit('system-message', {
          from: 'OnlineHost',
          text: `You have been warned by ${sanitize(user.screenName)}. Your warning level is now ${u.warningLevel}%.`,
          timestamp: Date.now()
        });
        // Notify room
        if (u.room) {
          broadcastToRoom(u.room, 'user-list', getUsersInRoom(u.room));
        }
        return callback({ ok: true });
      }
    }
    callback({ ok: false, error: 'User not found.' });
  });

  // -- Ignore --
  socket.on('ignore-user', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    const target = (data.screenName || '').trim().toLowerCase();
    if (target && !user.ignoreList.includes(target)) {
      user.ignoreList.push(target);
    }
  });

  socket.on('unignore-user', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    const target = (data.screenName || '').trim().toLowerCase();
    user.ignoreList = user.ignoreList.filter(n => n !== target);
  });

  // -- Room List --
  socket.on('get-room-list', (callback) => {
    callback(getRoomList());
  });

  // -- Disconnect --
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      if (user.room) leaveRoom(socket);
      screenNames.delete(user.screenName.toLowerCase());
      users.delete(socket.id);
    }
    if (idleTimer) clearTimeout(idleTimer);
    console.log(`Disconnected: ${socket.id}`);
  });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

server.listen(PORT, () => {
  console.log(`Chatter98 running on http://localhost:${PORT}`);
});
