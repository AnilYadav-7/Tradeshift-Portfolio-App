import { useState } from "react";
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Link,
} from "@mui/material";
import { useAuth } from "../contexts/AuthContext";
import { authHelpers } from "../services/api";
import { useNavigate, Link as RouterLink } from "react-router-dom";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const result = await login(formData);

      if (result.requires2FA) {
        // Redirect to 2FA verification page
        navigate("/verify-2fa", { state: { session: result.session } });
      } else if (result.success) {
        const destination = authHelpers.isAdmin() ? "/admin/dashboard" : "/dashboard";
        navigate(destination);
      } else {
        setFeedback({
          severity: result.inactive ? "warning" : "error",
          message:
            result.error ||
            (result.inactive
              ? "Account is inactive. Please contact support or your administrator."
              : "Invalid email or password"),
        });
      }
    } catch (err) {
      console.error(err);
      setFeedback({ severity: "error", message: "Login failed. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Paper
          elevation={8}
          sx={{
            padding: 4,
            width: "100%",
            background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
            border: "1px solid #e2e8f0",
          }}
        >
          <Typography
            variant="h4"
            align="center"
            sx={{
              fontWeight: 700,
              background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              mb: 2,
            }}
          >
            TradeShift Portfolio
          </Typography>
          <Typography align="center" color="text.secondary">
            Welcome Back — Please Sign In
          </Typography>

          {feedback && (
            <Alert severity={feedback.severity} sx={{ mt: 2 }}>
              {feedback.message}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
            <TextField
              label="Email"
              name="email"
              type="email"
              fullWidth
              margin="normal"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              fullWidth
              margin="normal"
              value={formData.password}
              onChange={handleChange}
              required
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : "Sign In"}
            </Button>

            <Box textAlign="center">
              <Link component={RouterLink} to="/signup" variant="body2" sx={{ display: "block" }}>
                Don't have an account? Sign Up
              </Link>
              <Link component={RouterLink} to="/forgot-password" variant="body2">
                Forgot password?
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;
