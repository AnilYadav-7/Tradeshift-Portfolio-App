import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  InputAdornment,
  MenuItem,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Search as SearchIcon, Email as EmailIcon } from "@mui/icons-material";
import { adminTransactionAPI } from "../../services/api";
import AdminLayout from "../layout/AdminLayout";

const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "—");

const AdminTransactions = () => {
  const [filters, setFilters] = useState({
    search: "",
    userEmail: "",
    type: "",
    startDate: "",
    endDate: "",
  });

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [error, setError] = useState("");

  const loadTransactions = async () => {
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
      
      if (filters.type) params.type = filters.type;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      
      const response = await adminTransactionAPI.list(params);
      
      // Ensure all transaction data has user and portfolio information
      if (response?.content) {
        // First, fetch all portfolios to create an ID-to-name mapping
        let portfoliosMap = new Map();
        try {
          const { adminPortfolioAPI } = await import("../../services/api");
          const portfoliosResponse = await adminPortfolioAPI.list({ page: 0, size: 100 }).catch(() => ({ content: [] }));
          if (portfoliosResponse?.content) {
            portfoliosResponse.content.forEach((portfolio) => {
              if (portfolio.id) {
                portfoliosMap.set(portfolio.id, {
                  id: portfolio.id,
                  name: portfolio.portfolioName || portfolio.name,
                });
              }
            });
            console.log(`✅ Loaded ${portfoliosMap.size} portfolios for transaction matching`);
          }
        } catch (err) {
          console.warn("⚠️ Could not load portfolios list for transaction matching", err);
        }
        
        // Fetch all users to create an email-to-name mapping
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
            console.log(`✅ Loaded ${usersMap.size} users for transaction matching`);
          }
        } catch (err) {
          console.warn("⚠️ Could not load users list for transaction matching", err);
        }
        
        // Fetch missing portfolio and user details
        const transactionsWithDetails = await Promise.all(
          response.content.map(async (txn) => {
            // Get user info with fallbacks - check all possible fields
            let userName = txn.userName || 
              txn.ownerName || 
              txn.user?.fullName || 
              txn.user?.name || 
              txn.userFullName ||
              txn.createdBy?.fullName ||
              txn.createdBy?.name ||
              null;
            
            let userEmail = txn.userEmail || 
              txn.user?.email || 
              txn.ownerEmail ||
              txn.createdBy?.email ||
              null;
            
            // Clean email
            if (userEmail) {
              userEmail = String(userEmail).trim().toLowerCase();
              if (userEmail === "" || userEmail === "null" || userEmail === "undefined") {
                userEmail = null;
              }
            }
            
            // Get portfolio info with fallbacks - check all possible fields
            let portfolioId = txn.portfolioId || 
              txn.portfolio?.id || 
              txn.portfolioId || 
              txn.portfolio?.portfolioId ||
              txn.portfolioId ||
              null;
            
            // Convert to string and clean
            if (portfolioId) {
              portfolioId = String(portfolioId).trim();
              if (portfolioId === "" || portfolioId === "null" || portfolioId === "undefined") {
                portfolioId = null;
              }
            }
            
            let portfolioName = txn.portfolioName || 
              txn.portfolio?.name || 
              txn.portfolio?.portfolioName || 
              null;
            
            // If we have portfolioId but no name, try to match from portfolios map
            if (portfolioId && !portfolioName && portfolioId !== "—" && portfoliosMap.size > 0) {
              const portfolioInfo = portfoliosMap.get(portfolioId);
              if (portfolioInfo) {
                portfolioName = portfolioInfo.name;
                console.log(`✅ Matched portfolio by ID for transaction ${txn.id}:`, { portfolioName, portfolioId });
              }
            }
            
            // If portfolio name is still missing but we have portfolioId, try to fetch it
            if (portfolioId && !portfolioName && portfolioId !== "—") {
              try {
                const { adminPortfolioAPI } = await import("../../services/api");
                const portfolioData = await adminPortfolioAPI.getById(portfolioId).catch(() => null);
                if (portfolioData) {
                  portfolioName = portfolioData.portfolioName || portfolioData.name || portfolioName;
                  // Also get owner info if missing
                  if (!userName || !userEmail) {
                    userName = userName || portfolioData.ownerName || portfolioData.userFullName || portfolioData.user?.fullName || userName;
                    userEmail = userEmail || portfolioData.ownerEmail || portfolioData.userEmail || portfolioData.user?.email || userEmail;
                  }
                  console.log(`✅ Fetched portfolio data for transaction ${txn.id}:`, { portfolioName, portfolioId });
                }
              } catch (err) {
                console.warn(`⚠️ Could not fetch portfolio ${portfolioId} for transaction ${txn.id}`, err);
              }
            }
            
            // If we have email but no name, try to match from users list
            if (userEmail && !userName && usersMap.size > 0) {
              const userInfo = usersMap.get(userEmail);
              if (userInfo && userInfo.fullName) {
                userName = userInfo.fullName;
                console.log(`✅ Matched user by email for transaction ${txn.id}:`, { userName, userEmail });
               }
            }
            
            // If user info is still missing, try to fetch from user API
            if (!userName || !userEmail) {
              const userId = txn.userId || txn.ownerId || txn.user?.id || txn.owner?.id;
              // Validate userId is a number, not an email
              if (userId && !isNaN(Number(userId)) && !String(userId).includes("@")) {
                try {
                  const { adminUserAPI } = await import("../../services/api");
                  const userData = await adminUserAPI.getById(String(userId).trim()).catch(() => null);
                  if (userData) {
                    userName = userName || userData.fullName || userData.name || userName;
                    userEmail = userEmail || userData.email || userEmail;
                  }
                } catch (err) {
                  // Silently fail - we already tried email matching
                  console.warn(`⚠️ Could not fetch user ${userId} for transaction ${txn.id}`);
                }
              }
            }
            
            const normalizedTxn = {
              ...txn,
              userName: userName || "—",
              userEmail: userEmail || "—",
              portfolioId: portfolioId || "—",
              portfolioName: portfolioName || "—",
              assetSymbol: txn.assetSymbol || txn.symbol || "—",
              assetName: txn.assetName || txn.asset?.name || txn.name || "—",
            };
            
            return normalizedTxn;
          })
        );
        
        response.content = transactionsWithDetails;
        console.log(`✅ [Admin Transactions] Processed ${transactionsWithDetails.length} transactions with details`);
      }
      
      setData(response);
    } catch (err) {
      console.error("Failed to fetch admin transactions", err);
      let errorMsg = err.response?.data?.message || err.message || "Failed to load transactions. Please check your connection.";
      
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
    loadTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size]);

  // Reload when filters change (but not on initial mount)
  useEffect(() => {
    if (page === 1) {
      const timer = setTimeout(() => {
        if (filters.search || filters.userEmail || filters.type || filters.startDate || filters.endDate) {
          loadTransactions();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search, filters.userEmail, filters.type, filters.startDate, filters.endDate]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    setPage(1);
    setError("");
    loadTransactions();
  };

  const handleReset = () => {
    setFilters({ search: "", userEmail: "", type: "", startDate: "", endDate: "" });
    setPage(1);
    setSize(10);
    setTimeout(() => loadTransactions(), 100);
  };

  return (
    <AdminLayout>
      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ py: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="flex-end" flexWrap="wrap">
              <TextField
                label="Search"
                placeholder="ID, asset, user, or portfolio"
                value={filters.search}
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
                value={filters.userEmail}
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
                select
                label="Type"
                value={filters.type}
                onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value }))}
                size="small"
                sx={{ minWidth: 120 }}
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="BUY">Buy</MenuItem>
                <MenuItem value="SELL">Sell</MenuItem>
              </TextField>
              <TextField
                type="date"
                label="Start Date"
                InputLabelProps={{ shrink: true }}
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                size="small"
                sx={{ minWidth: 150 }}
              />
              <TextField
                type="date"
                label="End Date"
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
              Showing {data.content?.length || 0} of {data.totalElements || 0} transactions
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
                      <TableCell>Type</TableCell>
                      <TableCell>Asset</TableCell>
                      <TableCell align="right">Quantity</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Total</TableCell>
                      <TableCell align="right">Fees</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Remarks</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data.content || []).map((txn) => {
                      const assetSymbol = txn.assetSymbol || "—";
                      const assetName = txn.assetName || "—";
                      
                      // Format date with fallbacks
                      const txnDate = formatDateTime(
                        txn.date || 
                        txn.executedAt || 
                        txn.createdAt || 
                        txn.transactionDate
                      );
                      
                      return (
                        <TableRow key={txn.id} hover>
                          <TableCell>#{txn.id}</TableCell>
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
                                {assetSymbol}
                              </Typography>
                              {assetName && assetName !== "—" && (
                                <Typography variant="caption" color="text.secondary">
                                  {assetName}
                                </Typography>
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell align="right">{txn.quantity || txn.qty || 0}</TableCell>
                          <TableCell align="right">${Number(txn.pricePerUnit || txn.price || txn.unitPrice || 0).toFixed(2)}</TableCell>
                          <TableCell align="right">${Number(txn.totalValue || txn.total || txn.amount || 0).toFixed(2)}</TableCell>
                          <TableCell align="right">${Number(txn.fees || txn.fee || 0).toFixed(2)}</TableCell>
                          <TableCell>{txnDate}</TableCell>
                          <TableCell>{txn.remarks || txn.notes || txn.description || "—"}</TableCell>
                        </TableRow>
                      );
                    })}

                    {!data.content?.length && (
                      <TableRow>
                        <TableCell colSpan={9} align="center">
                          <Typography variant="body2" color="text.secondary">
                            No transactions match your filters.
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
      </Stack>
    </AdminLayout>
  );
};

export default AdminTransactions;

