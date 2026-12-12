import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ForbiddenPage } from "../pages/ForbiddenPage";
import { useAuth } from "./AuthContext";

/** Guests are sent to /login and the page they wanted is remembered in `state.from`. */
export const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
};

/** Guests go to /login, normal users see a 403 page, admins pass. */
export const AdminRoute = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (user.role !== "ADMIN") return <ForbiddenPage />;
  return <Outlet />;
};