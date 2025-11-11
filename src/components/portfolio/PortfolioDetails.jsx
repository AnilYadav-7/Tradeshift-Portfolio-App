// src/pages/PortfolioDetails.jsx
import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  DialogContentText,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  MenuItem,
  Grid,
  Chip,
  IconButton,
  Tooltip,
  Alert,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import { holdingsAPI, portfolioAPI, assetPriceAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../layout/Layout";

const PortfolioDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [portfolio, setPortfolio] = useState(null);

  // master list from backend
  const [holdings, setHoldings] = useState([]);
  // filtered view for UI
  const [filteredHoldings, setFilteredHoldings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshingPrices, setRefreshingPrices] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [deleteSymbol, setDeleteSymbol] = useState("");
  const [selectedHolding, setSelectedHolding] = useState(null);

  // new holding form
  const [newHolding, setNewHolding] = useState({
    assetName: "",
    assetSymbol: "",
    assetType: "STOCK",
    quantity: "",
    avgBuyPrice: "",
  });

  // filters
  const [searchQuery, setSearchQuery] = useState("");
  const [profitStatus, setProfitStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // ---------------- helpers ----------------
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-IN", {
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

  // Apply UI filters locally (always safe & instant)
  const applyLocalFilters = (source) => {
    let filtered = Array.isArray(source) ? [...source] : [];

    // text search name/symbol (case-insensitive)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      filtered = filtered.filter(
        (h) =>
          (h.assetName || "").toLowerCase().includes(q) ||
          (h.assetSymbol || "").toLowerCase().includes(q)
      );
    }

    // profit/loss
    if (profitStatus === "profit") {
      filtered = filtered.filter((h) => Number(h.profitLoss || 0) > 0);
    } else if (profitStatus === "loss") {
      filtered = filtered.filter((h) => Number(h.profitLoss || 0) < 0);
    }

    // date range on createdAt
    if (startDate) {
      const start = new Date(startDate);
      filtered = filtered.filter((h) => new Date(h.createdAt) >= start);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // include end of day
      filtered = filtered.filter((h) => new Date(h.createdAt) <= end);
    }

    setFilteredHoldings(filtered);
  };

  // ---------------- data load ----------------
  const fetchPortfolioData = async () => {
    try {
      const portfolioRes = await portfolioAPI.getPortfolioById(id);
      const holdingsRes = await holdingsAPI.getHoldingsByPortfolio(id);
      const list = Array.isArray(holdingsRes) ? holdingsRes : [];
      setPortfolio(portfolioRes);
      setHoldings(list);
      setFilteredHoldings(list); // default = full list
      setError("");
    } catch (err) {
      console.error("Error fetching portfolio details:", err);
      setError("Failed to load portfolio data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolioData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // whenever master list changes, re-apply current UI filters
  useEffect(() => {
    applyLocalFilters(holdings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdings]);

  // ---------------- actions ----------------
  const handleRefreshPrices = async () => {
    setRefreshingPrices(true);
    setMessage("");
    setError("");
    try {
      await assetPriceAPI.refreshPortfolioPrices(id);
      await fetchPortfolioData();
      // re-apply current filters on latest data
      applyLocalFilters(holdings);
      setMessage("✅ Prices refreshed successfully!");
      setTimeout(() => setMessage(""), 4000);
    } catch (err) {
      console.error("Error refreshing prices:", err);
      setError("❌ Failed to refresh prices.");
    } finally {
      setRefreshingPrices(false);
    }
  };

  // ADD
  const handleAddHolding = async () => {
    try {
      await holdingsAPI.addHolding(id, {
        assetName: newHolding.assetName,
        assetSymbol: newHolding.assetSymbol,
        assetType: newHolding.assetType,
        quantity: Number(newHolding.quantity),
        avgBuyPrice: Number(newHolding.avgBuyPrice),
      });
      setAddOpen(false);
      setNewHolding({
        assetName: "",
        assetSymbol: "",
        assetType: "STOCK",
        quantity: "",
        avgBuyPrice: "",
      });
      await fetchPortfolioData();
      applyLocalFilters(holdings);
      setMessage("✅ Holding added successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error adding holding:", err);
      setError("Failed to add holding");
    }
  };

  // EDIT
  const handleEditClick = (holding) => {
    setSelectedHolding({ ...holding, originalSymbol: holding.assetSymbol });
    setEditOpen(true);
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setSelectedHolding((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateHolding = async () => {
    try {
      const updatedHolding = {
        ...selectedHolding,
        quantity: Number(selectedHolding.quantity),
        avgBuyPrice: Number(selectedHolding.avgBuyPrice),
        investedValue:
          Number(selectedHolding.quantity || 0) *
          Number(selectedHolding.avgBuyPrice || 0),
        updatedAt: new Date().toISOString(), // ✅ ensure updated date saved
      };

      await holdingsAPI.updateHolding(
        id,
        selectedHolding.originalSymbol,
        updatedHolding
      );

      setEditOpen(false);
      setSelectedHolding(null);
      await fetchPortfolioData();
      applyLocalFilters(holdings);
      setMessage("✅ Holding updated successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error updating holding:", err);
      setError("Failed to update holding");
    }
  };

  // DELETE
  const handleDeleteHolding = (symbol) => {
    setDeleteSymbol(symbol);
    setConfirmDelete(true);
  };

  const confirmDeleteHolding = async () => {
    try {
      await holdingsAPI.removeHolding(id, deleteSymbol);
      setConfirmDelete(false);
      setDeleteSymbol("");
      await fetchPortfolioData();
      applyLocalFilters(holdings);
      setMessage("✅ Holding deleted successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error deleting holding:", err);
      setError("Failed to delete holding");
    }
  };

  // SEARCH (Server-first, fallback to local)
  const handleSearch = async () => {
    setError("");
    // 1) Try server search first
    try {
      const params = {
        searchQuery: searchQuery || undefined,
        profitStatus: profitStatus || undefined, // "profit" | "loss" | ""
        startDate: startDate ? new Date(startDate).toISOString() : undefined,
        endDate: endDate ? new Date(endDate).toISOString() : undefined,
      };

      const res = await holdingsAPI.searchHoldings(id, params);

      // if backend returns a valid non-empty array, use it
      if (Array.isArray(res) && res.length > 0) {
        setHoldings(res);          // update master list
        setFilteredHoldings(res);  // UI reflects server result
        return;
      }

      // server returned empty or invalid → fallback
      setError("No server results — showing locally filtered results.");
      applyLocalFilters(holdings);
      setTimeout(() => setError(""), 2500);
    } catch (err) {
      console.error("Search API failed, fallback to local:", err);
      setError("Search API failed — showing locally filtered results.");
      applyLocalFilters(holdings);
      setTimeout(() => setError(""), 2500);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setProfitStatus("");
    setStartDate("");
    setEndDate("");
    // show all data again (no extra API call needed)
    setFilteredHoldings(holdings);
  };

  // ---------------- guards ----------------
  if (!authLoading && user?.role === "ADMIN") {
    return <Navigate to="/admin/portfolios" replace />;
  }

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" py={5}>
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (!portfolio) {
    return (
      <Layout>
        <Container sx={{ mt: 5 }}>
          <Typography variant="h6" color="error">
            Portfolio not found.
          </Typography>
        </Container>
      </Layout>
    );
  }

  // ---------------- UI ----------------
  return (
    <Layout>
      <Container maxWidth="xl" sx={{ mt: 3, mb: 4 }}>
        {/* Header */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          mb={3}
        >
          <Button
            variant="outlined"
            onClick={() => navigate("/portfolios")}
            sx={{ mb: { xs: 2, sm: 0 } }}
          >
            ← BACK
          </Button>
          <Typography
            variant="h4"
            fontWeight="600"
            color="primary"
            textAlign="center"
            sx={{ flex: 1 }}
          >
            {portfolio.portfolioName?.toUpperCase()}
          </Typography>
          <Box display="flex" gap={2}>
            <Button
              variant="contained"
              color="info"
              startIcon={<RefreshIcon />}
              onClick={handleRefreshPrices}
              disabled={refreshingPrices}
            >
              {refreshingPrices ? "Refreshing..." : "Refresh Prices"}
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={() => setAddOpen(true)}
            >
              + Add Holding
            </Button>
          </Box>
        </Box>

        {/* Alerts */}
        {message && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setMessage("")}
          >
            {message}
          </Alert>
        )}
        {error && (
          <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        {/* Info */}
        <Alert severity="info" sx={{ mb: 2 }}>
          💡 Use Search to try server-side filtering; if unavailable, it will
          automatically show locally filtered results.
        </Alert>

        {/* Portfolio Info */}
        <Card sx={{ mb: 3, boxShadow: 2 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="600">
              {portfolio.portfolioName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {portfolio.description || "Portfolio Description"}
            </Typography>
          </CardContent>
        </Card>

        {/* Search Section */}
        <Card sx={{ p: 2, mb: 3, boxShadow: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Search by Name or Symbol"
                fullWidth
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                label="Start Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                label="End Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                select
                label="Profit Status"
                fullWidth
                value={profitStatus}
                onChange={(e) => setProfitStatus(e.target.value)}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="profit">Profit</MenuItem>
                <MenuItem value="loss">Loss</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={6} sm={2} display="flex" gap={1}>
              <Button variant="contained" color="primary" onClick={handleSearch}>
                SEARCH
              </Button>
              <Button variant="outlined" color="secondary" onClick={clearFilters}>
                CLEAR
              </Button>
            </Grid>
          </Grid>
        </Card>

        {/* Holdings Table */}
        <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
          <Table size="small">
            <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: "bold" }}>Asset Name</TableCell>
                <TableCell sx={{ fontWeight: "bold" }}>Symbol</TableCell>
                <TableCell sx={{ fontWeight: "bold" }}>Type</TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Qty
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Avg Buy
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Invested
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Current Price
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Current Value
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  P/L
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  %
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Created
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Updated
                </TableCell>
                <TableCell align="center" sx={{ fontWeight: "bold" }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredHoldings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={13} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No holdings found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredHoldings.map((h, index) => (
                  <TableRow key={index}>
                    <TableCell>{h.assetName}</TableCell>
                    <TableCell>
                      <Chip label={h.assetSymbol} size="small" color="primary" />
                    </TableCell>
                    <TableCell>{h.assetType}</TableCell>
                    <TableCell align="center">{h.quantity}</TableCell>
                    <TableCell align="center">
                      ${Number(h.avgBuyPrice || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="center">
                      ${Number(h.investedValue || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="center">
                      ${Number(h.currentPrice || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="center">
                      ${Number(h.currentValue || 0).toFixed(2)}
                    </TableCell>
                    <TableCell
                      align="center"
                      sx={{
                        color: Number(h.profitLoss || 0) >= 0 ? "green" : "red",
                        fontWeight: "bold",
                      }}
                    >
                      ${Number(h.profitLoss || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="center">
                      {Number(h.changePercentage || 0).toFixed(2)}%
                    </TableCell>
                    <TableCell align="center">{formatDate(h.createdAt)}</TableCell>
                    <TableCell align="center">{formatDate(h.updatedAt)}</TableCell>

                    <TableCell align="center">
                      <Box display="flex" gap={1} justifyContent="center">
                        <Tooltip title="Edit">
                          <IconButton
                            color="primary"
                            size="small"
                            onClick={() => handleEditClick(h)}
                            sx={{
                              border: "1px solid",
                              borderColor: "primary.main",
                              padding: "4px",
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            color="error"
                            size="small"
                            onClick={() => handleDeleteHolding(h.assetSymbol)}
                            sx={{
                              border: "1px solid",
                              borderColor: "error.main",
                              padding: "4px",
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* ADD Dialog */}
        <Dialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Add New Holding</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Asset Name"
                  name="assetName"
                  fullWidth
                  value={newHolding.assetName}
                  onChange={(e) =>
                    setNewHolding({ ...newHolding, assetName: e.target.value })
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Symbol"
                  name="assetSymbol"
                  fullWidth
                  value={newHolding.assetSymbol}
                  onChange={(e) =>
                    setNewHolding({ ...newHolding, assetSymbol: e.target.value })
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  label="Type"
                  name="assetType"
                  fullWidth
                  value={newHolding.assetType}
                  onChange={(e) =>
                    setNewHolding({ ...newHolding, assetType: e.target.value })
                  }
                >
                  <MenuItem value="STOCK">Stock</MenuItem>
                  <MenuItem value="CRYPTO">Crypto</MenuItem>
                  <MenuItem value="MUTUAL_FUND">Mutual Fund</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField
                  label="Quantity"
                  name="quantity"
                  type="number"
                  fullWidth
                  value={newHolding.quantity}
                  onChange={(e) =>
                    setNewHolding({ ...newHolding, quantity: e.target.value })
                  }
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField
                  label="Avg Buy Price"
                  name="avgBuyPrice"
                  type="number"
                  fullWidth
                  value={newHolding.avgBuyPrice}
                  onChange={(e) =>
                    setNewHolding({ ...newHolding, avgBuyPrice: e.target.value })
                  }
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAddHolding} variant="contained">
              Add
            </Button>
          </DialogActions>
        </Dialog>

        {/* EDIT Dialog */}
        <Dialog
          open={editOpen}
          onClose={() => setEditOpen(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Update Holding</DialogTitle>
          <DialogContent>
            {selectedHolding && (
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Asset Name"
                    name="assetName"
                    fullWidth
                    value={selectedHolding.assetName || ""}
                    onChange={handleFieldChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Symbol"
                    name="assetSymbol"
                    fullWidth
                    value={selectedHolding.assetSymbol || ""}
                    onChange={handleFieldChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Type"
                    name="assetType"
                    fullWidth
                    value={selectedHolding.assetType || "STOCK"}
                    onChange={handleFieldChange}
                  >
                    <MenuItem value="STOCK">Stock</MenuItem>
                    <MenuItem value="CRYPTO">Crypto</MenuItem>
                    <MenuItem value="MUTUAL_FUND">Mutual Fund</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Quantity"
                    name="quantity"
                    type="number"
                    fullWidth
                    value={selectedHolding.quantity || ""}
                    onChange={handleFieldChange}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Avg Buy Price"
                    name="avgBuyPrice"
                    type="number"
                    fullWidth
                    value={selectedHolding.avgBuyPrice || ""}
                    onChange={handleFieldChange}
                  />
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateHolding} variant="contained">
              Update
            </Button>
          </DialogActions>
        </Dialog>

        {/* DELETE Dialog */}
        <Dialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle>Confirm Delete</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to delete <strong>{deleteSymbol}</strong>?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button color="error" variant="contained" onClick={confirmDeleteHolding}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Layout>
  );
};

export default PortfolioDetails;
