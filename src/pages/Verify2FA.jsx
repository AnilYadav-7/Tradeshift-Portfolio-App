import { useState } from "react";
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const Verify2FA = () => {
  const { state } = useLocation(); // contains session info from login
  const navigate = useNavigate();
  const { verify2FA } = useAuth(); // ✅ use verify2FA() from AuthContext

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!state?.session) {
        setError("Missing verification session. Please login again.");
        setLoading(false);
        return;
      }

      // ✅ Call AuthContext function to verify login 2FA
      const result = await verify2FA(otp, state.session);

     if (result.success) {
  navigate("/dashboard");
} else {
        setError(result.error || "Invalid OTP. Please try again.");
      }
    } catch (err) {
      console.error("2FA verification failed:", err);
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, textAlign: "center" }}>
        <Typography variant="h5" gutterBottom>
          Verify Two-Factor Authentication
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Enter the OTP sent to your registered email
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleVerify}>
          <TextField
            label="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            inputProps={{ maxLength: 6 }}
            fullWidth
            required
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3 }}
            disabled={loading || otp.length !== 6}
          >
            {loading ? <CircularProgress size={24} /> : "Verify OTP"}
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default Verify2FA;
