import { useState, useCallback } from "react";
import { toast } from "react-hot-toast";

import { generateCropRecommendation } from "../services/recommendationService";
import { normalizeRecommendationResponse } from "../utils/recommendation";
import { clearApiCache } from "../services/api";

const sessionCache = new Map();

export const useCropRecommendation = () => {
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateRecommendation = useCallback(async (formData, forceRegenerate = false) => {
    const cacheKey = JSON.stringify({
      state: String(formData.state || "").toLowerCase().trim(),
      district: String(formData.district || "").toLowerCase().trim(),
      farm_size: Number(formData.farmSize || 0),
      soil_type: String(formData.soilType || "").toLowerCase().trim(),
      water_availability: String(formData.waterAvailability || "").toLowerCase().trim()
    });

    if (!forceRegenerate && sessionCache.has(cacheKey)) {
      const cachedVal = sessionCache.get(cacheKey);
      setRecommendation(cachedVal);
      return cachedVal;
    }

    setLoading(true);

    try {
      const payload = {
        district: formData.district,
        state: formData.state,
        farm_size: Number(formData.farmSize),
        soil_type: formData.soilType,
        water_availability: formData.waterAvailability
      };

      const data = await generateCropRecommendation(payload);
      const normalized = normalizeRecommendationResponse({
        ...data,
        district: formData.district,
        state: formData.state
      });

      // Clear recommendation caches so history and recent recommendation lists reload
      try {
        localStorage.removeItem("recent_recommendation_data");
        clearApiCache();
      } catch (cacheErr) {
        console.error("Error clearing recommendation cache:", cacheErr);
      }

      sessionCache.set(cacheKey, normalized);
      setRecommendation(normalized);
      return normalized;
    } catch (error) {
      const message =
        error.response?.data?.detail ||
        error.message ||
        "Unable to generate crop recommendation right now.";

      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    generateRecommendation,
    loading,
    recommendation
  };
};

