import { useState } from "react";
import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Stack,
  Chip,
} from "@mui/material";
import { Search as SearchIcon, Clear as ClearIcon } from "@mui/icons-material";

const UnifiedSearch = ({ onSearch, onReset, placeholder = "Search by any field...", showFilters = false, filterOptions = {} }) => {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e) => {
    e?.preventDefault();
    if (onSearch) {
      onSearch(searchQuery.trim());
    }
  };

  const handleReset = () => {
    setSearchQuery("");
    if (onReset) {
      onReset();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSearch(e);
    }
  };

  return (
    <Box component="form" onSubmit={handleSearch}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="flex-end">
        <TextField
          fullWidth
          label={placeholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
            endAdornment: searchQuery && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearchQuery("")} edge="end">
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              backgroundColor: "#fff",
            },
          }}
        />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" color="primary" startIcon={<SearchIcon />}>
            Search
          </Button>
          <Button type="button" variant="outlined" onClick={handleReset}>
            Reset
          </Button>
        </Stack>
      </Stack>
      {searchQuery && (
        <Box sx={{ mt: 1 }}>
          <Chip
            label={`Searching: "${searchQuery}"`}
            onDelete={handleReset}
            size="small"
            color="primary"
            variant="outlined"
          />
        </Box>
      )}
    </Box>
  );
};

export default UnifiedSearch;

