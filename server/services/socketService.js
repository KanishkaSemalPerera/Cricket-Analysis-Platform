let ioInstance = null;

function initSocket(io) {
  ioInstance = io;
  io.on('connection', (socket) => {
    socket.on('match:join', (matchId) => {
      if (matchId) socket.join(`match:${matchId}`);
    });
    socket.on('match:leave', (matchId) => {
      if (matchId) socket.leave(`match:${matchId}`);
    });
  });
}

function emitToMatch(matchId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`match:${matchId}`).emit(event, payload);
}

module.exports = { initSocket, emitToMatch };
