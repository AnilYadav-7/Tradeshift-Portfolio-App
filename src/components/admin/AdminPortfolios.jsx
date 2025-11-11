import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  InputAdornment,
  MenuItem,
  Pagination,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { Search as SearchIcon, Email as EmailIcon } from "@mui/icons-material";
import { adminPortfolioAPI } from "../../services/api";
import AdminLayout from "../layout/AdminLayout";

const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "—");

const AdminPortfolios = () => {
  const [filters, setFilters] = useState({
    search: "",
    userEmail: "",
    startDate: "",
    endDate: "",
  });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedPortfolio, setSelectedPortfolio] = useState(null);
  const [portfolioDetails, setPortfolioDetails] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadPortfolios = async () => {
    try {
      // Check if token exists before making request
      const token = localStorage.getItem("jwt");
      if (!token) {
        setError("Session expired. Please refresh the page (F5) and login again.");
        setData({ content: [], totalPages: 0, totalElements: 0 });
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      const params = {
        page: page - 1,
        size,
      };
      
      // Unified search
      if (filters.search) {
        params.search = filters.search;
      }
      
      // User email search
      if (filters.userEmail) {
        params.userEmail = filters.userEmail.trim();
      }
      
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      
      const response = await adminPortfolioAPI.list(params);
      
      // Ensure all portfolio data has user information
      if (response?.content) {
        // First, fetch all users to create an email-to-name mapping
        let usersMap = new Map();
        try {
          const { adminUserAPI } = await import("../../services/api");
          const usersResponse = await adminUserAPI.list({ page: 0, size: 100 }).catch(() => ({ content: [] }));
          if (usersResponse?.content) {
            usersResponse.content.forEach((user) => {
              if (user.email) {
                usersMap.set(user.email.toLowerCase(), {
                  fullName: user.fullName || user.name,
                  email: user.email,
                });
              }
            });
            console.log(`✅ Loaded ${usersMap.size} users for owner name matching`);
          }
        } catch (err) {
          console.warn("⚠️ Could not load users list for owner matching", err);
        }
        
        // Fetch user details for portfolios missing owner info
        const portfoliosWithUserInfo = await Promise.all(
          response.content.map(async (portfolio) => {
            // Try multiple field names for user info
            let ownerName = 
              portfolio.ownerName || 
              portfolio.ownerFullName ||
              portfolio.userFullName || 
              portfolio.userName ||
              portfolio.user?.fullName || 
              portfolio.user?.name ||
              portfolio.owner?.fullName ||
              portfolio.owner?.name ||
              portfolio.createdBy?.fullName ||
              portfolio.createdBy?.name ||
              null;
            
            let ownerEmail = 
              portfolio.ownerEmail || 
              portfolio.userEmail || 
              portfolio.user?.email ||
              portfolio.owner?.email ||
              portfolio.createdBy?.email ||
              null;
            
            // Clean email
            if (ownerEmail) {
              ownerEmail = String(ownerEmail).trim().toLowerCase();
              if (ownerEmail === "" || ownerEmail === "null" || ownerEmail === "undefined") {
                ownerEmail = null;
              }
            }
            
            // If we have email but no name, try to match from users list
            if (ownerEmail && !ownerName && usersMap.size > 0) {
              const userInfo = usersMap.get(ownerEmail);
              if (userInfo && userInfo.fullName) {
                ownerName = userInfo.fullName;
                console.log(`✅ Matched owner by email for portfolio ${portfolio.id}:`, { ownerName, ownerEmail });
              }
            }
            
            // If owner info is still missing, try to fetch from user API using userId or ownerId
            if (!ownerName || !ownerEmail) {
              const userId = portfolio.userId || portfolio.ownerId || portfolio.createdBy?.id || portfolio.user?.id || portfolio.owner?.id;
              // Validate userId is a number, not an email
              if (userId && !isNaN(Number(userId)) && !String(userId).includes("@")) {
                try {
                  const { adminUserAPI } = await import("../../services/api");
                  const userData = await adminUserAPI.getById(String(userId).trim()).catch(() => null);
                  if (userData) {
                    ownerName = ownerName || userData.fullName || userData.name || null;
                    ownerEmail = ownerEmail || userData.email || null;
                    console.log(`✅ Fetched user data for portfolio ${portfolio.id}:`, { ownerName, ownerEmail });
                  }
                } catch (err) {
                  // Silently fail - we already tried email matching
                  console.warn(`⚠️ Could not fetch user ${userId} for portfolio ${portfolio.id}`);
                }
              }
            }
            
            const normalizedPortfolio = {
              ...portfolio,
              ownerName: ownerName || "—",
              ownerEmail: ownerEmail || "—",
            };
            
            return normalizedPortfolio;
          })
        );
        
        response.content = portfoliosWithUserInfo;
        console.log(`✅ [Admin Portfolios] Processed ${portfoliosWithUserInfo.length} portfolios with owner info`);
      }
      
      setData(response);
    } catch (err) {
      console.error("Failed to fetch portfolios", err);
      let errorMsg = err.response?.data?.message || err.message || "Failed to load portfolios. Please check your connection.";
      
      // Handle 401 specifically
      if (err.response?.status === 401) {
        errorMsg = "Session expired! Please refresh the page (F5) and login again to continue.";
      }
      
      setError(errorMsg);
      setData({ content: [], totalPages: 0, totalElements: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size]);

  // Reload when filters change (but not on initial mount)
  useEffect(() => {
    if (page === 1) {
      // Only reload if we're on page 1 to avoid double loading
      const timer = setTimeout(() => {
        if (filters.search || filters.userEmail || filters.startDate || filters.endDate) {
          loadPortfolios();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search, filters.userEmail, filters.startDate, filters.endDate]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    setPage(1);
    setError("");
    loadPortfolios();
  };

  const handleReset = () => {
    setFilters({ search: "", userEmail: "", startDate: "", endDate: "" });
    setPage(1);
    setSize(10);
    setTimeout(() => loadPortfolios(), 100);
  };

  const openDetails = async (portfolio) => {
    if (!portfolio || !portfolio.id) {
      setError("Invalid portfolio selected");
      return;
    }
    
    try {
      setSelectedPortfolio(portfolio);
      setDialogOpen(true);
      setActiveTab(0);
      setDetailLoading(true);
      setError("");

      // Use portfolio data as fallback
      const fallbackData = {
        id: portfolio.id,
        portfolioName: portfolio.portfolioName || portfolio.name,
        description: portfolio.description,
        ownerName: portfolio.ownerName || portfolio.userFullName || portfolio.user?.fullName || portfolio.user?.name || "—",
        ownerEmail: portfolio.ownerEmail || portfolio.userEmail || portfolio.user?.email || "—",
        currentValue: portfolio.currentValue || portfolio.totalValue || 0,
        totalInvested: portfolio.totalInvested || 0,
        totalProfit: portfolio.totalProfit,
        createdAt: portfolio.createdAt,
        updatedAt: portfolio.updatedAt,
      };

      const [detailData, holdingsData, transactionsData] = await Promise.all([
        adminPortfolioAPI.getById(portfolio.id).catch((e) => {
          console.error("Failed to load portfolio details, using fallback", e);
          return fallbackData;
        }),
        adminPortfolioAPI.getHoldings(portfolio.id).catch((e) => {
          console.error("Failed to load holdings", e);
          // Try to use holdings from portfolio if available
          return portfolio.holdings || [];
        }),
        adminPortfolioAPI.getTransactions(portfolio.id, { size: 100 }).catch(async (e) => {
          console.error("Failed to load transactions from admin API, trying user API", e);
          // Fallback to user transactions API
          try {
            const { transactionsAPI } = await import("../../services/api");
            const userTxnData = await transactionsAPI.getTransactionsByPortfolio(portfolio.id);
            return Array.isArray(userTxnData) ? userTxnData : userTxnData?.content || [];
          } catch (fallbackErr) {
            console.error("Fallback transaction fetch also failed", fallbackErr);
            return [];
          }
        }),
      ]);

      // Merge detail data with fallback to ensure all fields are present
      const mergedDetails = {
        ...fallbackData,
        ...(detailData || {}),
      };

      setPortfolioDetails(mergedDetails);
      
      // Handle holdings data - could be array or paginated response
      let holdingsList = [];
      if (Array.isArray(holdingsData)) {
        holdingsList = holdingsData;
      } else if (holdingsData?.content) {
        holdingsList = holdingsData.content;
      } else if (holdingsData?.data) {
        holdingsList = Array.isArray(holdingsData.data) ? holdingsData.data : [];
      }
      setHoldings(holdingsList);

      // Handle transactions data - could be array or paginated response
      let transactionsList = [];
      if (Array.isArray(transactionsData)) {
        transactionsList = transactionsData;
      } else if (transactionsData?.content) {
        transactionsList = transactionsData.content;
      } else if (transactionsData?.data) {
        transactionsList = Array.isArray(transactionsData.data) ? transactionsData.data : [];
      }
      setTransactions(transactionsList);
    } catch (err) {
      console.error("Portfolio detail load failed", err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to load portfolio details. Please try again.";
      setError(errorMsg);
      // Still show the dialog with fallback data
      setPortfolioDetails({
        id: portfolio.id,
        portfolioName: portfolio.portfolioName || portfolio.name,
        description: portfolio.description,
        ownerName: portfolio.ownerName || portfolio.userFullName || portfolio.user?.fullName || portfolio.user?.name || "—",
        ownerEmail: portfolio.ownerEmail || portfolio.userEmail || portfolio.user?.email || "—",
        currentValue: portfolio.currentValue || portfolio.totalValue || 0,
        totalInvested: portfolio.totalInvested || 0,
        createdAt: portfolio.createdAt,
      });
      setHoldings(portfolio.holdings || []);
      setTransactions([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setPortfolioDetails(null);
    setHoldings([]);
    setTransactions([]);
  };

  return (
    <AdminLayout>
      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ py: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="flex-end" flexWrap="wrap">
              <TextField
                label="Search"
                placeholder="ID, name, owner, or asset"
                value={filters.search || ""}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleSubmit(e);
                  }
                }}
                size="small"
                sx={{ flex: 1, minWidth: 200 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="User Email"
                placeholder="user@example.com"
                value={filters.userEmail || ""}
                onChange={(e) => setFilters((prev) => ({ ...prev, userEmail: e.target.value }))}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleSubmit(e);
                  }
                }}
                size="small"
                sx={{ minWidth: 200 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="Start Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                size="small"
                sx={{ minWidth: 150 }}
              />
              <TextField
                label="End Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filters.endDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                size="small"
                sx={{ minWidth: 150 }}
              />
              <Button type="button" variant="contained" onClick={handleSubmit} size="small" sx={{ minWidth: 80 }}>
                Search
              </Button>
              <Button type="button" variant="outlined" onClick={handleReset} size="small" sx={{ minWidth: 80 }}>
                Reset
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "block" }}>
              Showing {data.content?.length || 0} of {data.totalElements || 0} portfolios
            </Typography>
          </CardContent>
        </Card>

        {error && <Alert severity="error">{error}</Alert>}

        <Card>
          <CardContent sx={{ p: 0 }}>
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 240 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell align="right">Assets</TableCell>
                      <TableCell align="right">Current Value</TableCell>
                      <TableCell align="right">P/L</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Updated</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data.content || []).map((portfolio) => {
                      // Calculate from holdings if available, otherwise use portfolio values
                      let assetsCount = portfolio.holdingsCount ?? portfolio.assetCount ?? 0;
                      let totalValue = Number(portfolio.currentValue || portfolio.totalValue || 0);
                      let invested = Number(portfolio.totalInvested || portfolio.invested || portfolio.investedValue || 0);
                      
                      // If holdings array is available, calculate from it
                      if (portfolio.holdings && Array.isArray(portfolio.holdings) && portfolio.holdings.length > 0) {
                        assetsCount = portfolio.holdings.length;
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
                      const changeColor = profit >= 0 ? "success" : "error";
                      
                      return (
                        <TableRow key={portfolio.id} hover>
                          <TableCell>#{portfolio.id}</TableCell>
                          <TableCell>
                            <Stack spacing={0.5}>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {portfolio.portfolioName || portfolio.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {portfolio.description || "No description"}
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              color="primary"
                              label={assetsCount}
                            />
                          </TableCell>
                          <TableCell align="right">${totalValue.toFixed(2)}</TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              color={changeColor}
                              label={`${profit >= 0 ? "+" : ""}$${profit.toFixed(2)}`}
                            />
                          </TableCell>
                          <TableCell>{formatDateTime(portfolio.createdAt)}</TableCell>
                          <TableCell>{formatDateTime(portfolio.updatedAt)}</TableCell>
                          <TableCell align="right">
                            <Button size="small" variant="outlined" onClick={() => openDetails(portfolio)}>
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {!data.content?.length && (
                      <TableRow>
                        <TableCell colSpan={8} align="center">
                          <Typography variant="body2" color="text.secondary">
                            No portfolios match your filters.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ p: 2 }} justifyContent="space-between" alignItems="center">
              <TextField
                label="Rows"
                select
                size="small"
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(1);
                }}
                sx={{ width: 120 }}
              >
                {[10, 25, 50].map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>
              <Pagination
                count={Math.max(data.totalPages || 0, 1)}
                page={page}
                onChange={(_, value) => setPage(value)}
                color="primary"
              />
            </Stack>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="lg">
          <DialogTitle>Portfolio Overview</DialogTitle>
          <DialogContent dividers>
            {detailLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 240 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Stack spacing={3}>
                {portfolioDetails && (() => {
                  // Get owner name with comprehensive fallbacks
                  const ownerName = portfolioDetails.ownerName || 
                    portfolioDetails.ownerFullName ||
                    portfolioDetails.userFullName || 
                    portfolioDetails.userName ||
                    portfolioDetails.user?.fullName || 
                    portfolioDetails.user?.name ||
                    portfolioDetails.owner?.fullName ||
                    portfolioDetails.owner?.name ||
                    selectedPortfolio?.ownerName ||
                    selectedPortfolio?.userFullName ||
                    selectedPortfolio?.user?.fullName ||
                    "—";
                  
                  const ownerEmail = portfolioDetails.ownerEmail || 
                    portfolioDetails.userEmail || 
                    portfolioDetails.user?.email ||
                    portfolioDetails.owner?.email ||
                    selectedPortfolio?.ownerEmail ||
                    selectedPortfolio?.userEmail ||
                    "—";
                  
                  return (
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {portfolioDetails.portfolioName || portfolioDetails.name || selectedPortfolio?.portfolioName || selectedPortfolio?.name || "Unnamed Portfolio"}
                      </Typography>
                      {portfolioDetails.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          {portfolioDetails.description}
                        </Typography>
                      )}
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        <strong>Owner:</strong> {ownerName} {ownerEmail && ownerEmail !== "—" && `• ${ownerEmail}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Created: {formatDateTime(portfolioDetails.createdAt || portfolioDetails.created || selectedPortfolio?.createdAt)}
                      </Typography>
                    </Box>
                  );
                })()}

                <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)}>
                  <Tab label="Overview" />
                  <Tab label={`Holdings (${holdings.length})`} />
                  <Tab label={(() => {
                    // Calculate filtered transaction count for tab label
                    if (holdings.length === 0) return `Transactions (${transactions.length})`;
                    const portfolioAssetSymbols = new Set();
                    holdings.forEach((h) => {
                      const symbol = (h.assetSymbol || h.symbol || "").toUpperCase();
                      if (symbol) portfolioAssetSymbols.add(symbol);
                    });
                    const filteredCount = portfolioAssetSymbols.size > 0
                      ? transactions.filter((txn) => {
                          const txnSymbol = (txn.assetSymbol || txn.symbol || "").toUpperCase();
                          return txnSymbol && portfolioAssetSymbols.has(txnSymbol);
                        }).length
                      : transactions.length;
                    return `Transactions (${filteredCount})`;
                  })()} />
                </Tabs>

                {activeTab === 0 && portfolioDetails && (() => {
                  // Calculate from holdings if available (avg buy price * quantity)
                  let calculatedInvested = 0;
                  let calculatedCurrent = 0;
                  
                  if (holdings && holdings.length > 0) {
                    calculatedInvested = holdings.reduce((sum, h) => {
                      const qty = Number(h.quantity || h.qty || 0);
                      const avgPrice = Number(h.averagePrice || h.avgBuyPrice || h.avgBuy || h.avgPrice || 0);
                      return sum + (qty * avgPrice);
                    }, 0);
                    
                    calculatedCurrent = holdings.reduce((sum, h) => {
                      return sum + Number(h.currentValue || (h.currentPrice || h.price || 0) * (h.quantity || h.qty || 0) || 0);
                    }, 0);
                  }
                  
                  // Use calculated values if available, otherwise use portfolio details
                  const invested = calculatedInvested > 0 
                    ? calculatedInvested 
                    : Number(portfolioDetails.totalInvested || portfolioDetails.invested || portfolioDetails.investedValue || 0);
                  
                  const current = calculatedCurrent > 0 
                    ? calculatedCurrent 
                    : Number(portfolioDetails.currentValue || portfolioDetails.totalValue || portfolioDetails.value || 0);
                  
                  const profit = current - invested;
                  
                  return (
                    <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary">
                            Current Value
                          </Typography>
                          <Typography variant="h6">${current.toFixed(2)}</Typography>
                          {holdings.length > 0 && (
                            <Typography variant="caption" color="text.secondary">
                              From {holdings.length} holding{holdings.length !== 1 ? 's' : ''}
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary">
                            Invested
                          </Typography>
                          <Typography variant="h6">${invested.toFixed(2)}</Typography>
                          {holdings.length > 0 && (
                            <Typography variant="caption" color="text.secondary">
                              Avg buy price × quantity
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2" color="text.secondary">
                            Profit/Loss
                          </Typography>
                          <Typography variant="h6" color={profit >= 0 ? "success.main" : "error.main"}>
                            {profit >= 0 ? "+" : ""}${profit.toFixed(2)}
                          </Typography>
                          {profit !== 0 && invested > 0 && (
                            <Typography variant="caption" color={profit >= 0 ? "success.main" : "error.main"}>
                              {((profit / invested) * 100).toFixed(2)}% return
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                    </Grid>
                  );
                })()}

                {activeTab === 1 && (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Symbol</TableCell>
                          <TableCell>Name</TableCell>
                          <TableCell align="right">Qty</TableCell>
                          <TableCell align="right">Avg Buy</TableCell>
                          <TableCell align="right">Current Price</TableCell>
                          <TableCell align="right">Current Value</TableCell>
                          <TableCell align="right">Change%</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {holdings.map((holding, index) => (
                          <TableRow key={holding.id || holding.assetSymbol || holding.assetId || `holding-${index}`}>
                            <TableCell>{holding.assetSymbol || holding.symbol || "—"}</TableCell>
                            <TableCell>{holding.assetName || holding.name || "—"}</TableCell>
                            <TableCell align="right">{holding.quantity || holding.qty || 0}</TableCell>
                            <TableCell align="right">${Number(holding.averagePrice || holding.avgBuyPrice || holding.avgBuy || holding.avgPrice || 0).toFixed(2)}</TableCell>
                            <TableCell align="right">${Number(holding.currentPrice || holding.price || 0).toFixed(2)}</TableCell>
                            <TableCell align="right">${Number(holding.currentValue || holding.value || 0).toFixed(2)}</TableCell>
                            <TableCell align="right" sx={{ color: (holding.changePercentage || holding.changePercent || 0) >= 0 ? "success.main" : "error.main" }}>
                              {((holding.changePercentage || holding.changePercent || 0) >= 0 ? "+" : "")}{(holding.changePercentage || holding.changePercent || 0).toFixed(2)}%
                            </TableCell>
                          </TableRow>
                        ))}
                        {!holdings.length && (
                          <TableRow>
                            <TableCell colSpan={7} align="center">
                              <Typography variant="body2" color="text.secondary">
                                No holdings available for this portfolio.
                              </Typography>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}

                {activeTab === 2 && (() => {
                  // Filter transactions to only show those for assets in this portfolio
                  // Get list of asset symbols from holdings
                  const portfolioAssetSymbols = new Set();
                  holdings.forEach((h) => {
                    const symbol = (h.assetSymbol || h.symbol || "").toUpperCase();
                    if (symbol) portfolioAssetSymbols.add(symbol);
                  });
                  
                  // If no holdings, show all transactions (might be empty portfolio)
                  // Otherwise, filter by asset symbols
                  const filteredTransactions = portfolioAssetSymbols.size > 0
                    ? transactions.filter((txn) => {
                        const txnSymbol = (txn.assetSymbol || txn.symbol || "").toUpperCase();
                        return txnSymbol && portfolioAssetSymbols.has(txnSymbol);
                      })
                    : transactions;
                  
                  return (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Type</TableCell>
                            <TableCell>Asset</TableCell>
                            <TableCell align="right">Qty</TableCell>
                            <TableCell align="right">Price</TableCell>
                            <TableCell align="right">Total</TableCell>
                            <TableCell align="right">Fees</TableCell>
                            <TableCell>Date</TableCell>
                            <TableCell>Remarks</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredTransactions.map((txn, index) => (
                            <TableRow key={txn.id || txn.transactionId || `txn-${index}`}>
                              <TableCell>
                                <Chip 
                                  label={txn.type || txn.transactionType || "—"} 
                                  color={txn.type === "BUY" || txn.transactionType === "BUY" ? "primary" : "secondary"} 
                                  size="small" 
                                />
                              </TableCell>
                              <TableCell>
                                <Stack spacing={0.3}>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {txn.assetSymbol || txn.symbol || "—"}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {txn.assetName || txn.name || "—"}
                                  </Typography>
                                </Stack>
                              </TableCell>
                              <TableCell align="right">{txn.quantity || txn.qty || 0}</TableCell>
                              <TableCell align="right">${Number(txn.pricePerUnit || txn.price || txn.unitPrice || 0).toFixed(2)}</TableCell>
                              <TableCell align="right">${Number(txn.totalValue || txn.total || txn.amount || 0).toFixed(2)}</TableCell>
                              <TableCell align="right">${Number(txn.fees || txn.fee || 0).toFixed(2)}</TableCell>
                              <TableCell>{formatDateTime(txn.date || txn.executedAt || txn.createdAt || txn.transactionDate)}</TableCell>
                              <TableCell>{txn.remarks || txn.notes || txn.description || "—"}</TableCell>
                            </TableRow>
                          ))}
                          {!filteredTransactions.length && (
                            <TableRow>
                              <TableCell colSpan={8} align="center">
                                <Typography variant="body2" color="text.secondary">
                                  {holdings.length > 0 
                                    ? "No transactions found for assets in this portfolio."
                                    : "No transactions recorded for this portfolio."}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  );
                })()}
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={closeDialog}>Close</Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </AdminLayout>
  );
};

export default AdminPortfolios;

