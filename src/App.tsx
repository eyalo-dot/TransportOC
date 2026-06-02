import { CssBaseline, ThemeProvider } from "@mui/material";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useMemo } from "react";
import { buildTheme } from "@/theme";
import { useDarkMode } from "@/hooks/useDarkMode";
import { DataProvider } from "@/context/DataContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import AppLayout from "@/components/Layout/AppLayout";
import DashboardPage from "@/pages/DashboardPage";
import AnomaliesPage from "@/pages/AnomaliesPage";
import SavingsPage from "@/pages/SavingsPage";
import DayNightPage from "@/pages/DayNightPage";
import ShipmentsPage from "@/pages/ShipmentsPage";
import RecommendationsPage from "@/pages/RecommendationsPage";
import TariffsPage from "@/pages/TariffsPage";
import CsvUploader from "@/components/Upload/CsvUploader";
import LoginPage from "@/pages/LoginPage";

function AuthedApp({
  dark,
  onToggleTheme,
}: {
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const { authenticated } = useAuth();

  if (!authenticated) {
    return <LoginPage />;
  }

  return (
    <DataProvider>
      <BrowserRouter>
        <AppLayout dark={dark} onToggleTheme={onToggleTheme}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/anomalies" element={<AnomaliesPage />} />
            <Route path="/economies" element={<SavingsPage />} />
            <Route path="/jour-nuit" element={<DayNightPage />} />
            <Route path="/expeditions" element={<ShipmentsPage />} />
            <Route path="/recommandations" element={<RecommendationsPage />} />
            <Route path="/tarifs" element={<TariffsPage />} />
            <Route path="/import" element={<CsvUploader />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </DataProvider>
  );
}

export default function App() {
  const [dark, toggle] = useDarkMode();
  const theme = useMemo(() => buildTheme(dark ? "dark" : "light"), [dark]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <AuthedApp dark={dark} onToggleTheme={toggle} />
      </AuthProvider>
    </ThemeProvider>
  );
}
