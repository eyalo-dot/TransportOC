import { createTheme, type ThemeOptions } from "@mui/material/styles";

const sharedTypography: ThemeOptions["typography"] = {
  fontFamily:
    'Inter, "Segoe UI", Roboto, system-ui, -apple-system, sans-serif',
  h1: { fontWeight: 700, letterSpacing: -0.5 },
  h2: { fontWeight: 700, letterSpacing: -0.5 },
  h3: { fontWeight: 700, letterSpacing: -0.5 },
  h4: { fontWeight: 700, letterSpacing: -0.3 },
  h5: { fontWeight: 600 },
  h6: { fontWeight: 600 },
  button: { textTransform: "none", fontWeight: 600 },
};

export const buildTheme = (mode: "light" | "dark") =>
  createTheme({
    palette: {
      mode,
      primary: { main: "#2563eb" },
      secondary: { main: "#10b981" },
      error: { main: "#ef4444" },
      warning: { main: "#f59e0b" },
      info: { main: "#0ea5e9" },
      success: { main: "#10b981" },
      ...(mode === "light"
        ? {
            background: { default: "#f5f7fb", paper: "#ffffff" },
            text: { primary: "#0f172a", secondary: "#475569" },
            divider: "rgba(15,23,42,0.08)",
          }
        : {
            background: { default: "#0b1220", paper: "#101a30" },
            text: { primary: "#e2e8f0", secondary: "#94a3b8" },
            divider: "rgba(255,255,255,0.08)",
          }),
    },
    shape: { borderRadius: 14 },
    typography: sharedTypography,
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            boxShadow:
              theme.palette.mode === "light"
                ? "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.06)"
                : "0 4px 12px rgba(0,0,0,0.4)",
          }),
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: ({ theme }) => ({
            fontWeight: 600,
            color: theme.palette.text.secondary,
            background:
              theme.palette.mode === "light"
                ? "#f8fafc"
                : "rgba(255,255,255,0.03)",
          }),
        },
      },
    },
  });
