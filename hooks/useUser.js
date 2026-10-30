"use client";

import { useState, useEffect } from "react";
import { getUserDashboardState } from "@/actions/user";

/**
 * Hook to retrieve user profile & dashboard metrics in client components
 */
export function useUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUser = async () => {
    setLoading(true);
    try {
      const state = await getUserDashboardState();
      setUser(state);
      setError(null);
    } catch (err) {
      console.error("useUser fetch user stats failed:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return {
    user,
    loading,
    error,
    refreshUser: fetchUser,
  };
}
