import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Typography,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { useData } from "@/context/DataContext";
import GlobalFilters from "@/components/Filters/GlobalFilters";
import EmptyState from "@/components/common/EmptyState";
import { eur, eurFmt, numFmt } from "@/utils/format";
import { exportShipmentsCsv, exportShipmentsExcel } from "@/services/exporter";

type SortKey =
  | "dateStr"
  | "destinataire"
  | "prestation"
  | "poids"
  | "prix"
  | "total";

export default function ShipmentsPage() {
  const { filteredShipments, anomaliesById, parseResult } = useData();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [sortKey, setSortKey] = useState<SortKey>("dateStr");
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    const copy = [...filteredShipments];
    copy.sort((a, b) => {
      const A = a[sortKey];
      const B = b[sortKey];
      if (typeof A === "number" && typeof B === "number") {
        return sortAsc ? A - B : B - A;
      }
      const sA = String(A ?? "");
      const sB = String(B ?? "");
      return sortAsc ? sA.localeCompare(sB) : sB.localeCompare(sA);
    });
    return copy;
  }, [filteredShipments, sortKey, sortAsc]);

  const paged = sorted.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  if (!parseResult) {
    return (
      <EmptyState
        title="Aucune expédition à afficher"
        description="Importez votre CSV pour explorer le détail des expéditions."
      />
    );
  }

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortAsc((v) => !v);
    else {
      setSortKey(k);
      setSortAsc(true);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Expéditions
          </Typography>
          <Typography color="text.secondary">
            {numFmt.format(filteredShipments.length)} expéditions affichées
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => exportShipmentsCsv(filteredShipments)}
          >
            CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={() => exportShipmentsExcel(filteredShipments)}
          >
            Excel
          </Button>
        </Stack>
      </Stack>

      <GlobalFilters />

      <Card>
        <CardContent>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <SortCell active={sortKey === "dateStr"} asc={sortAsc} onClick={() => onSort("dateStr")}>
                    Date
                  </SortCell>
                  <SortCell active={sortKey === "prestation"} asc={sortAsc} onClick={() => onSort("prestation")}>
                    Prestation
                  </SortCell>
                  <TableCell>Service</TableCell>
                  <SortCell active={sortKey === "destinataire"} asc={sortAsc} onClick={() => onSort("destinataire")}>
                    Destinataire
                  </SortCell>
                  <TableCell>Pays</TableCell>
                  <TableCell>Zone</TableCell>
                  <SortCell active={sortKey === "poids"} asc={sortAsc} onClick={() => onSort("poids")} align="right">
                    Poids
                  </SortCell>
                  <SortCell active={sortKey === "prix"} asc={sortAsc} onClick={() => onSort("prix")} align="right">
                    Prix
                  </SortCell>
                  <TableCell align="right">Suppl.</TableCell>
                  <SortCell active={sortKey === "total"} asc={sortAsc} onClick={() => onSort("total")} align="right">
                    Total
                  </SortCell>
                  <TableCell>Anomalies</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.map((s) => {
                  const anos = anomaliesById.get(s.id) ?? [];
                  return (
                    <TableRow key={s.id} hover>
                      <TableCell>{s.dateStr}</TableCell>
                      <TableCell>
                        <Typography fontSize={12.5}>{s.prestation}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={s.service}
                          color={
                            s.service === "NIGHT"
                              ? "secondary"
                              : s.service === "JOUR"
                                ? "primary"
                                : "default"
                          }
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography fontSize={12.5} fontWeight={500}>
                          {s.destinataire}
                        </Typography>
                        <Typography fontSize={10.5} color="text.secondary">
                          {s.cpDestinataire} {s.villeDestinataire}
                        </Typography>
                      </TableCell>
                      <TableCell>{s.paysDestinataire}</TableCell>
                      <TableCell>
                        <Typography fontSize={11.5}>{s.zone || "—"}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        {(s.poids * 1000).toFixed(0)} g
                      </TableCell>
                      <TableCell align="right">
                        {eurFmt.format(s.prix)}
                      </TableCell>
                      <TableCell align="right">
                        {s.supplementLabel ? (
                          <Chip
                            size="small"
                            label={s.supplementLabel}
                            variant="outlined"
                            color="primary"
                          />
                        ) : s.supplement > 0 ? (
                          eurFmt.format(s.supplement)
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Typography fontWeight={600}>{eur(s.total)}</Typography>
                      </TableCell>
                      <TableCell>
                        {anos.length ? (
                          <Stack direction="row" spacing={0.5}>
                            {anos.slice(0, 2).map((a) => (
                              <Chip
                                key={a.id}
                                size="small"
                                label={a.label}
                                color={
                                  a.severity === "critical"
                                    ? "error"
                                    : a.severity === "warning"
                                      ? "warning"
                                      : "info"
                                }
                                variant="outlined"
                              />
                            ))}
                            {anos.length > 2 && (
                              <Chip
                                size="small"
                                label={`+${anos.length - 2}`}
                                variant="outlined"
                              />
                            )}
                          </Stack>
                        ) : (
                          <Typography color="text.secondary" fontSize={11}>
                            —
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!paged.length && (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        Aucune expédition ne correspond aux filtres.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
          <TablePagination
            component="div"
            count={sorted.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[25, 50, 100, 250]}
            labelRowsPerPage="Lignes par page"
          />
        </CardContent>
      </Card>
    </Stack>
  );
}

function SortCell(props: {
  active: boolean;
  asc: boolean;
  onClick: () => void;
  align?: "right" | "left";
  children: React.ReactNode;
}) {
  return (
    <TableCell align={props.align}>
      <TableSortLabel
        active={props.active}
        direction={props.asc ? "asc" : "desc"}
        onClick={props.onClick}
      >
        {props.children}
      </TableSortLabel>
    </TableCell>
  );
}

