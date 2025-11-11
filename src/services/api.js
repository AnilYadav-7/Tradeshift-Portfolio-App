import axios from "axios";

// ==============================
// Base URLs
// ==============================
const AUTH_BASE_URL = "http://localhost:8081/auth"; // Auth Service
const PMS_BASE_URL = "http://localhost:8082";       // Portfolio Management Service

// ==============================
// Axios Instances
// ==============================
const authAxios = axios.create({ 
  baseURL: AUTH_BASE_URL,
  withCredentials: true,
});

const pmsAxios = axios.create({ 
  baseURL: PMS_BASE_URL,
  withCredentials: true,
});

// ==============================
// Interceptor: Attach JWT Token
// ==============================
const attachJwtInterceptor = (instance) => {
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem("jwt");
      if (token) {
        // Remove "Bearer " if it already exists in token
        const cleanToken = token.startsWith("Bearer ") ? token.replace("Bearer ", "") : token;
        config.headers.Authorization = `Bearer ${cleanToken}`;
        console.log("✅ JWT attached to request:", config.url, "Token:", cleanToken.substring(0, 30) + "...");
      } else {
        console.warn("⚠️ No JWT found in localStorage for request:", config.url);
      }
      return config;
    },
    (error) => {
      console.error("❌ Request interceptor error:", error);
      return Promise.reject(error);
    }
  );

  // Response interceptor for better error handling
  instance.interceptors.response.use(
    (response) => {
      // Only log non-analytics responses to reduce console noise
      const url = response.config?.url || "";
      if (!url.includes("/analytics/")) {
        console.log("✅ Response received:", url);
      }
      return response;
    },
    (error) => {
      if (error.response) {
        const url = error.config?.url || "";
        const status = error.response.status;
        
        // Suppress console errors for analytics endpoints (expected to fail if not implemented)
        const isAnalyticsEndpoint = url.includes("/analytics/");
        const isExpectedError = (status === 401 || status === 500) && isAnalyticsEndpoint;
        
        if (!isExpectedError) {
          console.error("❌ API Error:", {
            url,
            status,
            data: error.response.data,
          });
        }

        // Handle 401 Unauthorized - Only clear if backend explicitly says token is invalid
        if (status === 401) {
          const errorMessage = error.response?.data?.message || "";
          const isTokenInvalid = 
            errorMessage.toLowerCase().includes("expired") ||
            errorMessage.toLowerCase().includes("invalid token") ||
            errorMessage.toLowerCase().includes("unauthorized") ||
            errorMessage.toLowerCase().includes("jwt");
          
          // Only clear token if backend explicitly says it's invalid
          // Don't clear on network errors or temporary issues
          if (isTokenInvalid && !isAnalyticsEndpoint) {
            console.error("❌ Unauthorized - Token is invalid or expired");
            const token = localStorage.getItem("jwt");
            if (token) {
              console.warn("⚠️ Clearing invalid JWT token");
              localStorage.removeItem("jwt");
              localStorage.removeItem("user");
            }
          } else if (!isAnalyticsEndpoint) {
            // Only warn for non-analytics endpoints
            console.warn("⚠️ 401 Unauthorized - Token may be missing or invalid. Please login again.");
          }
        }
      } else if (error.request) {
        const url = error.config?.url || "";
        const isAnalyticsEndpoint = url.includes("/analytics/");
        if (!isAnalyticsEndpoint) {
          console.error("❌ No response from server:", error.request);
        }
      } else {
        const url = error.config?.url || "";
        const isAnalyticsEndpoint = url.includes("/analytics/");
        if (!isAnalyticsEndpoint) {
          console.error("❌ Request setup error:", error.message);
        }
      }
      return Promise.reject(error);
    }
  );
};

attachJwtInterceptor(authAxios);
attachJwtInterceptor(pmsAxios);

