// src/components/ProtectedRoute.jsx
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { CircularProgress, Box, Alert, Button } from "@mui/material";

const ProtectedRoute = ({ children }) => {
  const { jwt, loading, user, logout } = useAuth();

  // Wait until AuthContext finishes loading
  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Redirect if no token
  if (!jwt) {
    return <Navigate to="/login" replace />;
  }

  const status = (user?.status || "ACTIVE").toUpperCase();
  if (status === "INACTIVE") {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          gap: 2,
          px: 3,
        }}
      >
        <Alert severity="warning" sx={{ maxWidth: 420 }}>
          Your account is currently inactive. Please contact the administrator to
          restore access.
        </Alert>
        <Button variant="contained" onClick={logout}>
          Back to Login
        </Button>
      </Box>
    );
  }

  return children;
};

export default ProtectedRoute;
