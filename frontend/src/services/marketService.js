import api from "./api";

export const fetchMarketAnalysis = async (config = {}) => {
  const response = await api.get("/market/analyze", config);
  
  if (response.data?.error) {
    throw new Error(response.data.error);
  }

  return response.data;
};

