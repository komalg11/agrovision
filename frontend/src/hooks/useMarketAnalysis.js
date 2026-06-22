import { useCallback, useEffect, useState } from "react";
import { fetchMarketAnalysis } from "../services/marketService";

const CACHE_KEY = "market_data";
const CACHE_EXPIRATION_MS = 30 * 60 * 1000; // 30 minutes

export const useMarketAnalysis = () => {
  const [data, setData] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadMarket = useCallback(async (bypassCache = false) => {
    setError("");
    const cached = localStorage.getItem(CACHE_KEY);
    let parsedCache = null;
    let isCacheValid = false;

    if (cached) {
      try {
        parsedCache = JSON.parse(cached);
        const age = Date.now() - new Date(parsedCache.fetchedAt).getTime();
        if (age < CACHE_EXPIRATION_MS) {
          isCacheValid = true;
        }
      } catch (e) {
        localStorage.removeItem(CACHE_KEY);
      }
    }

    if (isCacheValid && !bypassCache) {
      setData(parsedCache.data);
      setFetchedAt(parsedCache.fetchedAt);
      setLoading(false);
      return;
    }

    if (parsedCache) {
      setData(parsedCache.data);
      setFetchedAt(parsedCache.fetchedAt);
      setLoading(false);
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const responseData = await fetchMarketAnalysis({ bypassCache });
      const timestamp = new Date().toISOString();

      const cacheData = {
        data: responseData,
        fetchedAt: timestamp
      };

      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      setData(responseData);
      setFetchedAt(timestamp);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to fetch market intelligence.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMarket(false);
  }, [loadMarket]);

  const refetch = useCallback(() => {
    return loadMarket(true);
  }, [loadMarket]);

  return {
    data,
    fetchedAt,
    loading,
    refreshing,
    error,
    refetch
  };
};

