"use client";

import { useState, useEffect } from "react";
import { useDebounce } from "./useDebounce";

/**
 * Debounced lookup hook for searching resources
 */
export function useSearch(searchFn, delay = 400) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const debouncedQuery = useDebounce(query, delay);

  useEffect(() => {
    let active = true;

    async function executeSearch() {
      if (!debouncedQuery.trim()) {
        setResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await searchFn(debouncedQuery);
        if (active) {
          setResults(data || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to search");
          setResults([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    executeSearch();

    return () => {
      active = false;
    };
  }, [debouncedQuery, searchFn]);

  return {
    query,
    setQuery,
    results,
    loading,
    error,
  };
}
