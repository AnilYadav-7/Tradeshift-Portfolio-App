import { useEffect, useState } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  Avatar,
  CircularProgress,
  Alert,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { Navigate, useNavigate } from "react-router-dom";
import { userAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({});
  const [message, setMessage] = useState("");
  const [deleteDialog, setDeleteDialog] = useState(false);
  const navigate = useNavigate();
  const { refreshProfile, logout, user: authUser, loading: authLoading } = useAuth();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await userAPI.getProfile();
        setUser(profile);
        setForm(profile);
      } catch (err) {
        console.error("Failed to fetch profile", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
    setMessage("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const payload = {
        fullName: form.fullName?.trim() || "",
        email: form.email?.trim() || "",
        mobile: form.mobile?.trim() || "",
      };

      await userAPI.updateUser(payload);
      const updated = await refreshProfile();
      setUser(updated);
      setForm(updated);
      setIsEditing(false);
      setMessage("✅ Profile updated successfully!");
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to update profile");
    }
  };

  const handleDelete = async () => {
    try {
      await userAPI.deleteUser();
      logout();
      setDeleteDialog(false);
      alert("User deleted successfully!");
      navigate("/login");
    } catch (err) {
      console.error(err);
      alert("Error deleting user");
    }
  };

  if (!authLoading && authUser?.role === "ADMIN") {
    return <Navigate to="/admin/profile" replace />;
  }

  if (loading)
    return <CircularProgress sx={{ display: "block", m: "auto", mt: 10 }} />;

  return (
    <Container sx={{ mt: 6 }}>
      <Paper
        elevation={4}
        sx={{
          p: 5,
          textAlign: "center",
          maxWidth: 480,
          margin: "auto",
          borderRadius: 3,
        }}
      >
        <Avatar
          sx={{
            bgcolor: "#1e3a8a",
            width: 80,
            height: 80,
            margin: "auto",
            fontSize: 36,
          }}
        >
          {user.fullName?.charAt(0)?.toUpperCase()}
        </Avatar>

        {message && (
          <Alert severity="success" sx={{ mt: 2 }}>
            {message}
          </Alert>
        )}

        {/* USER DETAILS SECTION */}
        <Box
          sx={{
            mt: 3,
            textAlign: "center",
          }}
        >
          {isEditing ? (
            <>
              <TextField
                label="Full Name"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                fullWidth
                sx={{ mb: 2 }}
              />
              <TextField
                label="Email"
                name="email"
                value={form.email}
                onChange={handleChange}
                fullWidth
                sx={{ mb: 2 }}
              />
              <TextField
                label="Mobile"
                name="mobile"
                value={form.mobile}
                onChange={handleChange}
                fullWidth
                sx={{ mb: 2 }}
              />
              <TextField
  label="Role"
  name="role"
                value={form.role || "USER"}
                margin="normal"
  fullWidth
                disabled
              />
              <TextField
                label="Status"
                name="status"
                value={(form.status || "ACTIVE").toUpperCase()}
  margin="normal"
                fullWidth
                disabled
              />
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 2,
                  mt: 1,
                }}
              >
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={handleEditToggle}
                >
                  Cancel
                </Button>
                <Button variant="contained" color="primary" onClick={handleSave}>
                  Save
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 0.5 }}>
                {user.fullName}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user.email}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                📱 {user.mobile}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Role: {user.role}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Status: {(user.status || "ACTIVE").toUpperCase()}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Joined: {user.createdAt ? new Date(user.createdAt).toLocaleString() : "N/A"}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                Updated: {user.updatedAt ? new Date(user.updatedAt).toLocaleString() : "N/A"}
              </Typography>

              {user.twoFactorEnabled ? (
                <Typography
                  sx={{
                    color: "green",
                    fontWeight: 600,
                    mt: 1.5,
                  }}
                >
                  ✅ 2FA: Enabled
                </Typography>
              ) : (
                <Typography
                  sx={{
                    color: "orange",
                    fontWeight: 600,
                    mt: 1.5,
                  }}
                >
                  ⚠️ 2FA: Disabled
                </Typography>
              )}
            </>
          )}
        </Box>

        {/* ACTION BUTTONS ROW */}
        {!isEditing && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              gap: 2,
              mt: 3,
            }}
          >
            <Button
              variant="outlined"
              color="secondary"
              size="small"
              onClick={() => navigate("/dashboard")}
            >
              Home
            </Button>
            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={handleEditToggle}
            >
              Edit
            </Button>
            <Button
              variant="outlined"
              color="error"
              size="small"
              onClick={() => setDeleteDialog(true)}
            >
              Delete
            </Button>
          </Box>
        )}
      </Paper>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          Are you sure you want to permanently delete your account?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>No</Button>
          <Button color="error" onClick={handleDelete}>
            Yes, Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Profile;
