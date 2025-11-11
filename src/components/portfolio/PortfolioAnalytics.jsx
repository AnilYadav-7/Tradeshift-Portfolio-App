// src/components/portfolio/PortfolioAnalytics.jsx
import { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Grid,
  Tabs,
  Tab,
  Alert,
  Paper,
} from "@mui/material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { analyticsAPI } from "../../services/api";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#FF6B9D", "#C49FFF", "#FFD93D"];

const PortfolioAnalytics = ({ portfolioId }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeframe, setTimeframe] = useState(0); // 0=Daily, 1=Weekly, 2=Monthly, 3=Yearly

  useEffect(() => {
    if (portfolioId) {
      fetchAnalytics();
    }
  }, [portfolioId]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");
      console.log("📊 Fetching analytics for portfolio:", portfolioId);
      const data = await analyticsAPI.getPortfolioAnalytics(portfolioId);
      console.log("✅ Analytics data received:", data);
      setAnalytics(data);
    } catch (err) {
      console.error("❌ Error fetching analytics:", err);
      setError("Failed to load analytics data: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={5}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!analytics) {
    return <Alert severity="info">No analytics data available</Alert>;
  }

  // Select data based on timeframe
  const getChartData = () => {
    switch (timeframe) {
      case 0:
        return analytics.dailyData || [];
      case 1:
        return analytics.weeklyData || [];
      case 2:
        return analytics.monthlyData || [];
      case 3:
        return analytics.yearlyData || [];
      default:
        return analytics.dailyData || [];
    }
  };

  const chartData = getChartData();

  return (
    <Box>
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Current Value
              </Typography>
              <Typography variant="h5" fontWeight="700" color="primary">
                ${analytics.currentValue?.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Total portfolio worth
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Total Invested
              </Typography>
              <Typography variant="h5" fontWeight="700" color="info.main">
                ${analytics.totalInvested?.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Initial investment
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Profit/Loss
              </Typography>
              <Typography
                variant="h5"
                fontWeight="700"
                color={analytics.totalProfitLoss >= 0 ? "success.main" : "error.main"}
              >
                {analytics.totalProfitLoss >= 0 ? "+" : ""}${analytics.totalProfitLoss?.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {analytics.totalProfitLoss >= 0 ? "Gain" : "Loss"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Return %
              </Typography>
              <Typography
                variant="h5"
                fontWeight="700"
                color={analytics.profitLossPercentage >= 0 ? "success.main" : "error.main"}
              >
                {analytics.profitLossPercentage >= 0 ? "+" : ""}{analytics.profitLossPercentage?.toFixed(2)}%
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Overall return
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Time-series Chart */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom fontWeight="600">
            📈 Portfolio Performance Over Time
          </Typography>
          <Tabs value={timeframe} onChange={(e, v) => setTimeframe(v)} sx={{ mb: 2 }}>
            <Tab label="Daily (30 days)" />
            <Tab label="Weekly (12 weeks)" />
            <Tab label="Monthly (12 months)" />
            <Tab label="Yearly (5 years)" />
          </Tabs>

          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px' }}
                  formatter={(value) => `$${Number(value).toFixed(2)}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="portfolioValue"
                  stroke="#1976d2"
                  name="Portfolio Value"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="profitLoss"
                  stroke={analytics.totalProfitLoss >= 0 ? "#2e7d32" : "#d32f2f"}
                  name="Profit/Loss"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Alert severity="info" sx={{ mt: 2 }}>
              No data available for selected timeframe. Add transactions to see analytics.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Asset Allocation Pie Chart */}
      {analytics.assetAllocations && analytics.assetAllocations.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom fontWeight="600">
              🥧 Asset Allocation
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analytics.assetAllocations}
                      dataKey="percentage"
                      nameKey="assetSymbol"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry) => `${entry.assetSymbol}: ${entry.percentage.toFixed(1)}%`}
                      labelLine={{ stroke: '#666', strokeWidth: 1 }}
                    >
                      {analytics.assetAllocations.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${Number(value).toFixed(2)}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </Grid>
              <Grid item xs={12} md={6}>
                <Paper elevation={0} sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight="600" gutterBottom>
                    Holdings Breakdown
                  </Typography>
                  {analytics.assetAllocations.map((asset, index) => (
                    <Box
                      key={index}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        py: 1,
                        borderBottom: index < analytics.assetAllocations.length - 1 ? "1px solid #e0e0e0" : "none",
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            bgcolor: COLORS[index % COLORS.length],
                          }}
                        />
                        <Typography variant="body2" fontWeight="500">
                          {asset.assetSymbol}
                        </Typography>
                      </Box>
                      <Box textAlign="right">
                        <Typography variant="body2" fontWeight="600">
                          ${asset.value.toFixed(2)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {asset.percentage.toFixed(2)}%
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Paper>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Performance Metrics */}
      {analytics.performanceMetrics && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom fontWeight="600">
              📊 Performance Metrics
            </Typography>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Total Transactions
                </Typography>
                <Typography variant="h6" fontWeight="600">
                  {analytics.performanceMetrics.totalTransactions}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Best Day
                </Typography>
                <Typography variant="h6" fontWeight="600" color="success.main">
                  +{analytics.performanceMetrics.bestDay?.toFixed(2)}%
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Worst Day
                </Typography>
                <Typography variant="h6" fontWeight="600" color="error.main">
                  {analytics.performanceMetrics.worstDay?.toFixed(2)}%
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Avg Return
                </Typography>
                <Typography variant="h6" fontWeight="600">
                  {analytics.performanceMetrics.averageReturn?.toFixed(2)}%
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default PortfolioAnalytics;
