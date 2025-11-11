import { useState, useEffect } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  TextField,
  MenuItem,
} from "@mui/material";
import { holdingsAPI } from "../../services/api"; // ✅ PMS API (8082)

const HoldingForm = ({ open, onClose, portfolioId, editData, refresh }) => {
  const [formData, setFormData] = useState({
    assetName: "",
    assetSymbol: "",
    assetType: "",
    quantity: "",
    purchasePrice: "",
  });
  const [loading, setLoading] = useState(false);

  // ✅ Pre-fill data when editing
  useEffect(() => {
    if (editData) {
      setFormData({
        assetName: editData.assetName || "",
        assetSymbol: editData.assetSymbol || "",
        assetType: editData.assetType || "",
        quantity: editData.quantity || "",
        purchasePrice: editData.avgBuyPrice || "",
      });
    } else {
      setFormData({
        assetName: "",
        assetSymbol: "",
        assetType: "",
        quantity: "",
        purchasePrice: "",
      });
    }
  }, [editData]);

  // ✅ Handle input change
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // ✅ Handle submit (Add / Update)
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        assetName: formData.assetName,
        assetSymbol: formData.assetSymbol,
        assetType: formData.assetType,
        quantity: Number(formData.quantity),
        avgBuyPrice: Number(formData.purchasePrice),
      };

     if (editData) {
       await holdingsAPI.updateHolding(portfolioId, editData.assetSymbol, {
         ...payload,
            updatedAt: new Date().toISOString(), // ✅ Add timestamp
        });
        } else {
        await holdingsAPI.addHolding(portfolioId, payload);
      }

      refresh();
      onClose();
    } catch (error) {
      console.error("Error saving holding:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editData ? "Edit Holding" : "Add New Holding"}</DialogTitle>
      <DialogContent>
        <Box component="form" sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            {/* Asset Name */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                name="assetName"
                label="Asset Name"
                value={formData.assetName}
                onChange={handleChange}
              />
            </Grid>

            {/* Asset Symbol */}
            {!editData && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  name="assetSymbol"
                  label="Asset Symbol"
                  value={formData.assetSymbol}
                  onChange={handleChange}
                />
              </Grid>
            )}

            {/* Asset Type (Dropdown) */}
            <Grid item xs={12}>
              <TextField
                select
                fullWidth
                name="assetType"
                label="Asset Type"
                value={formData.assetType}
                onChange={handleChange}
              >
                <MenuItem value="STOCK">STOCK</MenuItem>
                <MenuItem value="CRYPTO">CRYPTO</MenuItem>
                <MenuItem value="MUTUAL_FUND">MUTUAL FUND</MenuItem>
              </TextField>
            </Grid>

            {/* Quantity */}
            <Grid item xs={6}>
              <TextField
                fullWidth
                name="quantity"
                label="Quantity"
                type="number"
                value={formData.quantity}
                onChange={handleChange}
              />
            </Grid>

            {/* Purchase Price */}
            <Grid item xs={6}>
              <TextField
                fullWidth
                name="purchasePrice"
                label="Purchase Price"
                type="number"
                value={formData.purchasePrice}
                onChange={handleChange}
              />
            </Grid>
          </Grid>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="secondary">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          color="primary"
        >
          {loading ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default HoldingForm;
