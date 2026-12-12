import { Route, Routes } from "react-router-dom";
import { AdminRoute, ProtectedRoute } from "./auth/guards";
import { AppLayout } from "./components/AppLayout";
import { AdminEventsPage } from "./pages/AdminEventsPage";
import { BookingsPage } from "./pages/BookingsPage";
import { EventsPage } from "./pages/EventsPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RegisterPage } from "./pages/RegisterPage";

/** The whole route table. The 404 route is public so guests see it too. */
export const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />

    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/" element={<EventsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin/events" element={<AdminEventsPage />} />
        </Route>
      </Route>
    </Route>

    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);