// ==============================
// ROLE-BASED ACCESS HELPERS
// ==============================
export const authHelpers = {
  getUser: () => {
    try {
      const userStr = localStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error("Error parsing user data:", error);
      localStorage.removeItem("user");
      return null;
    }
  },

  getUserRole: () => {
    const user = authHelpers.getUser();
    return user?.role || null;
  },

  isAdmin: () => {
    const role = authHelpers.getUserRole();
    return role === "ADMIN";
  },

  isUser: () => {
    const role = authHelpers.getUserRole();
    return role === "USER";
  },

  getUserStatus: () => {
    const user = authHelpers.getUser();
    return user?.status || "ACTIVE";
  },

  isActive: () => {
    return (authHelpers.getUserStatus() || "ACTIVE").toUpperCase() !== "INACTIVE";
  },

  getToken: () => {
    return localStorage.getItem("jwt");
  },

  isAuthenticated: () => {
    return !!localStorage.getItem("jwt");
  },

  // New helper to check token validity
  checkTokenValidity: () => {
    const token = localStorage.getItem("jwt");
    if (!token) return false;
    
    try {
      // Basic JWT structure check
      const parts = token.replace("Bearer ", "").split(".");
      if (parts.length !== 3) {
        console.error("❌ Invalid JWT structure");
        return false;
      }
      return true;
    } catch (error) {
      console.error("❌ Token validation error:", error);
      return false;
    }
  },
};

// ==============================
// AUTH & USER API
// ==============================
export const userAPI = {
  getProfile: async () => {
    console.log("📤 Fetching user profile...");
    return (await authAxios.get("/users/profile")).data;
  },

  send2faOtp: async (verificationType) =>
    (await authAxios.post(`/users/verification/${verificationType}/send-otp`)).data,

  verifyEnable2fa: async (otp) =>
    (await authAxios.patch(`/users/enable-2fa/verify-otp/${otp}`)).data,

  updateUser: async (data) =>
    (await authAxios.put("/users/update", data)).data,

  deleteUser: async () => 
    (await authAxios.delete("/users/delete")).data,
};

// ==============================
// PORTFOLIO APIs
// ==============================
export const portfolioAPI = {
  getUserPortfolios: async () => {
    console.log("📤 Fetching user portfolios from /portfolios/user...");
    try {
      const response = await pmsAxios.get("/portfolios/user");
      console.log("✅ Portfolios received:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch portfolios:", error);
      throw error;
    }
  },

  createPortfolio: async (portfolioName, description) => {
    console.log("📤 Creating portfolio:", portfolioName);
    return (
      await pmsAxios.post("/portfolios/create", null, {
        params: { portfolioName, description },
      })
    ).data;
  },

  updatePortfolio: async (id, data) => {
    console.log("📤 Updating portfolio:", id);
    return (await pmsAxios.put(`/portfolios/${id}`, data)).data;
  },

  searchAll: async (query) => {
    console.log("📤 Searching portfolios:", query);
    return (await pmsAxios.get(`/portfolios/search`, { params: { query } })).data;
  },

  getPortfolioById: async (id) => {
    console.log("📤 Fetching portfolio by ID:", id);
    return (await pmsAxios.get(`/portfolios/${id}`)).data;
  },

  getPortfolioSummary: async (id) => {
    console.log("📤 Fetching portfolio summary:", id);
    return (await pmsAxios.get(`/portfolios/${id}/summary`)).data;
  },

  deletePortfolio: async (id) => {
    console.log("📤 Deleting portfolio:", id);
    return (await pmsAxios.delete(`/portfolios/${id}`)).data;
  },
};

// Backward compatibility alias
export const portfoliosAPI = portfolioAPI;

// ==============================
// HOLDINGS APIs
// ==============================
export const holdingsAPI = {
  getHoldingsByPortfolio: async (portfolioId) => {
    console.log("📤 Fetching holdings for portfolio:", portfolioId);
    return (await pmsAxios.get(`/holdings/${portfolioId}`)).data;
  },

  addHolding: async (portfolioId, holdingData) => {
    console.log("📤 Adding holding to portfolio:", portfolioId);
    return (await pmsAxios.post(`/holdings/${portfolioId}`, holdingData)).data;
  },

  updateHolding: async (portfolioId, symbol, holdingData) => {
    console.log("📤 Updating holding:", symbol);
    return (await pmsAxios.put(`/holdings/${portfolioId}/${symbol}`, holdingData)).data;
  },

  removeHolding: async (portfolioId, symbol) => {
    console.log("📤 Removing holding:", symbol);
    return (await pmsAxios.delete(`/holdings/${portfolioId}/${symbol}`)).data;
  },

  updateHoldingPrice: async (portfolioId, symbol, currentPrice) => {
    console.log("📤 Updating holding price:", symbol, currentPrice);
    return (
      await pmsAxios.patch(`/holdings/${portfolioId}/${symbol}/price`, null, {
        params: { currentPrice },
      })
    ).data;
  },

  searchHoldings: async (portfolioId, params) => {
    console.log("📤 Searching holdings:", params);
    return (await pmsAxios.get(`/holdings/search/${portfolioId}`, { params })).data;
  },
};

