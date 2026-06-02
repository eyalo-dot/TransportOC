import {
  Autocomplete,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useData } from "@/context/DataContext";
import type { ServiceType } from "@/types";

const SERVICES: ServiceType[] = ["JOUR", "NIGHT", "EXPORT", "IMPORT", "AUTRE"];

export default function GlobalFilters() {
  const {
    filters,
    patchFilters,
    resetFilters,
    availableClients,
    availableCountries,
    availablePrestations,
  } = useData();

  return (
    <Card>
      <CardContent>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          alignItems={{ md: "center" }}
          justifyContent="space-between"
          mb={2}
        >
          <Typography fontWeight={700}>Filtres</Typography>
          <Button
            startIcon={<RestartAltIcon />}
            size="small"
            onClick={resetFilters}
          >
            Réinitialiser
          </Button>
        </Stack>

        <Stack direction={{ xs: "column", md: "row" }} spacing={2} flexWrap="wrap" useFlexGap>
          <TextField
            size="small"
            placeholder="Recherche client, code-barre, référence…"
            value={filters.search}
            onChange={(e) => patchFilters({ search: e.target.value })}
            sx={{ flex: 1, minWidth: 240 }}
          />

          <Autocomplete
            multiple
            size="small"
            options={availableClients}
            value={filters.clients}
            onChange={(_, v) => patchFilters({ clients: v })}
            sx={{ minWidth: 220, flex: 1 }}
            renderInput={(p) => <TextField {...p} label="Clients" />}
            limitTags={2}
          />

          <Autocomplete
            multiple
            size="small"
            options={availableCountries}
            value={filters.countries}
            onChange={(_, v) => patchFilters({ countries: v })}
            sx={{ minWidth: 160 }}
            renderInput={(p) => <TextField {...p} label="Pays" />}
            limitTags={2}
          />

          <Autocomplete
            multiple
            size="small"
            options={availablePrestations}
            value={filters.prestations}
            onChange={(_, v) => patchFilters({ prestations: v })}
            sx={{ minWidth: 200 }}
            renderInput={(p) => <TextField {...p} label="Prestations" />}
            limitTags={2}
          />

          <Autocomplete
            multiple
            size="small"
            options={SERVICES}
            value={filters.services}
            onChange={(_, v) => patchFilters({ services: v })}
            sx={{ minWidth: 200 }}
            renderInput={(p) => <TextField {...p} label="Service" />}
            limitTags={3}
          />

          <TextField
            size="small"
            type="date"
            label="Du"
            InputLabelProps={{ shrink: true }}
            value={filters.dateFrom ? toInputDate(filters.dateFrom) : ""}
            onChange={(e) =>
              patchFilters({ dateFrom: parseInputDate(e.target.value) })
            }
            sx={{ width: 160 }}
          />
          <TextField
            size="small"
            type="date"
            label="Au"
            InputLabelProps={{ shrink: true }}
            value={filters.dateTo ? toInputDate(filters.dateTo) : ""}
            onChange={(e) =>
              patchFilters({ dateTo: parseInputDate(e.target.value) })
            }
            sx={{ width: 160 }}
          />

          <TextField
            size="small"
            type="number"
            label="Poids min (kg)"
            value={filters.minPoids ?? ""}
            onChange={(e) =>
              patchFilters({
                minPoids: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            sx={{ width: 130 }}
          />
          <TextField
            size="small"
            type="number"
            label="Poids max"
            value={filters.maxPoids ?? ""}
            onChange={(e) =>
              patchFilters({
                maxPoids: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            sx={{ width: 130 }}
          />

          <FormControlLabel
            sx={{ ml: 0 }}
            control={
              <Checkbox
                checked={filters.onlyAnomalies}
                onChange={(e) =>
                  patchFilters({ onlyAnomalies: e.target.checked })
                }
              />
            }
            label="Anomalies seulement"
          />
        </Stack>
      </CardContent>
    </Card>
  );
}

function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseInputDate(s: string): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
