import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import DownloadIcon from "@mui/icons-material/Download";
import SavingsIcon from "@mui/icons-material/Savings";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { useData } from "@/context/DataContext";
import EmptyState from "@/components/common/EmptyState";
import KpiCard from "@/components/Dashboard/KpiCard";
import { eur, numFmt } from "@/utils/format";
import { exportSavingsExcel } from "@/services/exporter";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@mui/material/styles";

export default function SavingsPage() {
  const { savings, duplicates, parseResult } = useData();
  const theme = useTheme();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const totals = useMemo(() => {
    let totalSaving = 0;
    let monthly = 0;
    let yearly = 0;
    let portfolioCost = 0;
    for (const s of savings) {
      totalSaving += s.estimatedSaving;
      monthly += s.monthlyProjection;
      yearly += s.yearlyProjection;
    }
    if (parseResult) {
      for (const s of parseResult.shipments) portfolioCost += s.total;
    }
    return { totalSaving, monthly, yearly, portfolioCost };
  }, [savings, parseResult]);

  const topClients = useMemo(
    () =>
      [...savings]
        .sort((a, b) => b.yearlyProjection - a.yearlyProjection)
        .slice(0, 10)
        .map((s) => ({ client: s.client, yearly: s.yearlyProjection })),
    [savings],
  );

  const pagedSavings = useMemo(
    () => savings.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [savings, page, rowsPerPage],
  );

  if (!parseResult) {
    return (
      <EmptyState
        title="Pas d'opportunités d'économies"
        description="Importez votre CSV pour découvrir les opportunités de réduction des coûts."
      />
    );
  }

  const { totalSaving, monthly, yearly, portfolioCost } = totals;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Moteur d'économies
          </Typography>
          <Typography color="text.secondary">
            {numFmt.format(savings.length)} opportunités identifiées ·{" "}
            {numFmt.format(duplicates.length)} doublons JOUR+NIGHT détectés
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="success"
          startIcon={<DownloadIcon />}
          onClick={() => exportSavingsExcel(savings, duplicates)}
        >
          Export Excel
        </Button>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3, 1fr)",
          },
        }}
      >
        <KpiCard
          label="Économie sur la période"
          value={eur(totalSaving)}
          icon={<SavingsIcon />}
          accent="success"
        />
        <KpiCard
          label="Projection mensuelle"
          value={eur(monthly)}
          icon={<CalendarMonthIcon />}
          accent="primary"
        />
        <KpiCard
          label="Projection annuelle"
          value={eur(yearly)}
          icon={<TrendingUpIcon />}
          accent="success"
        />
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={1}>
            Top 10 clients — économie annuelle projetée
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topClients} layout="vertical">
              <CartesianGrid stroke={theme.palette.divider} horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
                tickFormatter={(v) => eur(v)}
              />
              <YAxis
                type="category"
                dataKey="client"
                width={180}
                tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              />
              <Tooltip
                formatter={(v: number) => eur(v)}
                contentStyle={{
                  background: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="yearly" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Opportunités identifiées
          </Typography>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Client</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Exp.</TableCell>
                  <TableCell align="right">Coût actuel</TableCell>
                  <TableCell align="right">Économie période</TableCell>
                  <TableCell align="right">/ mois</TableCell>
                  <TableCell align="right">/ an</TableCell>
                  <TableCell>Confiance</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pagedSavings.map((s) => (
                  <TableRow key={s.id} hover>
                    <TableCell>
                      <Typography fontWeight={500} fontSize={13}>
                        {s.client}
                      </Typography>
                      <Typography color="text.secondary" fontSize={11}>
                        {s.description}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={s.label}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {numFmt.format(s.affectedShipments)}
                    </TableCell>
                    <TableCell align="right">{eur(s.currentCost)}</TableCell>
                    <TableCell align="right">
                      <Typography color="success.main" fontWeight={600}>
                        {eur(s.estimatedSaving)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      {eur(s.monthlyProjection)}
                    </TableCell>
                    <TableCell align="right">
                      <Typography fontWeight={700} color="success.main">
                        {eur(s.yearlyProjection)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={s.confidence}
                        color={
                          s.confidence === "high"
                            ? "success"
                            : s.confidence === "medium"
                              ? "primary"
                              : "default"
                        }
                        variant="filled"
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {!savings.length && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        Aucune opportunité détectée.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
          <TablePagination
            component="div"
            count={savings.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50, 100]}
            labelRowsPerPage="Lignes par page"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Conversion : économie sur dépense totale
          </Typography>
          <LinearProgress
            variant="determinate"
            value={Math.min(
              100,
              (totalSaving / Math.max(1, portfolioCost)) * 100,
            )}
            sx={{ height: 12, borderRadius: 6 }}
          />
          <Typography variant="caption" color="text.secondary" mt={1} display="block">
            {((totalSaving / Math.max(1, portfolioCost)) * 100).toFixed(1)} %
            d'économies potentielles sur la dépense par expédition de la période.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
