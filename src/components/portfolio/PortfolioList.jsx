import { useEffect, useState } from "react";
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
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Snackbar,
  Alert,
  Stack,
  Tooltip,
  IconButton,
  InputAdornment,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { portfolioAPI } from "../../services/api";
import Layout from "../layout/Layout";

const PortfolioList = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [portfolios, setPortfolios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState(null);

  useEffect(() => {
    fetchPortfolios();
  }, []);

  const fetchPortfolios = async () => {
    setLoading(true);
    try {
      const data = await portfolioAPI.getUserPortfolios();
      setPortfolios(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("❌ Failed to load portfolios", err);
      setError(err?.response?.data?.message || "Failed to load portfolios");
    } finally {
      setLoading(false);
    }
  };

  const filteredPortfolios = portfolios.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      p.portfolioName?.toLowerCase().includes(term) ||
      p.description?.toLowerCase().includes(term)
    );
  });

  const handleOpenCreate = () => {
    setCreateName("");
    setCreateDesc("");
    setCreating(true);
  };

  const handleCloseCreate = () => setCreating(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createName.trim()) {
      setError("Please enter a portfolio name");
      return;
    }
    try {
      await portfolioAPI.createPortfolio(createName.trim(), createDesc || "");
      setSuccessMsg("Portfolio created successfully!");
      setCreating(false);
      fetchPortfolios();
    } catch (err) {
      console.error("❌ Create portfolio failed", err);
      setError(err?.response?.data?.message || "Create portfolio failed");
    }
  };

  const handleDeleteClick = (id) => {
    setSelectedPortfolio(id);
    setConfirmOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await portfolioAPI.deletePortfolio(selectedPortfolio);
      setSuccessMsg("Portfolio deleted successfully!");
      setConfirmOpen(false);
      fetchPortfolios();
    } catch (err) {
      console.error("❌ Delete failed:", err);
      setError("Failed to delete portfolio");
    }
  };

  const openDetails = (id) => navigate(`/portfolios/${id}`);

  if (!authLoading && user?.role === "ADMIN") {
    return <Navigate to="/admin/portfolios" replace />;
  }

  return (
    <Layout>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 6 }}>
        {/* Header */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 1,
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={600}>
              Your Portfolios
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Signed in as {user?.fullName || user?.email}
            </Typography>

            {/* 🌟 Improved Search Bar */}
            <Box sx={{ mt: 2, width: "360px" }}>
              <TextField
                placeholder="Search Portfolios..."
                variant="outlined"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  width: "80%",
                  backgroundColor: "#fff",
                  borderRadius: "30px",
                  boxShadow: "0 3px 10px rgba(0,0,0,0.08)",
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "30px",
                    height: "44px",
                    "& fieldset": {
                      borderColor: "#e0e0e0",
                    },
                    "&:hover fieldset": {
                      borderColor: "#1e40af",
                    },
                    "&.Mui-focused fieldset": {
                      borderColor: "#1e40af",
                      boxShadow: "0 0 4px rgba(30,64,175,0.3)",
                    },
                  },
                }}
              />
            </Box>
          </Box>

          {/* Create Portfolio Button */}
          <Button
            variant="contained"
            onClick={handleOpenCreate}
            sx={{
              borderRadius: 3,
              fontWeight: 600,
              px: 2,
              py: 1,
              backgroundColor: "#1e40af",
              "&:hover": { backgroundColor: "#1d4ed8" },
            }}
          >
            + Create Portfolio
          </Button>
        </Box>

        {/* Table Section */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : filteredPortfolios.length === 0 ? (
          <Card sx={{ textAlign: "center", py: 6 }}>
            <CardContent>
              <Typography variant="h6">
                No portfolios found in searched result
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Try searching with another keyword or create a new portfolio.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <TableContainer component={Paper} sx={{ borderRadius: 3, mt: 3 }}>
            <Table>
              <TableHead sx={{ backgroundColor: "#f8f9fb" }}>
                <TableRow>
                  <TableCell><b>ID</b></TableCell>
                  <TableCell><b>Portfolio Name</b></TableCell>
                  <TableCell><b>Description</b></TableCell>
                  <TableCell align="center"><b>Holdings</b></TableCell>
                  <TableCell><b>Created At</b></TableCell>
                  <TableCell><b>Updated At</b></TableCell>
                  <TableCell align="center"><b>Assets</b></TableCell>
                  <TableCell align="center"><b>Actions</b></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredPortfolios.map((p) => (
                  <TableRow key={p.id || p.portfolioId} hover>
                    <TableCell>#{p.id || p.portfolioId}</TableCell>
                    <TableCell>{p.portfolioName || p.name}</TableCell>
                    <TableCell>{p.description || "-"}</TableCell>

                    {/* Holdings Count */}
                    <TableCell align="center">
                      {Array.isArray(p.holdings) ? p.holdings.length : "0"}
                    </TableCell>

                    <TableCell>
                      {p.createdAt
                        ? new Date(p.createdAt).toLocaleString()
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {p.updatedAt
                        ? new Date(p.updatedAt).toLocaleString()
                        : "-"}
                    </TableCell>

                    {/* Assets Column with View Button */}
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="outlined"
                        sx={{
                          textTransform: "none",
                          borderRadius: "8px",
                          px: 3,
                          fontWeight: 600,
                          color: "#1e40af",
                          borderColor: "#1e40af",
                          "&:hover": {
                            backgroundColor: "#1e40af",
                            color: "#fff",
                          },
                        }}
                        onClick={() => openDetails(p.id || p.portfolioId)}
                      >
                        View
                      </Button>
                    </TableCell>

                    {/* Actions Column */}
                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={1}
                        justifyContent="center"
                        alignItems="center"
                      >
                        <Tooltip title="Edit Portfolio">
                          <IconButton
                            color="primary"
                            onClick={() =>
                              navigate(`/portfolios/${p.id || p.portfolioId}/edit`)
                            }
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Portfolio">
                          <IconButton
                            color="error"
                            onClick={() =>
                              handleDeleteClick(p.id || p.portfolioId)
                            }
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Create Dialog */}
        <Dialog open={creating} onClose={handleCloseCreate}>
          <form onSubmit={handleCreate}>
            <DialogTitle>Create Portfolio</DialogTitle>
            <DialogContent>
              <TextField
                label="Portfolio Name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                fullWidth
                required
                sx={{ my: 1 }}
              />
              <TextField
                label="Description"
                value={createDesc}
                onChange={(e) => setCreateDesc(e.target.value)}
                fullWidth
                multiline
                rows={3}
                sx={{ my: 1 }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseCreate}>Cancel</Button>
              <Button type="submit" variant="contained">
                Create
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Delete Confirmation */}
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this portfolio?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="contained" color="error" onClick={confirmDelete}>
              Yes, Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Notifications */}
        <Snackbar
          open={!!successMsg}
          autoHideDuration={3000}
          onClose={() => setSuccessMsg("")}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Alert onClose={() => setSuccessMsg("")} severity="success">
            {successMsg}
          </Alert>
        </Snackbar>

        <Snackbar
          open={!!error}
          autoHideDuration={3000}
          onClose={() => setError("")}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Alert onClose={() => setError("")} severity="error">
            {error}
          </Alert>
        </Snackbar>
      </Container>
    </Layout>
  );
};

export default PortfolioList;
