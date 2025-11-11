// src/pages/portfolio/EditPortfolio.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  TextField,
  Typography,
  Paper,
  Alert,
  Snackbar,
} from "@mui/material";
import { portfolioAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

const EditPortfolio = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [formData, setFormData] = useState({
    portfolioName: "",
    description: "",
  });

  // ✅ Load portfolio after authentication is ready
  useEffect(() => {
    const fetchPortfolio = async () => {
      if (authLoading) return;
      if (!user) {
        navigate("/login");
        return;
      }

      try {
        const data = await portfolioAPI.getPortfolioById(id);
        setFormData({
          portfolioName: data.portfolioName || "",
          description: data.description || "",
        });
      } catch (err) {
        console.error("Error loading portfolio:", err);
        setError("Failed to load portfolio details.");
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, [id, user, authLoading, navigate]);

  console.log("portfolioAPI:", portfolioAPI);
  // ✅ Save portfolio changes
  const handleSave = async () => {
    setError("");
    setSaving(true);

    try {
      await portfolioAPI.updatePortfolio(id, formData);
      setSuccessMsg("Portfolio updated successfully!");
      setTimeout(() => navigate("/portfolios"), 1200);
    } catch (err) {
      console.error("Error updating portfolio:", err);
      setError("Failed to save changes. Try again.");
    } finally {
      setSaving(false);
    }
  };

  // ✅ Loading Spinner
  if (authLoading || loading) {
    return (
      <Box display="flex" justifyContent="center" py={5}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container sx={{ mt: 5 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" mb={3}>
          Edit Portfolio
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          fullWidth
          label="Portfolio Name"
          value={formData.portfolioName}
          onChange={(e) =>
            setFormData({ ...formData, portfolioName: e.target.value })
          }
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          multiline
          rows={3}
          label="Description"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          sx={{ mb: 3 }}
        />

        <Box display="flex" justifyContent="space-between">
          <Button variant="outlined" onClick={() => navigate("/portfolios")}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </Box>
      </Paper>

      {/* ✅ Success Snackbar */}
      <Snackbar
        open={!!successMsg}
        autoHideDuration={3000}
        onClose={() => setSuccessMsg("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSuccessMsg("")}
          severity="success"
          sx={{ width: "100%" }}
        >
          {successMsg}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default EditPortfolio;
