import { useState, type ReactNode } from "react";
import {
  AppBar,
  Box,
  Chip,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import InsightsIcon from "@mui/icons-material/Insights";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import Sidebar from "./Sidebar";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { eur } from "@/utils/format";

const DRAWER_WIDTH = 248;

interface Props {
  dark: boolean;
  onToggleTheme: () => void;
  children: ReactNode;
}

export default function AppLayout({ dark, onToggleTheme, children }: Props) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const { parseResult, kpis } = useData();
  const { username, logout } = useAuth();

  const drawer = <Sidebar />;

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          ml: { md: `${DRAWER_WIDTH}px` },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          background: (t) =>
            t.palette.mode === "light"
              ? "rgba(255,255,255,0.85)"
              : "rgba(11,18,32,0.85)",
          backdropFilter: "saturate(180%) blur(12px)",
          color: "text.primary",
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen((v) => !v)}
            sx={{ display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flex: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <InsightsIcon fontSize="small" color="primary" />
              <Typography fontWeight={700} fontSize={16}>
                Transport Analyzer
              </Typography>
              {parseResult && (
                <Chip
                  size="small"
                  label={`${parseResult.fileName} · ${parseResult.parsedShipments.toLocaleString("fr-FR")} lignes`}
                  sx={{ ml: 1 }}
                />
              )}
            </Stack>
          </Box>
          {kpis && (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ mr: 1, display: { xs: "none", sm: "flex" } }}
            >
              <KpiBadge label="Coût total" value={eur(kpis.totalCost)} />
              <KpiBadge label="Économies" value={eur(kpis.potentialSavings)} accent />
            </Stack>
          )}
          <Tooltip title={dark ? "Mode clair" : "Mode sombre"}>
            <IconButton onClick={onToggleTheme} color="inherit">
              {dark ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>
          {username && (
            <Chip
              size="small"
              icon={<PersonIcon />}
              label={username}
              variant="outlined"
              sx={{ ml: 1, display: { xs: "none", sm: "inline-flex" } }}
            />
          )}
          <Tooltip title="Déconnexion">
            <IconButton onClick={logout} color="inherit">
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
      >
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            sx={{
              "& .MuiDrawer-paper": {
                width: DRAWER_WIDTH,
                borderRight: `1px solid ${theme.palette.divider}`,
              },
            }}
          >
            {drawer}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}
          >
            {drawer}
          </Drawer>
        )}
      </Box>

      <Box
        component="main"
        sx={{
          flex: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minHeight: "100vh",
          background: (t) => t.palette.background.default,
        }}
      >
        <Toolbar />
        <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1600, mx: "auto" }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}

function KpiBadge({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Box
      sx={{
        px: 1.5,
        py: 0.6,
        borderRadius: 2,
        border: (t) => `1px solid ${t.palette.divider}`,
        background: (t) =>
          accent
            ? "linear-gradient(90deg, rgba(16,185,129,0.10), rgba(37,99,235,0.10))"
            : t.palette.mode === "light"
              ? "#fff"
              : "rgba(255,255,255,0.04)",
        minWidth: 110,
      }}
    >
      <Typography fontSize={10} color="text.secondary">
        {label}
      </Typography>
      <Typography fontSize={13} fontWeight={700}>
        {value}
      </Typography>
    </Box>
  );
}
