import { useState, useEffect, useMemo } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  Alert,
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useAuth } from "../contexts/AuthContext";
import {
  userAPI,
  portfoliosAPI,
  holdingsAPI,
  assetPriceAPI,
} from "../services/api";
import PortfolioAnalytics from "./portfolio/PortfolioAnalytics";
import Layout from "./layout/Layout";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartTooltip,
} from "recharts";

const ALLOCATION_COLORS = [
  "#2563eb",
  "#10b981",
  "#f97316",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
];

const PortfolioDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState(user);
  const [portfolios, setPortfolios] = useState([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState("");
  const [holdings, setHoldings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(0);

  const userRole = (user?.role || "USER").toUpperCase();
  const isAdmin = userRole === "ADMIN";

  // Create Portfolio Dialog
  const [openCreate, setOpenCreate] = useState(false);
  const [newPortfolioName, setNewPortfolioName] = useState("");
  const [newPortfolioDesc, setNewPortfolioDesc] = useState("");

  // 📊 CALCULATED SUMMARY FROM HOLDINGS
  const calculateSummary = () => {
    if (!holdings || holdings.length === 0) {
      return {
        totalValue: 0,
        totalInvested: 0,
        totalProfitLoss: 0,
      };
    }

    const totalInvested = holdings.reduce(
      (sum, h) => sum + (h.investedValue || 0),
      0
    );
    const totalValue = holdings.reduce(
      (sum, h) => sum + (h.currentValue || 0),
      0
    );
    const totalProfitLoss = totalValue - totalInvested;

    return {
      totalValue,
      totalInvested,
      totalProfitLoss,
    };
  };

  const summary = calculateSummary();

  const allocationData = useMemo(() => {
    if (!holdings || holdings.length === 0) return [];
    return holdings
      .filter((holding) => Number(holding.currentValue || 0) > 0)
      .map((holding) => ({
        name: holding.assetSymbol || holding.assetName,
        value: Number(holding.currentValue || 0),
      }));
  }, [holdings]);

  const topMovers = useMemo(() => {
    if (!holdings || holdings.length === 0) return [];
    return [...holdings]
      .sort((a, b) => (b.changePercentage || 0) - (a.changePercentage || 0))
      .slice(0, 5);
  }, [holdings]);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const profileData = await userAPI.getProfile();
        setProfile(profileData);

        const userPortfolios = await portfoliosAPI.getUserPortfolios();
        setPortfolios(userPortfolios);

        if (userPortfolios.length > 0) {
          const first = userPortfolios[0];
          setSelectedPortfolio(first.id);
          await loadPortfolioData(first.id);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, []);

  const loadPortfolioData = async (id) => {
    try {
      setSelectedPortfolio(id);
      const holdingsData = await holdingsAPI.getHoldingsByPortfolio(id);
      setHoldings(Array.isArray(holdingsData) ? holdingsData : []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Error fetching portfolio data.");
    }
  };

  const handleCreatePortfolio = async () => {
    try {
      if (!newPortfolioName.trim())
        return setError("Portfolio name is required.");

      const res = await portfoliosAPI.createPortfolio(
        newPortfolioName,
        newPortfolioDesc
      );
      setMessage(`Portfolio "${res.portfolioName}" created successfully!`);
      setOpenCreate(false);
      setNewPortfolioName("");
      setNewPortfolioDesc("");

      const updated = await portfoliosAPI.getUserPortfolios();
      setPortfolios(updated);

      if (res.id) {
        await loadPortfolioData(res.id);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to create portfolio.");
    }
  };

  const handleRefreshPrices = async () => {
    if (!selectedPortfolio) return;

    try {
      setRefreshing(true);
      setMessage("");
      setError("");

      await assetPriceAPI.refreshPortfolioPrices(selectedPortfolio);
      await loadPortfolioData(selectedPortfolio);

      setMessage("✅ All prices refreshed successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error(err);
      setError("❌ Failed to refresh prices. Please try again.");
    } finally {
      setRefreshing(false);
    }
  };

  if (!authLoading && isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (loading)
    return (
      <Layout>
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="80vh"
        >
          <CircularProgress />
        </Box>
      </Layout>
    );

  return (
    <Layout>
      <Container maxWidth="xl" sx={{ mt: 2 }}>
        {/* ✅ Only show Two-Factor alert (Role chip & Avatar removed) */}
        {profile && profile.twoFactorEnabled === false && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            For security, please enable Two-Factor Authentication in{" "}
            <Link to="/settings">Settings</Link>.
          </Alert>
        )}

        {/* Portfolio Select + Actions */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <FormControl sx={{ width: "60%" }}>
            <InputLabel>Select Portfolio</InputLabel>
            <Select
              value={selectedPortfolio}
              label="Select Portfolio"
              onChange={(e) => loadPortfolioData(e.target.value)}
            >
              {portfolios.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.portfolioName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box display="flex" gap={2}>
            <Button
              variant="contained"
              color="info"
              startIcon={<RefreshIcon />}
              onClick={handleRefreshPrices}
              disabled={refreshing || !selectedPortfolio}
            >
              {refreshing ? "Refreshing..." : "Refresh Prices"}
            </Button>

            <Button
              variant="contained"
              color="success"
              onClick={() => setOpenCreate(true)}
            >
              + Create Portfolio
            </Button>
          </Box>
        </Box>

        {message && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          sx={{ mb: 3 }}
        >
          <Tab label="Overview" />
          <Tab label="Analytics" />
        </Tabs>

        {/* Overview Tab */}
        {activeTab === 0 && (
          <Grid container spacing={3}>
            {/* 📊 SUMMARY CARDS */}
            <Grid item xs={12} md={3}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Total Value
                  </Typography>
                  <Typography variant="h4" fontWeight="700" color="primary.main">
                    ${summary.totalValue.toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Current portfolio worth
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Total Invested
                  </Typography>
                  <Typography variant="h4" fontWeight="700" color="info.main">
                    ${summary.totalInvested.toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Initial investment amount
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Profit/Loss
                  </Typography>
                  <Typography
                    variant="h4"
                    fontWeight="700"
                    color={
                      summary.totalProfitLoss >= 0
                        ? "success.main"
                        : "error.main"
                    }
                  >
                    {summary.totalProfitLoss >= 0 ? "+" : ""}$
                    {summary.totalProfitLoss.toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {summary.totalProfitLoss >= 0 ? "Gain" : "Loss"} from
                    investments
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={3}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Holdings
                  </Typography>
                  <Typography variant="h4" fontWeight="700" color="secondary.main">
                    {holdings.length}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Number of assets
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {allocationData.length > 0 && (
              <Grid item xs={12} md={6}>
                <Card sx={{ boxShadow: 3, height: "100%" }}>
                  <CardContent>
                    <Typography variant="h6" fontWeight="600">
                      Asset Allocation
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Distribution based on current value
                    </Typography>
                    <Box sx={{ height: 260 }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            dataKey="value"
                            data={allocationData}
                            outerRadius={100}
                            label
                          >
                            {allocationData.map((entry, index) => (
                              <Cell
                                key={entry.name}
                                fill={
                                  ALLOCATION_COLORS[
                                    index % ALLOCATION_COLORS.length
                                  ]
                                }
                              />
                            ))}
                          </Pie>
                          <RechartTooltip
                            formatter={(value) =>
                              `$${Number(value).toFixed(2)}`
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}

            <Grid item xs={12} md={allocationData.length > 0 ? 6 : 12}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography variant="h6" fontWeight="600">
                    Top Movers
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Based on percentage change today
                  </Typography>
                  <Box
                    sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.5 }}
                  >
                    {topMovers.length ? (
                      topMovers.map((asset) => (
                        <Box
                          key={asset.assetSymbol}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            borderBottom: "1px dashed rgba(0,0,0,0.08)",
                            pb: 1,
                          }}
                        >
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {asset.assetSymbol}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {asset.assetName}
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: "right" }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              ${Number(asset.currentValue || 0).toFixed(2)}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color:
                                  (asset.changePercentage || 0) >= 0
                                    ? "success.main"
                                    : "error.main",
                              }}
                            >
                              {(asset.changePercentage || 0) >= 0 ? "+" : ""}
                              {Number(asset.changePercentage || 0).toFixed(2)}%
                            </Typography>
                          </Box>
                        </Box>
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No holdings yet to calculate performance.
                      </Typography>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Holdings Table */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom fontWeight="600">
                    Holdings ({holdings.length})
                  </Typography>
                  <TableContainer component={Paper}>
                    <Table size="small">
                      <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: "bold" }}>Symbol</TableCell>
                          <TableCell sx={{ fontWeight: "bold" }}>Name</TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold" }}>
                            Quantity
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold" }}>
                            Price
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold" }}>
                            Value
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold" }}>
                            Change%
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {holdings.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                              <Typography variant="body2" color="text.secondary">
                                No holdings found. Add holdings to see them here.
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          holdings.map((h) => (
                            <TableRow key={h.assetSymbol}>
                              <TableCell>
                                <Chip label={h.assetSymbol} size="small" color="primary" />
                              </TableCell>
                              <TableCell>{h.assetName}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: "500" }}>
                                {h.quantity ?? 0}
                              </TableCell>
                              <TableCell align="right">
                                ${Number(h.currentPrice || 0).toFixed(2)}
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: "500" }}>
                                ${Number(h.currentValue || 0).toFixed(2)}
                              </TableCell>
                              <TableCell
                                align="right"
                                sx={{
                                  color:
                                    (h.changePercentage || 0) >= 0
                                      ? "success.main"
                                      : "error.main",
                                  fontWeight: "700",
                                }}
                              >
                                {(h.changePercentage || 0) >= 0 ? "+" : ""}
                                {Number(h.changePercentage || 0).toFixed(2)}%
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* ✅ Analytics Tab */}
        {activeTab === 1 &&
          (selectedPortfolio ? (
            <PortfolioAnalytics portfolioId={selectedPortfolio} />
          ) : (
            <Card sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                📊 Analytics Dashboard
              </Typography>
              <Alert severity="info">
                Please select a portfolio to view analytics
              </Alert>
            </Card>
          ))}

        {/* Create Portfolio Dialog */}
        <Dialog
          open={openCreate}
          onClose={() => setOpenCreate(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Create New Portfolio</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="Portfolio Name"
              value={newPortfolioName}
              onChange={(e) => setNewPortfolioName(e.target.value)}
              sx={{ mt: 1 }}
              required
            />
            <TextField
              fullWidth
              label="Description"
              value={newPortfolioDesc}
              onChange={(e) => setNewPortfolioDesc(e.target.value)}
              sx={{ mt: 2 }}
              multiline
              rows={3}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button onClick={handleCreatePortfolio} variant="contained">
              Create
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
};

export default PortfolioDashboard;
