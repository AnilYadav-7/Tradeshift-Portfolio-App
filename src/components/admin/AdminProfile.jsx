import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from "@mui/material";
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Security as SecurityIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Lock as LockIcon,
} from "@mui/icons-material";
import AdminLayout from "../layout/AdminLayout";
import { useAuth } from "../../contexts/AuthContext";
import { userAPI } from "../../services/api";

const AdminProfile = () => {
  const { user, refreshProfile, logout } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", mobile: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [originalForm, setOriginalForm] = useState({});
  
  // 2FA states
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [verificationType, setVerificationType] = useState("EMAIL");
  const [otp, setOtp] = useState("");
  const [enabling2FA, setEnabling2FA] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const profile = await userAPI.getProfile();
        const profileData = {
          fullName: profile.fullName || "",
          email: profile.email || "",
          mobile: profile.mobile || "",
          status: (profile.status || "ACTIVE").toUpperCase(),
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
          role: profile.role,
          twoFactorEnabled: profile.twoFactorEnabled || false,
        };
        setForm(profileData);
        setOriginalForm(profileData);
        setTwoFactorEnabled(profile.twoFactorEnabled || false);
      } catch (err) {
        console.error("Failed to load admin profile", err);
        setSnackbar({ severity: "error", message: "Unable to load profile" });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditToggle = () => {
    if (isEditing) {
      setForm(originalForm);
    } else {
      setOriginalForm({ ...form });
    }
    setIsEditing(!isEditing);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await userAPI.updateUser({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      });
      const updated = await refreshProfile();
      const updatedForm = {
        fullName: updated.fullName,
        email: updated.email,
        mobile: updated.mobile,
        status: (updated.status || "ACTIVE").toUpperCase(),
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
        role: updated.role,
        twoFactorEnabled: updated.twoFactorEnabled || false,
      };
      setForm(updatedForm);
      setOriginalForm(updatedForm);
      setIsEditing(false);
      setSnackbar({ severity: "success", message: "Profile updated successfully" });
    } catch (err) {
      console.error("Failed to update admin profile", err);
      setSnackbar({ severity: "error", message: err.response?.data?.message || "Update failed" });
    } finally {
      setSaving(false);
    }
  };

  const handleSend2FAOtp = async () => {
    try {
      setEnabling2FA(true);
      await userAPI.send2faOtp(verificationType);
      setOtpSent(true);
      setSnackbar({ severity: "success", message: `OTP sent to your ${verificationType.toLowerCase()}` });
    } catch (err) {
      console.error("Failed to send 2FA OTP", err);
      setSnackbar({ severity: "error", message: err.response?.data?.message || "Failed to send OTP" });
    } finally {
      setEnabling2FA(false);
    }
  };

  const handleVerify2FA = async () => {
    try {
      setEnabling2FA(true);
      await userAPI.verifyEnable2fa(otp);
      setOtpDialogOpen(false);
      setOtpSent(false);
      setOtp("");
      const updated = await refreshProfile();
      setTwoFactorEnabled(updated.twoFactorEnabled || false);
      setForm((prev) => ({ ...prev, twoFactorEnabled: updated.twoFactorEnabled || false }));
      setSnackbar({ severity: "success", message: "Two-Factor Authentication enabled successfully!" });
    } catch (err) {
      console.error("Failed to verify 2FA OTP", err);
      setSnackbar({ severity: "error", message: err.response?.data?.message || "Invalid OTP. Please try again." });
    } finally {
      setEnabling2FA(false);
    }
  };

  const handleOpen2FADialog = () => {
    setOtpDialogOpen(true);
    setOtpSent(false);
    setOtp("");
    setVerificationType("EMAIL");
  };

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
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>
        <Grid container spacing={3}>
          {/* Profile Overview Card */}
          <Grid item xs={12} md={4}>
            <Card sx={{ height: "100%" }}>
              <CardContent sx={{ textAlign: "center", pt: 4 }}>
                <Avatar
                  sx={{
                    bgcolor: "primary.main",
                    width: 120,
                    height: 120,
                    fontSize: 48,
                    mx: "auto",
                    mb: 2,
                  }}
                >
                  {user?.fullName?.[0]?.toUpperCase() || "A"}
                </Avatar>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                  {form.fullName}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {form.email}
                </Typography>
                <Stack direction="row" spacing={1} justifyContent="center" sx={{ mb: 2 }}>
                  <Chip label={form.role} color="warning" size="small" />
                  <Chip
                    label={form.status}
                    color={form.status === "ACTIVE" ? "success" : "default"}
                    size="small"
                  />
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary" display="block">
                  Member since: {form.createdAt ? new Date(form.createdAt).toLocaleDateString() : "—"}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Last updated: {form.updatedAt ? new Date(form.updatedAt).toLocaleDateString() : "—"}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Personal Information Card */}
          <Grid item xs={12} md={8}>
            <Card component="form" onSubmit={handleSubmit}>
              <CardHeader
                avatar={<PersonIcon color="primary" />}
                title="Personal Information"
                action={
                  !isEditing ? (
                    <IconButton onClick={handleEditToggle} color="primary">
                      <EditIcon />
                    </IconButton>
                  ) : (
                    <Box>
                      <IconButton type="button" onClick={handleEditToggle} color="error" sx={{ mr: 1 }}>
                        <CancelIcon />
                      </IconButton>
                      <IconButton type="submit" color="primary" disabled={saving}>
                        <SaveIcon />
                      </IconButton>
                    </Box>
                  )
                }
              />
              <Divider />
              <CardContent>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      required
                      label="Full Name"
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      fullWidth
                      disabled={!isEditing}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      required
                      label="Email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      fullWidth
                      disabled={!isEditing}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Mobile"
                      name="mobile"
                      value={form.mobile}
                      onChange={handleChange}
                      fullWidth
                      disabled={!isEditing}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField label="Role" value={form.role} fullWidth disabled />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Account Security Card */}
          <Grid item xs={12}>
            <Card>
              <CardHeader
                avatar={<SecurityIcon color="primary" />}
                title="Account Security"
              />
              <Divider />
              <CardContent>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                            Two-Factor Authentication
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {twoFactorEnabled
                              ? "Your account is protected with 2FA"
                              : "Add an extra layer of security to your account"}
                          </Typography>
                        </Box>
                        <Box>
                          {twoFactorEnabled ? (
                            <Chip label="Enabled" color="success" />
                          ) : (
                            <Button
                              variant="contained"
                              color="primary"
                              startIcon={<LockIcon />}
                              onClick={handleOpen2FADialog}
                            >
                              Enable 2FA
                            </Button>
                          )}
                        </Box>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                            Account Status
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Current account status
                          </Typography>
                        </Box>
                        <Chip
                          label={form.status}
                          color={form.status === "ACTIVE" ? "success" : "default"}
                          size="medium"
                        />
                      </Box>
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Account Actions Card */}
          <Grid item xs={12}>
            <Card>
              <CardHeader title="Account Actions" />
              <Divider />
              <CardContent>
                <Button variant="outlined" color="error" onClick={logout} fullWidth>
                  Logout
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* 2FA Enable Dialog */}
      <Dialog open={otpDialogOpen} onClose={() => setOtpDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Enable Two-Factor Authentication</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {!otpSent ? (
              <>
                <Alert severity="info">
                  Choose how you want to receive the verification code to enable 2FA.
                </Alert>
                <FormControl fullWidth>
                  <InputLabel>Verification Method</InputLabel>
                  <Select
                    value={verificationType}
                    onChange={(e) => setVerificationType(e.target.value)}
                    label="Verification Method"
                  >
                    <MenuItem value="EMAIL">Email</MenuItem>
                    <MenuItem value="MOBILE">Mobile</MenuItem>
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  onClick={handleSend2FAOtp}
                  disabled={enabling2FA}
                  fullWidth
                >
                  {enabling2FA ? "Sending..." : `Send OTP to ${verificationType}`}
                </Button>
              </>
            ) : (
              <>
                <Alert severity="success">
                  {`OTP sent to your ${verificationType.toLowerCase()}. Please check and enter the code below.`}
                </Alert>
                <TextField
                  label="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  fullWidth
                  inputProps={{ maxLength: 6, pattern: "[0-9]*" }}
                  helperText={`Enter the 6-digit code sent to your ${verificationType.toLowerCase()}`}
                />
                <Button
                  variant="contained"
                  onClick={handleVerify2FA}
                  disabled={enabling2FA || otp.length !== 6}
                  fullWidth
                >
                  {enabling2FA ? "Verifying..." : "Verify & Enable 2FA"}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp("");
                  }}
                  fullWidth
                >
                  Resend OTP
                </Button>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setOtpDialogOpen(false);
            setOtpSent(false);
            setOtp("");
          }}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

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
    </AdminLayout>
  );
};

export default AdminProfile;
