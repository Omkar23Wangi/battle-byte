"use client";

import { useState, useEffect } from "react";
import { getGlobalLeaderboardAction, getUserRankAction } from "@/actions/leaderboard"; // Assuming these actions exist, or endpoints

/**
 * Handle listing leaderboard, searching users, loading current rank
 */
export function useLeaderboard(initialLimit = 20) {
  const [board, setBoard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [limit, setLimit] = useState(initialLimit);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const ranks = await getGlobalLeaderboardAction({ limit, page: 1 });
      setBoard(ranks || []);
      
      const current = await getUserRankAction();
      setUserRank(current);
      setError(null);
    } catch (err) {
      console.error("useLeaderboard fetch rank error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [limit]);

  return {
    board,
    userRank,
    loading,
    error,
    refresh: fetchLeaderboard,
    limit,
    setLimit,
  };
}
