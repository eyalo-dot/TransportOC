import {
  Box,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import EuroIcon from "@mui/icons-material/Euro";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import NightlightIcon from "@mui/icons-material/Nightlight";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import SavingsIcon from "@mui/icons-material/Savings";
import ScaleIcon from "@mui/icons-material/Scale";
import WarningIcon from "@mui/icons-material/ReportProblem";
import PercentIcon from "@mui/icons-material/Percent";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import { useData } from "@/context/DataContext";
import GlobalFilters from "@/components/Filters/GlobalFilters";
import KpiCard from "@/components/Dashboard/KpiCard";
import DashboardCharts from "@/components/Dashboard/DashboardCharts";
import EmptyState from "@/components/common/EmptyState";
import { eur, eurFmt, fmtDate, numFmt, pctFmt } from "@/utils/format";
import { Button } from "@mui/material";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { exportDashboardPdf } from "@/services/exporter";

export default function DashboardPage() {
  const { parseResult, kpis, filteredKpis, anomalies, savings } = useData();

  if (!parseResult || !kpis || !filteredKpis) {
    return (
      <EmptyState
        title="Aucune donnée à analyser"
        description="Importez votre fichier CSV de facturation transport pour commencer l'analyse."
      />
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          spacing={1}
          alignItems={{ sm: "center" }}
        >
          <Box>
            <Typography variant="h4" fontWeight={700}>
              Dashboard
            </Typography>
            <Typography color="text.secondary">
              Vue globale · {fmtDate(kpis.dateRangeStart)} →{" "}
              {fmtDate(kpis.dateRangeEnd)}
            </Typography>
          </Box>
          <Button
            startIcon={<PictureAsPdfIcon />}
            variant="outlined"
            onClick={() =>
              exportDashboardPdf(
                filteredKpis,
                anomalies.slice(0, 30),
                savings.slice(0, 30),
              )
            }
          >
            Rapport PDF
          </Button>
        </Stack>
      </Box>

      <GlobalFilters />

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(4, 1fr)",
          },
        }}
      >
        <KpiCard
          label="Coût total transport"
          value={eur(filteredKpis.totalCost)}
          icon={<EuroIcon />}
          hint={`${numFmt.format(filteredKpis.totalShipments)} expéditions`}
        />
        <KpiCard
          label="Coût NIGHT"
          value={eur(filteredKpis.nightCost)}
          icon={<NightlightIcon />}
          accent="info"
          hint={`${numFmt.format(filteredKpis.nightShipments)} exp. NIGHT`}
        />
        <KpiCard
          label="Coût JOUR"
          value={eur(filteredKpis.jourCost)}
          icon={<WbSunnyIcon />}
          accent="warning"
          hint={`${numFmt.format(filteredKpis.jourShipments)} exp. JOUR`}
        />
        <KpiCard
          label="% NIGHT"
          value={pctFmt(filteredKpis.pctNight)}
          icon={<PercentIcon />}
          accent={filteredKpis.pctNight > 35 ? "error" : "primary"}
          hint="cible ≤ 25 %"
        />
        <KpiCard
          label="Coût suppléments"
          value={eur(filteredKpis.supplementCost)}
          icon={<LocalOfferIcon />}
          accent="warning"
          hint={`${numFmt.format(filteredKpis.supplementCount)} suppléments`}
        />
        <KpiCard
          label="Coût moyen / kg"
          value={eurFmt.format(filteredKpis.avgCostPerKg)}
          icon={<ScaleIcon />}
          accent="info"
          hint={`Poids total ${numFmt.format(filteredKpis.totalWeight)} kg`}
        />
        <KpiCard
          label="Doublons JOUR + NIGHT"
          value={numFmt.format(filteredKpis.doubleShipmentDays)}
          icon={<WarningIcon />}
          accent="error"
          hint="couples client/jour"
        />
        <KpiCard
          label="Économies potentielles"
          value={eur(filteredKpis.potentialSavings)}
          icon={<SavingsIcon />}
          accent="success"
          hint="sur la période analysée"
        />
      </Box>

      <DashboardCharts />

      <Card>
        <CardContent>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={2}
          >
            <Typography variant="h6" fontWeight={700}>
              Top 10 clients par coût
            </Typography>
            <Chip
              size="small"
              icon={<LocalShippingIcon />}
              label={`${numFmt.format(filteredKpis.uniqueClients)} clients`}
            />
          </Stack>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Client</TableCell>
                  <TableCell align="right">Expéditions</TableCell>
                  <TableCell align="right">Coût total</TableCell>
                  <TableCell align="right">Coût moyen</TableCell>
                  <TableCell align="right">% NIGHT</TableCell>
                  <TableCell align="right">Économies estimées</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredKpis.topClients.map((c) => {
                  const pctNight = c.shipments
                    ? (c.nightShipments / c.shipments) * 100
                    : 0;
                  const potential =
                    c.nightCost > 0 && c.jourCost > 0
                      ? Math.min(c.nightCost, c.jourCost) * 0.25
                      : 0;
                  return (
                    <TableRow key={c.client} hover>
                      <TableCell>
                        <Typography fontWeight={500}>{c.client}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        {numFmt.format(c.shipments)}
                      </TableCell>
                      <TableCell align="right">{eur(c.totalCost)}</TableCell>
                      <TableCell align="right">
                        {eurFmt.format(c.avgCostPerShipment)}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          size="small"
                          label={`${pctNight.toFixed(0)} %`}
                          color={
                            pctNight > 50
                              ? "error"
                              : pctNight > 30
                                ? "warning"
                                : "default"
                          }
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Typography color="success.main" fontWeight={600}>
                          {eur(potential)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
