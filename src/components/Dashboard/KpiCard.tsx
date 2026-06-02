import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface Props {
  label: string;
  value: string;
  icon: ReactNode;
  hint?: string;
  trend?: { value: string; positive?: boolean };
  accent?: "primary" | "success" | "warning" | "error" | "info";
}

const ACCENT: Record<NonNullable<Props["accent"]>, string> = {
  primary: "#2563eb",
  success: "#10b981",
  warning: "#f59e0b",
  error: "#ef4444",
  info: "#0ea5e9",
};

export default function KpiCard({
  label,
  value,
  icon,
  hint,
  trend,
  accent = "primary",
}: Props) {
  const color = ACCENT[accent];
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack direction="row" alignItems="flex-start" spacing={1.5}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(135deg, ${color}33, ${color}11)`,
              color,
            }}
          >
            {icon}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography color="text.secondary" fontSize={12.5} fontWeight={500}>
              {label}
            </Typography>
            <Typography fontSize={22} fontWeight={700} sx={{ lineHeight: 1.1, mt: 0.5 }}>
              {value}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" mt={0.6}>
              {trend && (
                <Typography
                  fontSize={11.5}
                  fontWeight={600}
                  sx={{
                    color: trend.positive ? "success.main" : "error.main",
                  }}
                >
                  {trend.value}
                </Typography>
              )}
              {hint && (
                <Typography fontSize={11.5} color="text.secondary">
                  {hint}
                </Typography>
              )}
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
