// src/pages/Settings.jsx
import { useState, useEffect } from "react";
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { userAPI } from "../services/api";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const Settings = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verificationType, setVerificationType] = useState("EMAIL");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { refreshProfile, user: authUser, loading: authLoading } = useAuth();

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await userAPI.getProfile();
        setUser(data);
      } catch (err) {
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const sendOtp = async () => {
    setError("");
    setMessage("");
    try {
      await userAPI.send2faOtp(verificationType);
      setOtpSent(true);
      setMessage("OTP sent successfully! Check your email or mobile.");
    } catch (err) {
      console.error(err);
      setError("Failed to send OTP.");
    }
  };

  const verifyOtp = async () => {
    setError("");
    setMessage("");
    try {
      await userAPI.verifyEnable2fa(otp);
      setMessage("✅ Two-Factor Authentication enabled successfully!");
      setOtpSent(false);
      // update local user object and global profile
      const updated = await refreshProfile();
      setUser(updated);
      // navigate back to profile after a short delay to show message
      setTimeout(() => navigate("/profile"), 1000);
    } catch (err) {
      console.error(err);
      setError("Invalid OTP. Please try again.");
    }
  };

  if (!authLoading && authUser?.role === "ADMIN") {
    return <Navigate to="/admin/profile" replace />;
  }

  if (loading) return <CircularProgress />;

  return (
    <Container sx={{ mt: 4 }}>
      <Typography variant="h5">User Settings</Typography>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mt: 2 }}>{message}</Alert>}

      <Box sx={{ mt: 3 }}>
        <TextField label="Full Name" value={user?.fullName} fullWidth margin="normal" disabled />
        <TextField label="Email" value={user?.email} fullWidth margin="normal" disabled />
        <TextField label="Mobile" value={user?.mobile} fullWidth margin="normal" disabled />
      </Box>

      <Box sx={{ mt: 4 }}>
        <Typography variant="h6">Two-Factor Authentication (2FA)</Typography>

        {/* if already enabled — show success and hide enable controls */}
        {user?.twoFactorEnabled ? (
          <Alert severity="success" sx={{ mt: 1 }}>2FA is enabled ✅</Alert>
        ) : (
          <>
            {!otpSent ? (
              <>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Verification Type</InputLabel>
                  <Select
                    value={verificationType}
                    label="Verification Type"
                    onChange={(e) => setVerificationType(e.target.value)}
                  >
                    <MenuItem value="EMAIL">Email</MenuItem>
                    <MenuItem value="MOBILE">Mobile</MenuItem>
                  </Select>
                </FormControl>
                <Button variant="contained" onClick={sendOtp}>Send OTP to Enable 2FA</Button>
              </>
            ) : (
              <>
                <TextField
                  label="Enter OTP"
                  fullWidth
                  margin="normal"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
                <Button variant="contained" onClick={verifyOtp} disabled={otp.length !== 6}>
                  Verify & Enable 2FA
                </Button>
              </>
            )}
          </>
        )}
      </Box>
    </Container>
  );
};

export default Settings;
