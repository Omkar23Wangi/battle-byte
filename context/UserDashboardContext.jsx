"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getUserDashboardState } from "@/actions/user";

const UserDashboardContext = createContext();

const POLL_INTERVAL_MS = 30_000; // auto-refresh every 30 seconds

export function UserDashboardProvider({ children }) {
  const [state, setState] = useState({
    points: 0,
    warriorPoints: 0,
    dailyStreak: 0,
    activePlan: "Free",
    remainingQuota: 0,
    loading: true,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await getUserDashboardState();
      setState({ ...data, loading: false });
    } catch (e) {
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  // Initial load + periodic background refresh
  useEffect(() => {
    refresh();
    const intervalId = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [refresh]);

  return (
    <UserDashboardContext.Provider value={{ ...state, refresh }}>
      {children}
    </UserDashboardContext.Provider>
  );
}

export function useUserDashboard() {
  return useContext(UserDashboardContext);
}
