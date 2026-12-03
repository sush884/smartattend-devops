import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, test, vi } from "vitest";
import { ThemeProvider } from "../context/ThemeContext";
import { LandingPage } from "../pages/public/LandingPage";
import { LoginPage } from "../pages/public/LoginPage";
import { StatusBadge } from "../components/StatusBadge";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    unreadNotifications: 0,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshMe: vi.fn()
  })
}));

describe("SmartAttend Frontend Components", () => {
  test("renders LandingPage hero and architecture section", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText(/Smart QR Attendance/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Cryptographic QR Sessions/i })).toBeInTheDocument();
    expect(screen.getByText(/Launch Portal/i)).toBeInTheDocument();
  });

  test("renders LoginPage with email, password inputs and demo autofill controls", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Demo Admin/i })).toBeInTheDocument();
  });

  test("renders StatusBadge with expected status label", () => {
    render(<StatusBadge value="PRESENT" />);
    expect(screen.getByText("PRESENT")).toBeInTheDocument();
  });
});
