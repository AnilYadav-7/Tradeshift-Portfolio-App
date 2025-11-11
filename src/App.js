import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./components/Login";
import Signup from "./components/Signup";
import ForgotPassword from "./components/ForgotPassword";
import PortfolioDashboard from "./components/PortfolioDashboard";
import PortfolioList from "./components/portfolio/PortfolioList";
import EditPortfolio from "./components/portfolio/EditPortfolio";
import PortfolioDetails from "./components/portfolio/PortfolioDetails";
import TransactionsPage from "./components/transactions/TransactionsPage";
import Settings from "./pages/Settings";       
import Verify2FA from "./pages/Verify2FA";  
import Profile from "./components/profile/Profile";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./components/admin/AdminDashboard";
import AdminUsers from "./components/admin/AdminUsers";
import AdminPortfolios from "./components/admin/AdminPortfolios";
import AdminTransactions from "./components/admin/AdminTransactions";
import AdminProfile from "./components/admin/AdminProfile";

const theme = createTheme({
  palette: {
    primary: { main: "#1e3a8a", contrastText: "#ffffff" },
    secondary: { main: "#059669", contrastText: "#ffffff" },
    background: { default: "#f6f8fb" },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-2fa" element={<Verify2FA />} />

            {/* Protected routes */}
            <Route path="/dashboard" element={<ProtectedRoute><PortfolioDashboard /></ProtectedRoute>} />
            <Route path="/portfolios" element={<ProtectedRoute><PortfolioList /></ProtectedRoute>} />
            <Route path="/portfolios/:id" element={<ProtectedRoute><PortfolioDetails /></ProtectedRoute>} />
            <Route path="/portfolios/:id/edit" element={<ProtectedRoute><EditPortfolio /></ProtectedRoute>} />
            <Route path="/transactions" element={<ProtectedRoute><TransactionsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

            {/* Admin routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminUsers />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/portfolios"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminPortfolios />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/transactions"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminTransactions />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/profile"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminProfile />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Default */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
