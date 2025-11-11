import { useState } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Tooltip,
  Button,
} from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Group as GroupIcon,
  ListAlt as PortfolioIcon,
  CompareArrows as TransactionsIcon,
  Person as ProfileIcon,
  Logout as LogoutIcon,
  Menu as MenuIcon,
} from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const drawerWidth = 260;

const AdminLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const menuItems = [
    { text: "Dashboard", icon: <DashboardIcon />, path: "/admin/dashboard" },
    { text: "Users", icon: <GroupIcon />, path: "/admin/users" },
    { text: "Portfolios", icon: <PortfolioIcon />, path: "/admin/portfolios" },
    { text: "Transactions", icon: <TransactionsIcon />, path: "/admin/transactions" },
    { text: "Profile", icon: <ProfileIcon />, path: "/admin/profile" },
  ];

  const renderDrawer = () => (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Toolbar sx={{ px: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: "primary.main" }}>
          TradeShift Admin
        </Typography>
      </Toolbar>
      <Divider />
      <List sx={{ flex: 1 }}>
        {menuItems.map((item) => {
          const active = location.pathname.startsWith(item.path);
          return (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 2,
                  mx: 1,
                  my: 0.5,
                  bgcolor: active ? "primary.light" : "transparent",
                  color: active ? "primary.contrastText" : "inherit",
                  "&:hover": { bgcolor: "primary.main", color: "primary.contrastText" },
                }}
              >
                <ListItemIcon sx={{ color: "inherit" }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} primaryTypographyProps={{ fontWeight: active ? 700 : 500 }} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      <Divider sx={{ mt: "auto" }} />
      <List>
        <ListItem disablePadding>
          <ListItemButton onClick={logout} sx={{ mx: 1, my: 0.5, borderRadius: 2 }}>
            <ListItemIcon>
              <LogoutIcon color="error" />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        color="default"
        elevation={1}
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          bgcolor: "#ffffff",
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 2, display: { sm: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {location.pathname.includes("users") && "Users Overview"}
              {location.pathname.includes("portfolios") && "Portfolio Oversight"}
              {location.pathname.includes("transactions") && "Transactions Monitor"}
              {location.pathname.includes("dashboard") && "Administration Dashboard"}
              {location.pathname.includes("profile") && "Admin Profile"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Manage the health of the TradeShift investment platform
            </Typography>
          </Box>
          <Chip
            label="ADMIN"
            color="warning"
            sx={{ mr: 2, fontWeight: 700 }}
          />
          <Tooltip title={user?.email || "Administrator"}>
            <Button
              onClick={() => navigate("/admin/profile")}
              sx={{ textTransform: "none", color: "text.primary", display: "flex", gap: 1, alignItems: "center" }}
            >
              <Avatar sx={{ bgcolor: "primary.main" }}>
                {user?.fullName?.[0]?.toUpperCase() || "A"}
              </Avatar>
              <Box sx={{ textAlign: "left", display: { xs: "none", md: "block" } }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {user?.fullName || "Administrator"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.email}
                </Typography>
              </Box>
            </Button>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }} aria-label="admin navigation">
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: drawerWidth },
          }}
        >
          {renderDrawer()}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: drawerWidth },
          }}
          open
        >
          {renderDrawer()}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          minHeight: "100vh",
          backgroundColor: "#f5f7fa",
        }}
      >
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
};

export default AdminLayout;

