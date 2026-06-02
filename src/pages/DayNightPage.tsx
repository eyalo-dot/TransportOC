import { useMemo, useState } from "react";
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
  TextField,
  Typography,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { useData } from "@/context/DataContext";
import EmptyState from "@/components/common/EmptyState";
import { eur, numFmt } from "@/utils/format";
import { exportSavingsExcel } from "@/services/exporter";

export default function DayNightPage() {
  const { duplicates, savings, parseResult } = useData();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const filtered = useMemo(() => {
    if (!search) return duplicates;
    const q = search.toLowerCase();
    return duplicates.filter(
      (d) =>
        d.client.toLowerCase().includes(q) || d.date.toLowerCase().includes(q),
    );
  }, [duplicates, search]);

  const paged = filtered.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  if (!parseResult) {
    return (
      <EmptyState
        title="Analyse JOUR + NIGHT"
        description="Importez votre CSV pour détecter les doublons JOUR + NIGHT."
      />
    );
  }

  const totalSaving = filtered.reduce((s, x) => s + x.potentialSavings, 0);

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            JOUR + NIGHT — Doublons
          </Typography>
          <Typography color="text.secondary">
            {numFmt.format(filtered.length)} couples client / jour avec
            commandes JOUR et NIGHT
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

      <Card>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
            <Box sx={{ flex: 1 }}>
              <Typography color="text.secondary" fontSize={12}>
                Économie totale estimée
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main">
                {eur(totalSaving)}
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography color="text.secondary" fontSize={12}>
                Couples détectés
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {numFmt.format(filtered.length)}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mb={2}>
            <TextField
              size="small"
              placeholder="Filtrer client ou date"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: 250 }}
            />
          </Stack>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Client</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Exp. JOUR</TableCell>
                  <TableCell align="right">Exp. NIGHT</TableCell>
                  <TableCell align="right">Coût JOUR</TableCell>
                  <TableCell align="right">Coût NIGHT</TableCell>
                  <TableCell align="right">Coût total</TableCell>
                  <TableCell align="right">Économie estimée</TableCell>
                  <TableCell>Score</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.map((d) => (
                  <TableRow key={`${d.client}-${d.date}`} hover>
                    <TableCell>
                      <Typography fontWeight={500} fontSize={13}>
                        {d.client}
                      </Typography>
                    </TableCell>
                    <TableCell>{d.date}</TableCell>
                    <TableCell align="right">{d.jourShipments}</TableCell>
                    <TableCell align="right">{d.nightShipments}</TableCell>
                    <TableCell align="right">{eur(d.jourCost)}</TableCell>
                    <TableCell align="right">{eur(d.nightCost)}</TableCell>
                    <TableCell align="right">
                      <Typography fontWeight={600}>
                        {eur(d.totalCost)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography color="success.main" fontWeight={700}>
                        {eur(d.potentialSavings)}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ minWidth: 120 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <LinearProgress
                          variant="determinate"
                          value={d.optimizationScore}
                          sx={{
                            flex: 1,
                            height: 6,
                            borderRadius: 4,
                          }}
                          color={
                            d.optimizationScore > 70
                              ? "success"
                              : d.optimizationScore > 40
                                ? "primary"
                                : "warning"
                          }
                        />
                        <Chip
                          size="small"
                          label={`${d.optimizationScore}`}
                          sx={{ minWidth: 38 }}
                        />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {!paged.length && (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        Aucun doublon JOUR + NIGHT ne correspond à la recherche.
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
