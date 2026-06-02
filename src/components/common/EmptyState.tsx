import { Box, Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import UploadIcon from "@mui/icons-material/CloudUpload";
import type { ReactNode } from "react";

interface Props {
  title: string;
  description: string;
  icon?: ReactNode;
  ctaTo?: string;
  ctaLabel?: string;
}

export default function EmptyState({
  title,
  description,
  icon,
  ctaTo = "/import",
  ctaLabel = "Importer un CSV",
}: Props) {
  return (
    <Box
      sx={{
        textAlign: "center",
        py: 10,
        border: (t) => `1px dashed ${t.palette.divider}`,
        borderRadius: 3,
      }}
    >
      <Stack spacing={2} alignItems="center">
        <Box
          sx={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: (t) =>
              t.palette.mode === "light"
                ? "rgba(37,99,235,0.10)"
                : "rgba(37,99,235,0.20)",
            color: "primary.main",
          }}
        >
          {icon ?? <UploadIcon />}
        </Box>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
          {description}
        </Typography>
        {ctaTo && (
          <Button
            component={RouterLink}
            to={ctaTo}
            variant="contained"
            startIcon={<UploadIcon />}
          >
            {ctaLabel}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
