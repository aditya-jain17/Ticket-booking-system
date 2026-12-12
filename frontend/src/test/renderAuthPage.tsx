import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";

interface Options {
  path?: string;
  from?: string;
}

/** Renders the auth pages with the real provider and a tiny route table. */
export const renderAuthPage = ({ path = "/login", from }: Options = {}) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[{ pathname: path, state: from ? { from } : undefined }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<p>Events home</p>} />
          <Route path="/bookings" element={<p>Bookings page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );