import { useCallback, useEffect, useState } from "react";

import { fetchWeatherAnalysis } from "../services/weatherService";

const DEFAULT_LOCATION = {
  district: "Ludhiana",
  state: "Punjab"
};

const CACHE_EXPIRATION_MS = 30 * 60 * 1000; // 30 minutes

const normalizeWeatherData = (data) => {
  const weatherData = data?.weather_data || {};
  const analysis = data?.analysis || {};

  return {
    temperature: weatherData.temperature,
    humidity: weatherData.humidity,
    windSpeed: weatherData.wind_speed,
    weatherScore: analysis.weather_score,
    riskLevel: analysis.risk_level,
    suitableCrops: analysis.suitable_crops || []
  };
};

export const useWeatherAnalysis = (location = DEFAULT_LOCATION) => {
  const district = location?.district || DEFAULT_LOCATION.district;
  const state = location?.state || DEFAULT_LOCATION.state;

  const [weather, setWeather] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const getCacheKey = useCallback(() => {
    return `weather_${district.toLowerCase()}_${state.toLowerCase()}`;
  }, [district, state]);

  const loadWeather = useCallback(async (bypassCache = false) => {
    setError("");
    const cacheKey = getCacheKey();

    const cached = localStorage.getItem(cacheKey);
    let parsed = null;
    let isCacheValid = false;

    if (cached) {
      try {
        parsed = JSON.parse(cached);
        const age = Date.now() - new Date(parsed.fetchedAt).getTime();
        if (age < CACHE_EXPIRATION_MS) {
          isCacheValid = true;
        }
      } catch (e) {
        localStorage.removeItem(cacheKey);
      }
    }

    if (isCacheValid && !bypassCache) {
      setWeather(normalizeWeatherData(parsed));
      setFetchedAt(parsed.fetchedAt);
      setLoading(false);
      return;
    }

    if (parsed) {
      setWeather(normalizeWeatherData(parsed));
      setFetchedAt(parsed.fetchedAt);
      setLoading(false);
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const data = await fetchWeatherAnalysis({ district, state }, { bypassCache });
      const timestamp = new Date().toISOString();

      const cacheData = {
        weather_data: data.weather_data,
        analysis: data.analysis,
        fetchedAt: timestamp
      };

      localStorage.setItem(cacheKey, JSON.stringify(cacheData));

      setWeather(normalizeWeatherData(data));
      setFetchedAt(timestamp);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to fetch weather data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [district, state, getCacheKey]);

  useEffect(() => {
    loadWeather(false);
  }, [district, state, loadWeather]);

  const refetch = useCallback(() => {
    return loadWeather(true);
  }, [loadWeather]);

  return {
    error,
    loading,
    refreshing,
    weather,
    fetchedAt,
    refetch
  };
};
