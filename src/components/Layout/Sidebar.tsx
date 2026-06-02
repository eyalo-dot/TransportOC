import { NavLink } from "react-router-dom";
import {
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/SpaceDashboard";
import WarningIcon from "@mui/icons-material/ReportProblem";
import SavingsIcon from "@mui/icons-material/Savings";
import NightlightIcon from "@mui/icons-material/Nightlight";
import TableViewIcon from "@mui/icons-material/TableView";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import UploadIcon from "@mui/icons-material/CloudUpload";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

const items = [
  { to: "/", label: "Dashboard", icon: DashboardIcon },
  { to: "/anomalies", label: "Anomalies", icon: WarningIcon },
  { to: "/economies", label: "Économies", icon: SavingsIcon },
  { to: "/jour-nuit", label: "JOUR + NIGHT", icon: NightlightIcon },
  { to: "/expeditions", label: "Expéditions", icon: TableViewIcon },
  { to: "/recommandations", label: "Recommandations IA", icon: AutoAwesomeIcon },
  { to: "/tarifs", label: "Tarifs 2026", icon: ReceiptLongIcon },
  { to: "/import", label: "Import CSV", icon: UploadIcon },
];

export default function Sidebar() {
  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        p: 2,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.2} sx={{ px: 1, mb: 3 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            background: "linear-gradient(135deg,#2563eb,#10b981)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
          }}
        >
          <LocalShippingIcon fontSize="small" />
        </Box>
        <Box>
          <Typography fontWeight={700} fontSize={16} lineHeight={1.1}>
            Transport
          </Typography>
          <Typography fontSize={12} color="text.secondary">
            Cost Analyzer
          </Typography>
        </Box>
      </Stack>

      <List dense sx={{ flex: 1 }}>
        {items.map(({ to, label, icon: Icon }) => (
          <ListItemButton
            key={to}
            component={NavLink}
            to={to}
            end={to === "/"}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              color: "text.secondary",
              "&.active": {
                background: (t) =>
                  t.palette.mode === "light"
                    ? "rgba(37,99,235,0.10)"
                    : "rgba(37,99,235,0.20)",
                color: "primary.main",
                "& .MuiListItemIcon-root": { color: "primary.main" },
              },
              "&:hover": {
                background: (t) =>
                  t.palette.mode === "light"
                    ? "rgba(15,23,42,0.04)"
                    : "rgba(255,255,255,0.05)",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={label}
              primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }}
            />
          </ListItemButton>
        ))}
      </List>

      <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>
        v1.0 · Transport Analyzer
      </Typography>
    </Box>
  );
}