// ==============================
// TRANSACTION APIs
// ==============================
export const transactionsAPI = {
  getTransactionsByPortfolio: async (portfolioId) => {
    console.log("📤 Fetching transactions for portfolio:", portfolioId);
    return (await pmsAxios.get(`/transactions/portfolio/${portfolioId}`)).data;
  },

  addTransaction: async (portfolioId, transactionDTO) => {
    console.log("📤 Adding transaction:", transactionDTO);
    try {
      const response = await pmsAxios.post(
        `/transactions/portfolio/${portfolioId}`,
        transactionDTO
      );
      console.log("✅ Transaction added:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to add transaction:", error);
      throw error;
    }
  },

  getUserTransactions: async () => {
    console.log("📤 Fetching user transactions from /transactions/user...");
    try {
      const response = await pmsAxios.get("/transactions/user");
      console.log("✅ Transactions received:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch transactions:", error);
      throw error;
    }
  },

  getTransactionsByAsset: async (userId, assetSymbol) => {
    console.log("📤 Fetching transactions by asset:", assetSymbol);
    return (await pmsAxios.get(`/transactions/user/${userId}/asset/${assetSymbol}`)).data;
  },

  getTransactionsByDateRange: async (userId, startDate, endDate) => {
    console.log("📤 Fetching transactions by date range:", startDate, endDate);
    return (
      await pmsAxios.get(`/transactions/user/${userId}/date-range`, {
        params: { startDate, endDate },
      })
    ).data;
  },

  getTransactionSummary: async () => {
    console.log("📤 Fetching transaction summary from /transactions/user/summary...");
    try {
      const response = await pmsAxios.get("/transactions/user/summary");
      console.log("✅ Summary received:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch summary:", error);
      // Return empty summary instead of throwing
      return {
        totalTransactions: 0,
        buyTransactions: 0,
        sellTransactions: 0,
        totalBuyValue: 0,
        totalSellValue: 0,
        netTransactionValue: 0,
        totalFees: 0,
        mostTradedAsset: "N/A",
        mostTradedAssetCount: 0,
      };
    }
  },

  recalculatePortfolio: async (portfolioId) => {
    console.log("📤 Recalculating portfolio:", portfolioId);
    return (await pmsAxios.post(`/transactions/portfolio/${portfolioId}/recalculate`)).data;
  },
};

// ==============================
// ASSET PRICE APIs
// ==============================
export const assetPriceAPI = {
  getCurrentPrice: async (assetSymbol) => {
    console.log("📤 Fetching price for:", assetSymbol);
    return (await pmsAxios.get(`/asset-prices/${assetSymbol}`)).data;
  },

  getCurrentPrices: async (assetSymbols) => {
    console.log("📤 Fetching prices for:", assetSymbols);
    return (await pmsAxios.post(`/asset-prices/batch`, assetSymbols)).data;
  },

  refreshPortfolioPrices: async (portfolioId) => {
    console.log("📤 Refreshing portfolio prices:", portfolioId);
    return (await pmsAxios.post(`/asset-prices/portfolio/${portfolioId}/refresh`)).data;
  },

  getAssetsByType: async (assetType) => {
    console.log("📤 Fetching assets by type:", assetType);
    return (await pmsAxios.get(`/asset-prices/type/${assetType}`)).data;
  },

  // ADMIN-ONLY APIs
  updateAssetPrice: async (assetSymbol, newPrice) => {
    if (!authHelpers.isAdmin()) {
      throw new Error("Unauthorized: Admin access required");
    }
    console.log("📤 [ADMIN] Updating asset price:", assetSymbol, newPrice);
    return (
      await pmsAxios.put(`/asset-prices/${assetSymbol}`, null, {
        params: { newPrice },
      })
    ).data;
  },

  updateAssetPrices: async (assetSymbols, newPrices) => {
    if (!authHelpers.isAdmin()) {
      throw new Error("Unauthorized: Admin access required");
    }
    console.log("📤 [ADMIN] Bulk updating asset prices");
    return (
      await pmsAxios.put(`/asset-prices/batch`, {
        assetSymbols,
        newPrices,
      })
    ).data;
  },
};

