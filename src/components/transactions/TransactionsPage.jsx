// src/pages/TransactionsPage.js
import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Chip,
  Card,
  CardContent,
  Autocomplete,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import {
  transactionsAPI,
  portfolioAPI,
  holdingsAPI,
  assetPriceAPI,
} from "../../services/api";
import Layout from "../layout/Layout";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

/**
 * TransactionsPage
 * -------------------------------------------------------------
 * - Shows transaction summary cards & table
 * - Maps each transaction to its Portfolio (Name + ID shown as 2 columns)
 * - When adding a transaction, attaches selectedPortfolioId
 * - Back-fills portfolioId for existing transactions by mapping asset symbols
 * - Tight, flush-fit layout (no left/right whitespace gaps)
 * -------------------------------------------------------------
 */

const TransactionsPage = () => {
  const { user, loading: authLoading } = useAuth();

  // Data sets
  const [transactions, setTransactions] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [portfoliosWithHoldings, setPortfoliosWithHoldings] = useState([]);
  const [portfolioHoldings, setPortfolioHoldings] = useState([]);
  const [summary, setSummary] = useState(null);

  // UI state
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchingPrice, setFetchingPrice] = useState(false);

  // Filters/form state
  const [selectedPortfolioId, setSelectedPortfolioId] = useState("");
  const [form, setForm] = useState({
    assetSymbol: "",
    assetName: "",
    assetType: "STOCK",
    transactionType: "BUY",
    quantity: "",
    pricePerUnit: "",
    fees: "",
    remarks: "",
  });

  // Feedback state
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Symbol → portfolioId mapping cache
  const [symbolToPortfolioMap, setSymbolToPortfolioMap] = useState({});

  // ---------- Helpers ----------

  /** Format date in en-IN DD/MM/YY, HH:mm */
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "-";
    }
  };

  /** Given a portfolio id, return its user-friendly name */
  const getPortfolioNameById = (pid) => {
    if (!pid) return "Unknown Portfolio";
    const pf = portfoliosWithHoldings.find((p) => p.id === pid);
    return pf?.portfolioName || "Unknown Portfolio";
  };

  /** Build symbol → portfolioId map from portfoliosWithHoldings */
  const buildSymbolMap = (pfList) => {
    const map = {};
    (pfList || []).forEach((p) => {
      (p.holdings || []).forEach((h) => {
        const sym = String(h.assetSymbol || "").toUpperCase();
        if (sym) map[sym] = p.id;
      });
    });
    return map;
  };

  // ---------- Initial Load ----------

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [pfData, txData, summaryData] = await Promise.all([
          portfolioAPI.getUserPortfolios().catch(() => []),
          transactionsAPI.getUserTransactions().catch(() => []),
          transactionsAPI.getTransactionSummary().catch(() => ({
            totalTransactions: 0,
            buyTransactions: 0,
            sellTransactions: 0,
            totalBuyValue: 0,
            totalSellValue: 0,
          })),
        ]);

        // Load holdings for each portfolio (needed for symbol→portfolio mapping)
        const pfWithHoldings = await Promise.all(
          (pfData || []).map(async (p) => {
            const holdings = await holdingsAPI
              .getHoldingsByPortfolio(p.id)
              .catch(() => []);
            return { ...p, holdings: Array.isArray(holdings) ? holdings : [] };
          })
        );

        const map = buildSymbolMap(pfWithHoldings);

        // Back-fill portfolioId in old transactions if missing
        const txMapped = (Array.isArray(txData) ? txData : []).map((tx) => {
          if (!tx.portfolioId) {
            const sym = String(tx.assetSymbol || "").toUpperCase();
            if (sym && map[sym]) {
              return { ...tx, portfolioId: map[sym] };
            }
          }
          return tx;
        });

        setPortfolios(Array.isArray(pfData) ? pfData : []);
        setPortfoliosWithHoldings(pfWithHoldings);
        setSymbolToPortfolioMap(map);
        setTransactions(txMapped);
        setSummary(summaryData);

        if (!pfData || pfData.length === 0) {
          setError("⚠️ No portfolios found. Create a portfolio first from the Dashboard.");
        }
      } catch (err) {
        console.error("❌ Error fetching data:", err);
        setError("❌ Failed to load data: " + (err.response?.data?.message || err.message));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ---------- Portfolio Select (Dialog) ----------

  const handlePortfolioChange = async (portfolioId) => {
    setSelectedPortfolioId(portfolioId);

    if (portfolioId) {
      try {
        const holdings = await holdingsAPI.getHoldingsByPortfolio(portfolioId);
        setPortfolioHoldings(Array.isArray(holdings) ? holdings : []);
      } catch (err) {
        console.error("❌ Error fetching holdings:", err);
        setPortfolioHoldings([]);
      }
    } else {
      setPortfolioHoldings([]);
    }
  };

  // ---------- Autocomplete Asset Select ----------

  const handleAssetSelect = async (event, value) => {
    if (!value) return;

    setForm((prev) => ({
      ...prev,
      assetSymbol: value.assetSymbol,
      assetName: value.assetName,
      assetType: value.assetType || "STOCK",
      pricePerUnit: value.currentPrice || "",
    }));

    if (value.assetSymbol) {
      setFetchingPrice(true);
      try {
        const priceData = await assetPriceAPI.getCurrentPrice(value.assetSymbol);
        if (priceData && priceData.currentPrice) {
          setForm((prev) => ({
            ...prev,
            pricePerUnit: priceData.currentPrice.toString(),
          }));
        }
      } catch (error) {
        console.error("⚠️ Could not fetch latest price:", error);
      } finally {
        setFetchingPrice(false);
      }
    }
  };

  // ---------- Form handlers ----------

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!selectedPortfolioId) {
      setError("❌ Please select a portfolio");
      return;
    }
    if (!form.assetSymbol || !form.quantity || !form.pricePerUnit) {
      setError("❌ Please fill in all required fields (Symbol, Quantity, Price)");
      return;
    }
    if (Number(form.quantity) <= 0) {
      setError("❌ Quantity must be greater than 0");
      return;
    }
    if (Number(form.pricePerUnit) <= 0) {
      setError("❌ Price per unit must be greater than 0");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const transactionDTO = {
        assetSymbol: form.assetSymbol.toUpperCase().trim(),
        assetName: form.assetName || form.assetSymbol.toUpperCase().trim(),
        assetType: form.assetType,
        transactionType: form.transactionType,
        quantity: Number(form.quantity),
        pricePerUnit: Number(form.pricePerUnit),
        fees: form.fees ? Number(form.fees) : 0,
        remarks: form.remarks || "",
        portfolioId: selectedPortfolioId, // ✅ attach portfolio id
      };

      await transactionsAPI.addTransaction(selectedPortfolioId, transactionDTO);

      setSuccess("✅ Transaction added successfully! Holdings updated automatically.");
      setOpen(false);

      // Reset
      setForm({
        assetSymbol: "",
        assetName: "",
        assetType: "STOCK",
        transactionType: "BUY",
        quantity: "",
        pricePerUnit: "",
        fees: "",
        remarks: "",
      });
      setSelectedPortfolioId("");
      setPortfolioHoldings([]);

      // Refresh
      const [txData, summaryData] = await Promise.all([
        transactionsAPI.getUserTransactions().catch(() => []),
        transactionsAPI.getTransactionSummary().catch(() => ({
          totalTransactions: 0,
          buyTransactions: 0,
          sellTransactions: 0,
          totalBuyValue: 0,
          totalSellValue: 0,
        })),
      ]);

      // Map with portfolio id (for any APIs that still omit it)
      const remapped = (txData || []).map((tx) => {
        if (!tx.portfolioId) {
          const sym = String(tx.assetSymbol || "").toUpperCase();
          return { ...tx, portfolioId: symbolToPortfolioMap[sym] || selectedPortfolioId };
        }
        return tx;
      });

      setTransactions(remapped);
      setSummary(summaryData);

      setTimeout(() => setSuccess(""), 5000);
    } catch (err) {
      console.error("❌ Transaction add failed:", err);
      let errorMessage = "Failed to add transaction. ";

      if (err.response?.status === 400) {
        errorMessage += err.response?.data?.message || "Invalid transaction data.";
      } else if (err.response?.status === 401) {
        errorMessage += "Unauthorized. Please login again.";
      } else if (err.response?.status === 404) {
        errorMessage += "Portfolio not found.";
      } else {
        errorMessage += err.response?.data?.message || err.message || "Unknown error.";
      }

      setError("❌ " + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // ---------- Role Redirect ----------

  if (!authLoading && user?.role === "ADMIN") {
    return <Navigate to="/admin/transactions" replace />;
  }

  // ---------- Render ----------

  return (
    <Layout>
      {/* disableGutters removes left/right padding, maxWidth=false spans full width */}
      <Container maxWidth={false} disableGutters sx={{ mt: 1, mb: 3 }}>
        {/* Header Row */}
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h4" fontWeight="600">
            Transactions
          </Typography>
          <Button
            variant="contained"
            color="success"
            startIcon={<AddIcon />}
            onClick={() => setOpen(true)}
            disabled={portfolios.length === 0 || loading}
          >
            Add Transaction
          </Button>
        </Box>

        {/* Info Hint */}
        <Box sx={{ px: { xs: 2, md: 3 }, mb: 2 }}>
          <Alert severity="info">
            💡 When you select an existing holding, the latest price will be auto-fetched from Twelve Data API.
          </Alert>
        </Box>

        {/* Errors / Success */}
        <Box sx={{ px: { xs: 2, md: 3 } }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
              {success}
            </Alert>
          )}
        </Box>

        {/* Summary Cards */}
        {summary && (
          <Grid
            container
            spacing={2}
            sx={{ px: { xs: 2, md: 3 }, mb: 2 }}
            alignItems="stretch"
          >
            <Grid item xs={12} md={4}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Transactions
                  </Typography>
                  <Typography variant="h4" fontWeight="700">
                    {summary.totalTransactions || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1}>
                    <TrendingUpIcon color="success" />
                    <Typography variant="body2" color="text.secondary">
                      Total Buy Value
                    </Typography>
                  </Box>
                  <Typography variant="h4" color="success.main" fontWeight="700">
                    ${(summary.totalBuyValue || 0).toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {summary.buyTransactions || 0} transactions
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1}>
                    <TrendingDownIcon color="error" />
                    <Typography variant="body2" color="text.secondary">
                      Total Sell Value
                    </Typography>
                  </Box>
                  <Typography variant="h4" color="error.main" fontWeight="700">
                    ${(summary.totalSellValue || 0).toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {summary.sellTransactions || 0} transactions
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* Transactions Table */}
        <Box sx={{ px: { xs: 2, md: 3 } }}>
          {loading ? (
            <Box display="flex" justifyContent="center" mt={5}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
              <Table size="small">
                <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>Portfolio Name</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Portfolio ID</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Asset Symbol</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Asset Name</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Type</TableCell>
                    <TableCell align="center" sx={{ fontWeight: "bold" }}>
                      Transaction
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      Quantity
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      Price/Unit
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      Total Value
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      Fees
                    </TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Remarks</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No transactions found.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((tx, i) => {
                      const totalValue =
                        (tx.quantity || 0) * (tx.pricePerUnit || 0);
                      return (
                        <TableRow key={tx.id || i}>
                          <TableCell>{getPortfolioNameById(tx.portfolioId)}</TableCell>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {tx.portfolioId || "—"}
                          </TableCell>
                          <TableCell>
                            <Chip label={tx.assetSymbol} size="small" color="primary" />
                          </TableCell>
                          <TableCell>{tx.assetName || "-"}</TableCell>
                          <TableCell>
                            <Chip
                              label={tx.assetType || "STOCK"}
                              size="small"
                              color={
                                tx.assetType === "STOCK"
                                  ? "info"
                                  : tx.assetType === "CRYPTO"
                                  ? "warning"
                                  : "success"
                              }
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={tx.transactionType}
                              size="small"
                              color={tx.transactionType === "BUY" ? "success" : "error"}
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 500 }}>
                            {tx.quantity}
                          </TableCell>
                          <TableCell align="right">
                            ${(tx.pricePerUnit || 0).toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600 }}>
                            ${(tx.totalValue || totalValue).toFixed(2)}
                          </TableCell>
                          <TableCell align="right">
                            ${(tx.fees || 0).toFixed(2)}
                          </TableCell>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {formatDate(tx.transactionDate)}
                          </TableCell>
                          <TableCell>{tx.remarks || "-"}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {/* Add Transaction Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle fontWeight="600">Add New Transaction</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              {/* Portfolio Select */}
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  label="Select Portfolio *"
                  fullWidth
                  value={selectedPortfolioId}
                  onChange={(e) => handlePortfolioChange(e.target.value)}
                  required
                >
                  {portfolios.length === 0 ? (
                    <MenuItem disabled>No portfolios found</MenuItem>
                  ) : (
                    portfolios.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.portfolioName} (#{p.id.slice(0, 8)}…)
                      </MenuItem>
                    ))
                  )}
                </TextField>
              </Grid>

              {/* Transaction Type */}
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  label="Transaction Type *"
                  name="transactionType"
                  fullWidth
                  value={form.transactionType}
                  onChange={handleChange}
                  required
                >
                  <MenuItem value="BUY">BUY</MenuItem>
                  <MenuItem value="SELL">SELL</MenuItem>
                </TextField>
              </Grid>

              {/* Asset Symbol - Autocomplete with existing holdings */}
              <Grid item xs={12} md={6}>
                <Autocomplete
                  options={portfolioHoldings}
                  getOptionLabel={(option) =>
                    `${option.assetSymbol} - ${option.assetName}`
                  }
                  onChange={handleAssetSelect}
                  freeSolo
                  disabled={fetchingPrice}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={fetchingPrice ? "Fetching price..." : "Asset Symbol *"}
                      placeholder="Type or select from existing"
                      value={form.assetSymbol}
                      onChange={(e) =>
                        setForm({ ...form, assetSymbol: e.target.value })
                      }
                      required
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {fetchingPrice && <CircularProgress size={20} />}
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />
                {portfolioHoldings.length > 0 && (
                  <Typography variant="caption" color="text.secondary">
                    💡 Select from {portfolioHoldings.length} existing holdings or type new
                    (price auto-fetches)
                  </Typography>
                )}
              </Grid>

              {/* Asset Name */}
              <Grid item xs={12} md={6}>
                <TextField
                  label="Asset Name"
                  name="assetName"
                  fullWidth
                  value={form.assetName}
                  onChange={handleChange}
                  placeholder="e.g., Apple Inc."
                />
              </Grid>

              {/* Asset Type */}
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  label="Asset Type"
                  name="assetType"
                  fullWidth
                  value={form.assetType}
                  onChange={handleChange}
                >
                  <MenuItem value="STOCK">Stock</MenuItem>
                  <MenuItem value="CRYPTO">Crypto</MenuItem>
                  <MenuItem value="MUTUAL_FUND">Mutual Fund</MenuItem>
                </TextField>
              </Grid>

              {/* Quantity */}
              <Grid item xs={12} md={6}>
                <TextField
                  label="Quantity *"
                  name="quantity"
                  type="number"
                  fullWidth
                  value={form.quantity}
                  onChange={handleChange}
                  inputProps={{ min: "0", step: "1" }}
                  required
                />
              </Grid>

              {/* Price Per Unit */}
              <Grid item xs={12} md={6}>
                <TextField
                  label="Price Per Unit * (Auto-fetched)"
                  name="pricePerUnit"
                  type="number"
                  fullWidth
                  value={form.pricePerUnit}
                  onChange={handleChange}
                  inputProps={{ min: "0", step: "0.01" }}
                  required
                  helperText={fetchingPrice ? "Fetching latest price..." : ""}
                />
              </Grid>

              {/* Fees */}
              <Grid item xs={12} md={6}>
                <TextField
                  label="Fees (Optional)"
                  name="fees"
                  type="number"
                  fullWidth
                  value={form.fees}
                  onChange={handleChange}
                  inputProps={{ min: "0", step: "0.01" }}
                />
              </Grid>

              {/* Remarks */}
              <Grid item xs={12}>
                <TextField
                  label="Remarks (Optional)"
                  name="remarks"
                  fullWidth
                  multiline
                  rows={2}
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder="Add any notes about this transaction..."
                />
              </Grid>

              {/* Total Value Preview */}
              {form.quantity && form.pricePerUnit && (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ py: 1 }}>
                    <Typography variant="body2">
                      <strong>Total Value:</strong> $
                      {(Number(form.quantity) * Number(form.pricePerUnit)).toFixed(2)}
                      {form.fees && <> + ${Number(form.fees).toFixed(2)} fees</>}
                    </Typography>
                  </Alert>
                </Grid>
              )}
            </Grid>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={
                loading ||
                fetchingPrice ||
                !selectedPortfolioId ||
                !form.assetSymbol ||
                !form.quantity ||
                !form.pricePerUnit
              }
            >
              {loading ? "Adding..." : "Add Transaction"}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
};

export default TransactionsPage;
