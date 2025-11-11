import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  Typography,
} from "@mui/material";
import {
  adminAnalyticsAPI,
  adminPortfolioAPI,
  adminTransactionAPI,
  adminUserAPI,
} from "../../services/api";
import AdminLayout from "../layout/AdminLayout";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";

const CHART_COLORS = ["#2563eb", "#10b981", "#f97316", "#8b5cf6", "#ef4444", "#0ea5e9"];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(
    Number(value || 0)
  );

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userPage, setUserPage] = useState(null);
  const [portfolioPage, setPortfolioPage] = useState(null);
  const [transactionPage, setTransactionPage] = useState(null);
  const [overview, setOverview] = useState(null);
  const [userGrowth, setUserGrowth] = useState([]);
  const [portfolioPerformance, setPortfolioPerformance] = useState([]);
  const [assetBreakdown, setAssetBreakdown] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        // Check if token exists before making requests
        const token = localStorage.getItem("jwt");
        if (!token) {
          setError("Session expired. Please refresh the page (F5) and login again.");
          setLoading(false);
          return;
        }

        setLoading(true);
        setError("");

        console.log("📊 [Admin Dashboard] Loading data...");
        
        // Load core data first (users, portfolios, transactions)
        const [users, portfolios, transactions] = await Promise.allSettled([
          adminUserAPI.list({ page: 0, size: 50 }),
          adminPortfolioAPI.list({ page: 0, size: 50 }),
          adminTransactionAPI.list({ page: 0, size: 50 }),
        ]);

        // Handle results
        setUserPage(users.status === "fulfilled" ? users.value : { content: [], totalElements: 0, totalPages: 0 });
        setPortfolioPage(portfolios.status === "fulfilled" ? portfolios.value : { content: [], totalElements: 0, totalPages: 0 });
        setTransactionPage(transactions.status === "fulfilled" ? transactions.value : { content: [], totalElements: 0, totalPages: 0 });

        // Load analytics (optional, can fail)
        const [overviewResult, userGrowthResult, performanceResult, assetBreakdownResult] = await Promise.allSettled([
          adminAnalyticsAPI.getOverview(),
          adminAnalyticsAPI.getUserGrowth({ range: "30d" }),
          adminAnalyticsAPI.getPortfolioPerformance({ range: "30d" }),
          adminAnalyticsAPI.getAssetBreakdown({ top: 6 }),
        ]);

        setOverview(overviewResult.status === "fulfilled" ? overviewResult.value : null);
        setUserGrowth(userGrowthResult.status === "fulfilled" ? userGrowthResult.value : []);
        setPortfolioPerformance(performanceResult.status === "fulfilled" ? performanceResult.value : []);
        setAssetBreakdown(assetBreakdownResult.status === "fulfilled" ? assetBreakdownResult.value : []);

        console.log("✅ [Admin Dashboard] Data loaded successfully");
      } catch (err) {
        console.error("❌ [Admin Dashboard] Load failed:", err);
        const errorMsg = err.response?.data?.message || err.message || "Failed to load dashboard data. Please check backend services.";
        setError(errorMsg);
        // Set empty data to prevent crashes
        setUserPage({ content: [], totalElements: 0, totalPages: 0 });
        setPortfolioPage({ content: [], totalElements: 0, totalPages: 0 });
        setTransactionPage({ content: [], totalElements: 0, totalPages: 0 });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const metrics = useMemo(() => {
    const totalUsers = overview?.totalUsers ?? userPage?.totalElements ?? 0;
    const activeUsers = overview?.activeUsers ?? userPage?.content?.filter((u) => (u.status || "ACTIVE").toUpperCase() === "ACTIVE").length ?? 0;
    const inactiveUsers = overview?.inactiveUsers ?? totalUsers - activeUsers;
    const adminCount = overview?.adminCount ?? userPage?.content?.filter((u) => u.role === "ADMIN").length ?? 0;
    const totalPortfolios = overview?.portfolioCount ?? portfolioPage?.totalElements ?? 0;
    
    // Calculate active portfolios (portfolios with holdings, transactions, or value > 0)
    const activePortfolios = portfolioPage?.content?.filter((p) => {
      // Check if portfolio has holdings array with items
      const hasHoldingsArray = Array.isArray(p.holdings) && p.holdings.length > 0;
      // Check holdings count field
      const hasHoldingsCount = (p.holdingsCount ?? p.assetCount ?? 0) > 0;
      // Check if portfolio has value
      const hasValue = Number(p.currentValue || p.totalValue || 0) > 0;
      // Check if portfolio has transactions (might be in a separate field)
      const hasTransactions = (p.transactionsCount ?? p.transactionCount ?? 0) > 0;
      return hasHoldingsArray || hasHoldingsCount || hasValue || hasTransactions;
    }).length ?? 0;
    
    const totalTransactions = overview?.transactionCount ?? transactionPage?.totalElements ?? 0;
    
    // Calculate transactions in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const transactions30Days = transactionPage?.content?.filter((txn) => {
      const txnDate = new Date(txn.date || txn.executedAt || txn.createdAt);
      return txnDate >= thirtyDaysAgo;
    }).length ?? 0;
    
    // Calculate total assets tracked (unique assets across all portfolios)
    const uniqueAssets = new Set();
    portfolioPage?.content?.forEach((portfolio) => {
      // Check if holdings is an array
      if (Array.isArray(portfolio.holdings)) {
        portfolio.holdings.forEach((holding) => {
          const symbol = holding.assetSymbol || holding.symbol;
          if (symbol) uniqueAssets.add(String(symbol).toUpperCase());
        });
      }
      // Also check for assetSymbol in transaction data if available
      transactionPage?.content?.forEach((txn) => {
        const symbol = txn.assetSymbol || txn.symbol;
        if (symbol) uniqueAssets.add(String(symbol).toUpperCase());
      });
    });
    const totalAssets = overview?.assetsTracked ?? uniqueAssets.size ?? 0;
    
    // Calculate AUM from portfolio values or holdings
    let calculatedAum = 0;
    portfolioPage?.content?.forEach((p) => {
      // If holdings array is available, calculate from holdings
      if (Array.isArray(p.holdings) && p.holdings.length > 0) {
        const portfolioValue = p.holdings.reduce((sum, h) => {
          return sum + Number(h.currentValue || (h.currentPrice || h.price || 0) * (h.quantity || h.qty || 0) || 0);
        }, 0);
        calculatedAum += portfolioValue;
      } else {
        // Otherwise use portfolio's current value
        calculatedAum += Number(p.currentValue || p.totalValue || 0);
      }
    });
    const totalAum = overview?.assetsUnderManagement ?? calculatedAum;

    return {
      totalUsers,
      activeUsers,
      inactiveUsers,
      adminCount,
      totalPortfolios,
      activePortfolios,
      totalTransactions,
      transactions30Days,
      totalAssets,
      totalAum,
    };
  }, [overview, userPage, portfolioPage, transactionPage, assetBreakdown]);

  const roleDistribution = useMemo(() => {
    if (!userPage?.content?.length) return [];
    const rolesMap = userPage.content.reduce(
      (acc, user) => {
        const key = user.role || "USER";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      {}
    );
    return Object.entries(rolesMap).map(([role, count]) => ({ name: role, value: count }));
  }, [userPage]);

  const statusDistribution = useMemo(() => {
    if (!userPage?.content?.length) return [];
    const statuses = userPage.content.reduce(
      (acc, user) => {
        const key = (user.status || "ACTIVE").toUpperCase();
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      {}
    );
    return Object.entries(statuses).map(([status, count]) => ({ name: status, value: count }));
  }, [userPage]);

  const transactionTrend = useMemo(() => {
    if (Array.isArray(portfolioPerformance) && portfolioPerformance.length) {
      return portfolioPerformance;
    }

    if (!transactionPage?.content?.length) return [];

    const grouped = transactionPage.content.reduce((acc, txn) => {
      const day = txn.date || txn.executedAt || txn.createdAt;
      if (!day) return acc;
      const key = new Date(day).toLocaleDateString();
      if (!acc[key]) {
        acc[key] = { day: key, buy: 0, sell: 0, total: 0 };
      }
      const value = Number(txn.totalValue || txn.pricePerUnit * txn.quantity || 0);
      if ((txn.type || "").toUpperCase() === "SELL") {
        acc[key].sell += value;
      } else {
        acc[key].buy += value;
      }
      acc[key].total += value;
      return acc;
    }, {});

    return Object.values(grouped).sort((a, b) => new Date(a.day) - new Date(b.day));
  }, [transactionPage, portfolioPerformance]);

  const assetPie = useMemo(() => {
    if (Array.isArray(assetBreakdown) && assetBreakdown.length) {
      return assetBreakdown.map((item) => ({
        name: item.assetType || item.name || "Unknown",
        value: Number(item.totalValue || item.count || 0),
      }));
    }

    if (!portfolioPage?.content?.length) return [];

    const aggregated = {};
    portfolioPage.content.forEach((portfolio) => {
      portfolio.holdings?.forEach((holding) => {
        const key = holding.assetType || holding.type || "ASSET";
        aggregated[key] = (aggregated[key] || 0) + Number(holding.currentValue || 0);
      });
    });
    return Object.entries(aggregated).map(([name, value]) => ({ name, value }));
  }, [assetBreakdown, portfolioPage]);

  const topPortfolios = useMemo(() => {
    if (!portfolioPage?.content?.length) return [];
    return [...portfolioPage.content]
      .map((portfolio) => {
        // Calculate profit/loss for each portfolio
        let totalValue = Number(portfolio.currentValue || portfolio.totalValue || 0);
        let invested = Number(portfolio.totalInvested || portfolio.invested || portfolio.investedValue || 0);
        
        // If holdings array is available, calculate from it
        if (portfolio.holdings && Array.isArray(portfolio.holdings) && portfolio.holdings.length > 0) {
          totalValue = portfolio.holdings.reduce((sum, h) => {
            return sum + Number(h.currentValue || (h.currentPrice || h.price || 0) * (h.quantity || h.qty || 0) || 0);
          }, 0);
          invested = portfolio.holdings.reduce((sum, h) => {
            const qty = Number(h.quantity || h.qty || 0);
            const avgPrice = Number(h.averagePrice || h.avgBuyPrice || h.avgBuy || h.avgPrice || 0);
            return sum + (qty * avgPrice);
          }, 0);
        }
        
        const profit = totalValue - invested;
        
        return {
          name: portfolio.portfolioName || portfolio.name || portfolio.id,
          value: totalValue,
          invested: invested,
          profit: profit,
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [portfolioPage]);
  
  const portfolioProfitLossData = useMemo(() => {
    if (!topPortfolios.length) return [];
    return topPortfolios.map((p) => ({
      name: p.name.length > 15 ? p.name.substring(0, 15) + "..." : p.name,
      profit: p.profit >= 0 ? p.profit : null, // Only show profit if positive
      loss: p.profit < 0 ? Math.abs(p.profit) : null, // Only show loss if negative (as positive value)
      profitLoss: p.profit, // For reference
    }));
  }, [topPortfolios]);

  if (loading) {
    return (
      <AdminLayout>
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
          <CircularProgress />
        </Box>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {error && <Alert severity="error">{error}</Alert>}

        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderTop: "4px solid #2563eb" }}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Total Users
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {metrics.totalUsers}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {metrics.adminCount} admins • {metrics.activeUsers} active
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderTop: "4px solid #10b981" }}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Active Portfolios
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {metrics.activePortfolios}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {metrics.totalPortfolios} total portfolios • {formatCurrency(metrics.totalAum)} AUM
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderTop: "4px solid #f97316" }}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Transactions (30 days)
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {metrics.transactions30Days}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {metrics.totalTransactions} total transactions • {metrics.totalAssets} assets tracked
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderTop: "4px solid #8b5cf6" }}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Inactive Users
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {metrics.inactiveUsers}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Review accounts requiring attention
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card sx={{ height: 360 }}>
              <CardContent sx={{ height: "100%" }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Trading Volume Trend
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Aggregated buy/sell values across all portfolios
                </Typography>
                {transactionTrend && transactionTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300} minHeight={200}>
                    <LineChart data={transactionTrend} margin={{ top: 30, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                    <Line type="monotone" dataKey="buy" name="Buy" stroke="#10b981" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="sell" name="Sell" stroke="#ef4444" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="total" name="Total" stroke="#2563eb" strokeWidth={2} dot={false} />
                  </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 300 }}>
                    <Typography variant="body2" color="text.secondary">No transaction data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card sx={{ height: 360 }}>
              <CardContent sx={{ height: "100%" }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Asset Allocation
                </Typography>
                {assetPie && assetPie.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300} minHeight={200}>
                    <PieChart>
                      <Pie dataKey="value" data={assetPie} outerRadius={100} label>
                        {assetPie.map((entry, index) => (
                          <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 300 }}>
                    <Typography variant="body2" color="text.secondary">No asset data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: 320 }}>
              <CardContent sx={{ height: "100%" }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Role Mix
                </Typography>
                {roleDistribution && roleDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280} minHeight={200}>
                    <BarChart data={roleDistribution}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#2563eb" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 280 }}>
                    <Typography variant="body2" color="text.secondary">No role data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ height: 320 }}>
              <CardContent sx={{ height: "100%" }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Status Snapshot
                </Typography>
                {statusDistribution && statusDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280} minHeight={200}>
                    <BarChart data={statusDistribution}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#10b981" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 280 }}>
                    <Typography variant="body2" color="text.secondary">No status data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Portfolio Performance (Profit/Loss)
            </Typography>
            {portfolioProfitLossData && portfolioProfitLossData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400} minHeight={300}>
                <LineChart data={portfolioProfitLossData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    interval={0}
                  />
                  <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === "profit") return [formatCurrency(value), "Profit"];
                      if (name === "loss") return [formatCurrency(value), "Loss"];
                      return [formatCurrency(value), "Value"];
                    }}
                    labelFormatter={(label) => `Portfolio: ${label}`}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="profit" 
                    name="Profit" 
                    stroke="#10b981" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: "#10b981" }}
                    activeDot={{ r: 6 }}
                    connectNulls={false}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="loss" 
                    name="Loss" 
                    stroke="#ef4444" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: "#ef4444" }}
                    activeDot={{ r: 6 }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 400 }}>
                <Typography variant="body2" color="text.secondary">
                  No portfolio performance data available yet.
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>
    </AdminLayout>
  );
};

export default AdminDashboard;