export const analyticsAPI = {
  getPortfolioAnalytics: async (portfolioId) => {
    console.log("📤 Fetching analytics for portfolio:", portfolioId);
    try {
      const response = await pmsAxios.get(`/analytics/portfolio/${portfolioId}`);
      console.log("✅ Analytics response:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Analytics fetch failed:", error);
      throw error;
    }
  },
}; 

// ==============================
// ADMIN APIs
// ==============================

const normalizePage = (response) => {
  const data = response?.data ?? {};
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: 1,
      size: data.length,
      number: 0,
      raw: data,
    };
  }
  return {
    content: data.content ?? [],
    totalElements: data.totalElements ?? data.total ?? data.count ?? data.content?.length ?? 0,
    totalPages: data.totalPages ?? data.totalPage ?? 1,
    size: data.size ?? data.pageSize ?? data.content?.length ?? 0,
    number: data.number ?? data.page ?? 0,
    raw: data,
  };
};

export const adminUserAPI = {
  list: async (params = {}) => {
    try {
      console.log("📤 [Admin] Fetching users with params:", params);
      const response = await authAxios.get("/admin/users", { params });
      console.log("✅ [Admin] Users response:", response.data);
      return normalizePage(response);
    } catch (error) {
      console.error("❌ [Admin] Failed to fetch users:", error);
      console.error("Error details:", error.response?.data || error.message);
      throw error;
    }
  },
  getById: async (id) => {
    try {
      return (await authAxios.get(`/admin/users/${id}`)).data;
    } catch (error) {
      console.error(`❌ [Admin] Failed to fetch user ${id}:`, error);
      throw error;
    }
  },
  activate: async (id) => {
    try {
      console.log(`📤 [Admin] Activating user ${id}`);
      const result = (await authAxios.patch(`/admin/users/${id}/activate`)).data;
      console.log("✅ [Admin] User activated:", result);
      return result;
    } catch (error) {
      console.error(`❌ [Admin] Failed to activate user ${id}:`, error);
      throw error;
    }
  },
  deactivate: async (id) => {
    try {
      console.log(`📤 [Admin] Deactivating user ${id}`);
      const result = (await authAxios.patch(`/admin/users/${id}/deactivate`)).data;
      console.log("✅ [Admin] User deactivated:", result);
      return result;
    } catch (error) {
      console.error(`❌ [Admin] Failed to deactivate user ${id}:`, error);
      throw error;
    }
  },
  promote: async (id) => {
    try {
      console.log(`📤 [Admin] Promoting user ${id} to admin`);
      const result = (await authAxios.patch(`/admin/users/${id}/promote`)).data;
      console.log("✅ [Admin] User promoted:", result);
      return result;
    } catch (error) {
      console.error(`❌ [Admin] Failed to promote user ${id}:`, error);
      throw error;
    }
  },
  demote: async (id) => {
    try {
      console.log(`📤 [Admin] Demoting admin ${id} to user`);
      const result = (await authAxios.patch(`/admin/users/${id}/demote`)).data;
      console.log("✅ [Admin] Admin demoted:", result);
      return result;
    } catch (error) {
      console.error(`❌ [Admin] Failed to demote admin ${id}:`, error);
      throw error;
    }
  },
  remove: async (id) => {
    try {
      console.log(`📤 [Admin] Deleting user ${id}`);
      await authAxios.delete(`/admin/users/${id}`);
      console.log("✅ [Admin] User deleted successfully");
      return { success: true };
    } catch (error) {
      console.error(`❌ [Admin] Failed to delete user ${id}:`, error);
      throw error;
    }
  },
};

