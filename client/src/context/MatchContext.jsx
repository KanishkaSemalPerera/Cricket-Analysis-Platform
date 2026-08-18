import React, { createContext, useContext, useState } from 'react';

const MatchContext = createContext(null);

export function MatchProvider({ children }) {
  const [activeMatchId, setActiveMatchId] = useState(() => sessionStorage.getItem('cap_active_match') || null);

  const selectMatch = (id) => {
    setActiveMatchId(id);
    if (id) sessionStorage.setItem('cap_active_match', id);
    else sessionStorage.removeItem('cap_active_match');
  };

  return (
    <MatchContext.Provider value={{ activeMatchId, selectMatch }}>
      {children}
    </MatchContext.Provider>
  );
}

export function useActiveMatch() {
  const ctx = useContext(MatchContext);
  if (!ctx) throw new Error('useActiveMatch must be used within MatchProvider');
  return ctx;
}
