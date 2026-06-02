import {
  Box,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import NightlightIcon from "@mui/icons-material/Nightlight";
import GroupsIcon from "@mui/icons-material/Groups";
import WarningIcon from "@mui/icons-material/ReportProblem";
import EqualizerIcon from "@mui/icons-material/Equalizer";
import { useData } from "@/context/DataContext";
import EmptyState from "@/components/common/EmptyState";
import { eur, numFmt } from "@/utils/format";
import type { Recommendation } from "@/types";

const CATEGORY_ICON: Record<Recommendation["category"], JSX.Element> = {
  NIGHT_ABUSE: <NightlightIcon />,
  CONSOLIDATION: <GroupsIcon />,
  ANOMALY: <WarningIcon />,
  BENCHMARK: <EqualizerIcon />,
  GENERAL: <TrendingUpIcon />,
};

const CATEGORY_COLOR: Record<
  Recommendation["category"],
  "primary" | "warning" | "error" | "info" | "success"
> = {
  NIGHT_ABUSE: "warning",
  CONSOLIDATION: "primary",
  ANOMALY: "error",
  BENCHMARK: "info",
  GENERAL: "success",
};

const CATEGORY_LABEL: Record<Recommendation["category"], string> = {
  NIGHT_ABUSE: "Abus NIGHT",
  CONSOLIDATION: "Consolidation",
  ANOMALY: "Anomalie",
  BENCHMARK: "Benchmark",
  GENERAL: "Global",
};

export default function RecommendationsPage() {
  const { recommendations, parseResult } = useData();

  if (!parseResult) {
    return (
      <EmptyState
        title="Recommandations IA"
        description="Importez votre CSV pour obtenir des recommandations automatiques d'optimisation."
      />
    );
  }

  const totalYearly = recommendations.reduce(
    (s, x) => s + x.estimatedYearlySaving,
    0,
  );

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1}>
            <AutoAwesomeIcon color="primary" />
            <Typography variant="h4" fontWeight={700}>
              Recommandations IA
            </Typography>
          </Stack>
          <Typography color="text.secondary">
            {numFmt.format(recommendations.length)} recommandations générées
            automatiquement
          </Typography>
        </Box>
        <Card sx={{ minWidth: 220 }}>
          <CardContent sx={{ py: "16px !important" }}>
            <Typography color="text.secondary" fontSize={12}>
              Économies projetées / an
            </Typography>
            <Typography variant="h5" fontWeight={700} color="success.main">
              {eur(totalYearly)}
            </Typography>
          </CardContent>
        </Card>
      </Stack>

      {recommendations.length === 0 ? (
        <Card>
          <CardContent sx={{ py: 6, textAlign: "center" }}>
            <Typography color="text.secondary">
              Aucune recommandation pour l'instant. Le portefeuille semble déjà
              optimisé.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {recommendations.map((r) => (
            <Card key={r.id}>
              <CardContent>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                  alignItems={{ sm: "flex-start" }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: (t) =>
                        t.palette.mode === "light"
                          ? `${t.palette[CATEGORY_COLOR[r.category]].main}15`
                          : `${t.palette[CATEGORY_COLOR[r.category]].main}30`,
                      color: `${CATEGORY_COLOR[r.category]}.main`,
                    }}
                  >
                    {CATEGORY_ICON[r.category]}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      alignItems={{ sm: "center" }}
                      justifyContent="space-between"
                      mb={1}
                    >
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="h6" fontWeight={700}>
                          {r.title}
                        </Typography>
                        <Chip
                          size="small"
                          label={CATEGORY_LABEL[r.category]}
                          color={CATEGORY_COLOR[r.category]}
                          variant="outlined"
                        />
                      </Stack>
                      {r.estimatedYearlySaving > 0 && (
                        <Chip
                          color="success"
                          label={`${eur(r.estimatedYearlySaving)} / an`}
                          variant="filled"
                          sx={{ fontWeight: 700 }}
                        />
                      )}
                    </Stack>
                    <Typography color="text.secondary" mb={1}>
                      {r.insight}
                    </Typography>
                    <Typography fontWeight={500} fontSize={14}>
                      → {r.action}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
