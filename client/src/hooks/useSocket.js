import { useEffect } from 'react';
import { useSocketContext } from '../context/SocketContext';

export function useMatchRoom(matchId) {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket || !matchId) return;
    socket.emit('match:join', matchId);
    return () => socket.emit('match:leave', matchId);
  }, [socket, matchId]);

  return { socket };
}
