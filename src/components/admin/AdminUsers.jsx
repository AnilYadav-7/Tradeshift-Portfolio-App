import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Pagination,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { Search as SearchIcon, Refresh as RefreshIcon, Delete as DeleteIcon } from "@mui/icons-material";
import { adminUserAPI } from "../../services/api";
import AdminLayout from "../layout/AdminLayout";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

const ROLE_OPTIONS = [
  { value: "", label: "All roles" },
  { value: "USER", label: "User" },
  { value: "ADMIN", label: "Admin" },
];

const AdminUsers = () => {
  const [filters, setFilters] = useState({ search: "", status: "", role: "" });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  const [deleting, setDeleting] = useState(false);

  const loadUsers = async () => {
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
      
      // Unified search - backend should handle this
      if (filters.search) {
        params.search = filters.search;
      }
      if (filters.status) {
        params.status = filters.status;
      }
      if (filters.role) {
        params.role = filters.role;
      }
      
      const response = await adminUserAPI.list(params);
      setData(response);
    } catch (err) {
      console.error("Failed to load admin users", err);
      let errorMsg = err.response?.data?.message || err.message || "Failed to load users. Please check your connection and try again.";
      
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
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size]);

  const handleFilterSubmit = (event) => {
    event?.preventDefault();
    setPage(1);
    setError("");
    loadUsers();
  };

  const handleResetFilters = () => {
    setFilters({ search: "", status: "", role: "" });
    setPage(1);
    setSize(10);
    setError("");
    setTimeout(() => loadUsers(), 100);
  };

  const handleAction = async (action, userId) => {
    // Validate user ID
    const cleanUserId = String(userId).trim();
    if (!cleanUserId || cleanUserId.includes(":") || isNaN(Number(cleanUserId))) {
      setSnackbar({ severity: "error", message: "Invalid user ID format" });
      return;
    }

    // Check JWT token
    const token = localStorage.getItem("jwt");
    if (!token) {
      setSnackbar({ severity: "error", message: "Authentication required. Please login again." });
      return;
    }

    const actionKey = `${action}-${cleanUserId}`;
    if (actionLoading[actionKey]) {
      return; // Prevent double clicks
    }

    try {
      // Double-check token before action
      const token = localStorage.getItem("jwt");
      if (!token) {
        setSnackbar({ 
          severity: "error", 
          message: "Session expired! Please refresh the page (F5) and login again." 
        });
        return;
      }

      setActionLoading((prev) => ({ ...prev, [actionKey]: true }));
      
      let message = "";
      switch (action) {
        case "activate":
          await adminUserAPI.activate(cleanUserId);
          message = "User activated successfully";
          break;
        case "deactivate":
          await adminUserAPI.deactivate(cleanUserId);
          message = "User deactivated successfully";
          break;
        case "promote":
          await adminUserAPI.promote(cleanUserId);
          message = "User promoted to admin successfully";
          break;
        case "demote":
          await adminUserAPI.demote(cleanUserId);
          message = "Admin downgraded to user successfully";
          break;
        default:
          return;
      }
      setSnackbar({ severity: "success", message });
      // Refresh the list
      await loadUsers();
    } catch (err) {
      console.error(`Failed to ${action} user`, err);
      let errorMsg = err.response?.data?.message || err.message || `Failed to ${action} user.`;
      
      // Handle 401 specifically
      if (err.response?.status === 401) {
        errorMsg = "Session expired! Please refresh the page (F5) and login again to continue.";
        // Clear invalid token only if backend explicitly says it's invalid
        const errorData = err.response?.data || {};
        const errorText = JSON.stringify(errorData).toLowerCase();
        if (errorText.includes("expired") || errorText.includes("invalid") || errorText.includes("jwt")) {
          localStorage.removeItem("jwt");
          localStorage.removeItem("user");
        }
      } else if (err.response?.status === 403) {
        errorMsg = "You don't have permission to perform this action.";
      }
      
      setSnackbar({ severity: "error", message: errorMsg });
    } finally {
      setActionLoading((prev) => {
        const updated = { ...prev };
        delete updated[actionKey];
        return updated;
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !deleteTarget.id) {
      setSnackbar({ severity: "error", message: "Invalid user selected for deletion" });
      return;
    }

    // Validate and clean user ID
    const cleanUserId = String(deleteTarget.id).trim();
    if (!cleanUserId || cleanUserId.includes(":") || isNaN(Number(cleanUserId))) {
      setSnackbar({ severity: "error", message: "Invalid user ID format" });
      setDeleteTarget(null);
      return;
    }

    // Check JWT token
    const token = localStorage.getItem("jwt");
    if (!token) {
      setSnackbar({ severity: "error", message: "Authentication required. Please login again." });
      setDeleteTarget(null);
      return;
    }
    
    try {
      setDeleting(true);
      await adminUserAPI.remove(cleanUserId);
      setSnackbar({ 
        severity: "success", 
        message: `User "${deleteTarget.fullName || deleteTarget.email}" deleted successfully. All associated data has been purged.` 
      });
      setDeleteTarget(null);
      // Refresh the list
      await loadUsers();
    } catch (err) {
      console.error("Delete failed", err);
      let errorMsg = err.response?.data?.message || err.message || 
        "Delete failed. This may be due to portfolio service unavailability.";
      
      // Handle 401 specifically
      if (err.response?.status === 401) {
        errorMsg = "Session expired! Please refresh the page (F5) and login again to continue.";
        // Clear invalid token
        localStorage.removeItem("jwt");
        localStorage.removeItem("user");
      } else if (err.response?.status === 403) {
        errorMsg = "You don't have permission to delete users.";
      }
      
      setSnackbar({ severity: "error", message: errorMsg });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout>
      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ py: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="flex-end" flexWrap="wrap">
              <TextField
                label="Search"
                placeholder="Name, email, mobile, or ID"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleFilterSubmit(e);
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
              <Select
                value={filters.role}
                onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}
                displayEmpty
                size="small"
                sx={{ minWidth: 120 }}
              >
                {ROLE_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              <Select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                displayEmpty
                size="small"
                sx={{ minWidth: 120 }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              <Button 
                type="button" 
                variant="contained" 
                onClick={handleFilterSubmit}
                size="small"
                sx={{ minWidth: 80 }}
              >
                Search
              </Button>
              <Button 
                type="button" 
                variant="outlined" 
                onClick={handleResetFilters}
                startIcon={<RefreshIcon />}
                size="small"
                sx={{ minWidth: 80 }}
              >
                Reset
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "block" }}>
              Showing {data.content?.length || 0} of {data.totalElements || 0} users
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
                      <TableCell>Account</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Mobile</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>2FA</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Updated</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data.content || []).map((user) => {
                      const status = (user.status || "ACTIVE").toUpperCase();
                      return (
                        <TableRow key={user.id} hover>
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Avatar sx={{ width: 32, height: 32 }}>{user.fullName?.[0]?.toUpperCase()}</Avatar>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {user.fullName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  #{user.id}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>{user.mobile || "—"}</TableCell>
                          <TableCell>
                            <Chip label={user.role} color={user.role === "ADMIN" ? "warning" : "primary"} size="small" />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={status}
                              color={status === "ACTIVE" ? "success" : "default"}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>{user.twoFactorEnabled ? "Enabled" : "Disabled"}</TableCell>
                          <TableCell>{user.createdAt ? new Date(user.createdAt).toLocaleString() : "—"}</TableCell>
                          <TableCell>{user.updatedAt ? new Date(user.updatedAt).toLocaleString() : "—"}</TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap">
                              {status === "INACTIVE" ? (
                                <Button 
                                  size="small" 
                                  variant="outlined"
                                  color="success"
                                  disabled={actionLoading[`activate-${user.id}`]}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAction("activate", user.id);
                                  }}
                                  sx={{ minWidth: 90 }}
                                >
                                  {actionLoading[`activate-${user.id}`] ? "..." : "Activate"}
                                </Button>
                              ) : (
                                <Button 
                                  size="small" 
                                  variant="outlined"
                                  color="warning" 
                                  disabled={actionLoading[`deactivate-${user.id}`]}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAction("deactivate", user.id);
                                  }}
                                  sx={{ minWidth: 90 }}
                                >
                                  {actionLoading[`deactivate-${user.id}`] ? "..." : "Deactivate"}
                                </Button>
                              )}

                              {user.role === "ADMIN" ? (
                                <Button 
                                  size="small" 
                                  variant="outlined"
                                  color="info"
                                  disabled={actionLoading[`demote-${user.id}`]}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAction("demote", user.id);
                                  }}
                                  sx={{ minWidth: 90 }}
                                >
                                  {actionLoading[`demote-${user.id}`] ? "..." : "Make User"}
                                </Button>
                              ) : (
                                <Button 
                                  size="small" 
                                  variant="outlined"
                                  color="info"
                                  disabled={actionLoading[`promote-${user.id}`]}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAction("promote", user.id);
                                  }}
                                  sx={{ minWidth: 90 }}
                                >
                                  {actionLoading[`promote-${user.id}`] ? "..." : "Make Admin"}
                                </Button>
                              )}

                              <Tooltip title="Delete user and purge all data">
                                <IconButton 
                                  color="error" 
                                  size="small" 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteTarget(user);
                                  }}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {!data.content?.length && (
                      <TableRow>
                        <TableCell colSpan={9} align="center">
                          <Typography variant="body2" color="text.secondary">
                            No users match your filters.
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

        <Snackbar
          open={Boolean(snackbar)}
          autoHideDuration={4000}
          onClose={() => setSnackbar(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          {snackbar && (
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(null)}>
              {snackbar.message}
            </Alert>
          )}
        </Snackbar>

        <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Delete User Account</DialogTitle>
          <DialogContent>
            <DialogContentText>
              This will deactivate and purge all associated portfolios, holdings, and transactions for
              <strong> {deleteTarget?.fullName}</strong>. This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
            <Button 
              color="error" 
              onClick={handleDelete} 
              startIcon={<DeleteIcon />}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </AdminLayout>
  );
};

export default AdminUsers;

