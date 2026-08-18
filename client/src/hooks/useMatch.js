import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useMatchRoom } from './useSocket';

export function useMatch(matchId) {
  const [match, setMatch] = useState(null);
  const [innings, setInnings] = useState([]);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastEvent, setLastEvent] = useState(null);
  const { socket } = useMatchRoom(matchId);

  const refresh = useCallback(async () => {
    if (!matchId) return;
    const [{ data: matchData }, { data: inningsData }, { data: ballsData }] = await Promise.all([
      api.get(`/api/matches/${matchId}`),
      api.get(`/api/matches/${matchId}/innings`),
      api.get(`/api/matches/${matchId}/balls`),
    ]);
    setMatch(matchData);
    setInnings(inningsData);
    setBalls(ballsData);
    setLoading(false);
  }, [matchId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!socket) return;
    const onBall = (payload) => {
      setBalls((prev) => (prev.some((b) => b._id === payload.ball._id) ? prev : [...prev, payload.ball]));
      // Only merge the fields that actually change per ball — payload.innings
      // comes from the server unpopulated, and blindly spreading it would
      // clobber the already-populated battingTeamId/bowlingTeamId refs back
      // into raw ObjectId strings (those never change mid-innings anyway).
      setInnings((prev) =>
        prev.map((i) =>
          i._id === payload.innings._id
            ? {
                ...i,
                totalRuns: payload.innings.totalRuns,
                totalWickets: payload.innings.totalWickets,
                totalBalls: payload.innings.totalBalls,
                extras: payload.innings.extras,
                status: payload.innings.status,
              }
            : i
        )
      );
      setLastEvent({ type: 'ball:submitted', payload });
    };
    const onOver = (payload) => {
      refresh();
      setLastEvent({ type: 'over:completed', payload });
    };
    const onInningsEnd = (payload) => {
      refresh();
      setLastEvent({ type: 'innings:ended', payload });
    };
    const onMatchStart = (payload) => {
      refresh();
      setLastEvent({ type: 'match:started', payload });
    };
    const onMatchComplete = (payload) => {
      refresh();
      setLastEvent({ type: 'match:completed', payload });
    };

    socket.on('ball:submitted', onBall);
    socket.on('over:completed', onOver);
    socket.on('innings:ended', onInningsEnd);
    socket.on('match:started', onMatchStart);
    socket.on('match:completed', onMatchComplete);
    return () => {
      socket.off('ball:submitted', onBall);
      socket.off('over:completed', onOver);
      socket.off('innings:ended', onInningsEnd);
      socket.off('match:started', onMatchStart);
      socket.off('match:completed', onMatchComplete);
    };
  }, [socket, refresh]);

  return { match, innings, balls, loading, lastEvent, refresh };
}
