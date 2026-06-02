import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { useData } from "@/context/DataContext";
import EmptyState from "@/components/common/EmptyState";
import { eur, numFmt } from "@/utils/format";
import { exportAnomaliesExcel } from "@/services/exporter";
import type { AnomalySeverity } from "@/types";

const SEVERITY_COLOR: Record<
  AnomalySeverity,
  "error" | "warning" | "info"
> = {
  critical: "error",
  warning: "warning",
  info: "info",
};

const TYPE_LABEL: Record<string, string> = {
  PRIX_KG_ELEVE: "Prix/kg élevé",
  PETIT_COLIS_CHER: "Petit colis cher",
  NIGHT_COUTEUX: "NIGHT coûteux",
  EXCENTRE: "Zone EXCENTRE",
  SUPPLEMENT_FREQUENT: "Suppléments fréquents",
  DOUBLON_JOUR_NIGHT: "Doublon J+N",
};

export default function AnomaliesPage() {
  const { anomalies, parseResult } = useData();
  const [type, setType] = useState<string>("ALL");
  const [severity, setSeverity] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const filtered = useMemo(() => {
    return anomalies.filter((a) => {
      if (type !== "ALL" && a.type !== type) return false;
      if (severity !== "ALL" && a.severity !== severity) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !a.shipment.destinataire.toLowerCase().includes(q) &&
          !a.shipment.codeBarre.toLowerCase().includes(q) &&
          !a.label.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [anomalies, type, severity, search]);

  const paged = filtered.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const summary = useMemo(() => {
    const acc = { critical: 0, warning: 0, info: 0 };
    for (const a of anomalies) acc[a.severity] += 1;
    return acc;
  }, [anomalies]);

  if (!parseResult) {
    return (
      <EmptyState
        title="Aucune anomalie à analyser"
        description="Importez votre CSV pour détecter automatiquement les anomalies."
      />
    );
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Anomalies
          </Typography>
          <Typography color="text.secondary">
            {numFmt.format(anomalies.length)} anomalies détectées
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Chip color="error" label={`Critiques: ${summary.critical}`} />
          <Chip color="warning" label={`Avertissements: ${summary.warning}`} />
          <Chip color="info" label={`Infos: ${summary.info}`} />
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => exportAnomaliesExcel(filtered)}
          >
            Export Excel
          </Button>
        </Stack>
      </Stack>

      <Card>
        <CardContent>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} mb={2}>
            <TextField
              size="small"
              placeholder="Recherche client, code-barre, libellé…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ flex: 1, minWidth: 200 }}
            />
            <Select
              size="small"
              value={type}
              onChange={(e) => setType(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="ALL">Tous les types</MenuItem>
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <MenuItem key={k} value={k}>
                  {v}
                </MenuItem>
              ))}
            </Select>
            <Select
              size="small"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="ALL">Toutes sévérités</MenuItem>
              <MenuItem value="critical">Critique</MenuItem>
              <MenuItem value="warning">Avertissement</MenuItem>
              <MenuItem value="info">Info</MenuItem>
            </Select>
          </Stack>

          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Sévérité</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Client</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell align="right">Poids</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.map((a) => (
                  <TableRow key={a.id} hover>
                    <TableCell>
                      <Chip
                        size="small"
                        label={a.severity}
                        color={SEVERITY_COLOR[a.severity]}
                      />
                    </TableCell>
                    <TableCell>{TYPE_LABEL[a.type] ?? a.type}</TableCell>
                    <TableCell>
                      <Typography fontWeight={500} fontSize={13}>
                        {a.shipment.destinataire}
                      </Typography>
                      <Typography color="text.secondary" fontSize={11}>
                        {a.shipment.codeBarre || a.shipment.reference}
                      </Typography>
                    </TableCell>
                    <TableCell>{a.shipment.dateStr}</TableCell>
                    <TableCell>{a.description}</TableCell>
                    <TableCell align="right">
                      {(a.shipment.poids * 1000).toFixed(0)} g
                    </TableCell>
                    <TableCell align="right">
                      {eur(a.shipment.total)}
                    </TableCell>
                  </TableRow>
                ))}
                {!paged.length && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        Aucune anomalie ne correspond aux filtres.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>

          <TablePagination
            component="div"
            count={filtered.length}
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
    </Stack>
  );
}