export const adminPortfolioAPI = {
  list: async (params = {}) => {
    try {
      console.log("📤 [Admin] Fetching portfolios with params:", params);
      const response = await pmsAxios.get("/admin/portfolios", { params });
      console.log("✅ [Admin] Portfolios response:", response.data);
      return normalizePage(response);
    } catch (error) {
      console.error("❌ [Admin] Failed to fetch portfolios:", error);
      console.error("Error details:", error.response?.data || error.message);
      throw error;
    }
  },
  getById: async (portfolioId) => {
    try {
      return (await pmsAxios.get(`/admin/portfolios/${portfolioId}`)).data;
    } catch (error) {
      console.error(`❌ [Admin] Failed to fetch portfolio ${portfolioId}:`, error);
      throw error;
    }
  },
  getHoldings: async (portfolioId, params = {}) => {
    try {
      return (await pmsAxios.get(`/admin/portfolios/${portfolioId}/holdings`, { params })).data;
    } catch (error) {
      console.error(`❌ [Admin] Failed to fetch holdings for portfolio ${portfolioId}:`, error);
      throw error;
    }
  },
  getTransactions: async (portfolioId, params = {}) => {
    try {
      return (await pmsAxios.get(`/admin/portfolios/${portfolioId}/transactions`, { params })).data;
    } catch (error) {
      console.error(`❌ [Admin] Failed to fetch transactions for portfolio ${portfolioId}:`, error);
      throw error;
    }
  },
};

export const adminTransactionAPI = {
  list: async (params = {}) => {
    try {
      console.log("📤 [Admin] Fetching transactions with params:", params);
      const response = await pmsAxios.get("/admin/transactions", { params });
      console.log("✅ [Admin] Transactions response:", response.data);
      return normalizePage(response);
    } catch (error) {
      console.error("❌ [Admin] Failed to fetch transactions:", error);
      console.error("Error details:", error.response?.data || error.message);
      throw error;
    }
  },
};

export const adminAnalyticsAPI = {
  getOverview: async () => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) {
        console.warn("⚠️ No token available for analytics");
        return null;
      }
      const response = await authAxios.get("/admin/analytics/overview");
      return response.data;
    } catch (error) {
      // Only log if it's not a 401 (which we already handle)
      if (error.response?.status !== 401 && error.response?.status !== 500) {
        console.warn("⚠️ Admin overview analytics not available", error.response?.status || error.message);
      }
      return null;
    }
  },
  getUserGrowth: async (params = {}) => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) {
        return [];
      }
      const response = await authAxios.get("/admin/analytics/users-growth", { params });
      return response.data || [];
    } catch (error) {
      // Only log if it's not a 401 or 500 (expected errors)
      if (error.response?.status !== 401 && error.response?.status !== 500) {
        console.warn("⚠️ Admin user growth analytics not available", error.response?.status || error.message);
      }
      return [];
    }
  },
  getPortfolioPerformance: async (params = {}) => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) {
        return [];
      }
      const response = await pmsAxios.get("/admin/analytics/portfolio-performance", { params });
      return response.data || [];
    } catch (error) {
      // Only log if it's not a 401 or 500 (expected errors)
      if (error.response?.status !== 401 && error.response?.status !== 500) {
        console.warn("⚠️ Admin portfolio performance analytics not available", error.response?.status || error.message);
      }
      return [];
    }
  },
  getAssetBreakdown: async (params = {}) => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) {
        return [];
      }
      const response = await pmsAxios.get("/admin/analytics/asset-breakdown", { params });
      return response.data || [];
    } catch (error) {
      // Only log if it's not a 401 or 500 (expected errors)
      if (error.response?.status !== 401 && error.response?.status !== 500) {
        console.warn("⚠️ Admin asset breakdown analytics not available", error.response?.status || error.message);
      }
      return [];
    }
  },
}; 

// ==============================
// EXPORT AXIOS INSTANCES (for debugging)
// ==============================
export { authAxios, pmsAxios};

