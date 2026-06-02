import { useEffect, useState } from "react";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import RestoreIcon from "@mui/icons-material/Restore";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import {
  DEFAULT_SUPPLEMENT_CODES,
  DEFAULT_TARIFFS,
  getCurrentSupplements,
  getCurrentTariffs,
  hasCustomTariffs,
  resetTariffOverrides,
  saveTariffOverrides,
  type PrestationKey,
  type TariffRule,
} from "@/services/tariffs";

const PRESTATION_KEYS = Object.keys(DEFAULT_TARIFFS) as PrestationKey[];

export default function TariffsPage() {
  const [tariffs, setTariffs] = useState<Record<PrestationKey, TariffRule>>(
    () => getCurrentTariffs(),
  );
  const [supplements, setSupplements] = useState<Record<string, number>>(() =>
    getCurrentSupplements(),
  );
  const [hasCustom, setHasCustom] = useState(() => hasCustomTariffs());
  const [dirty, setDirty] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);

  const updateTariff = <K extends keyof TariffRule>(
    key: PrestationKey,
    field: K,
    value: TariffRule[K],
  ) => {
    setTariffs((t) => ({
      ...t,
      [key]: { ...t[key], [field]: value },
    }));
    setDirty(true);
  };

  const updateSupplement = (code: string, value: number) => {
    setSupplements((s) => ({ ...s, [code]: value }));
    setDirty(true);
  };

  const addSupplement = () => {
    const code = newCode.trim().toUpperCase();
    if (!code) return;
    if (code in supplements) return;
    const amount = parseFloat(newAmount.replace(",", "."));
    if (!Number.isFinite(amount)) return;
    setSupplements((s) => ({ ...s, [code]: amount }));
    setNewCode("");
    setNewAmount("");
    setDirty(true);
  };

  const removeSupplement = (code: string) => {
    setSupplements((s) => {
      const out = { ...s };
      delete out[code];
      return out;
    });
    setDirty(true);
  };

  const save = () => {
    saveTariffOverrides(tariffs, supplements);
    setHasCustom(true);
    setDirty(false);
    setSaved(true);
  };

  const reset = () => {
    resetTariffOverrides();
    setTariffs(getCurrentTariffs());
    setSupplements(getCurrentSupplements());
    setHasCustom(false);
    setDirty(false);
    setSaved(true);
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={2}
        alignItems={{ sm: "center" }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Grille tarifaire 2026
          </Typography>
          <Typography color="text.secondary">
            Référence pour la détection des surfacturations. Toute modification
            est sauvegardée localement dans ce navigateur.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {hasCustom && (
            <Chip
              size="small"
              color="warning"
              label="Tarifs personnalisés"
              variant="outlined"
            />
          )}
          <Button
            variant="outlined"
            startIcon={<RestoreIcon />}
            onClick={reset}
            color="warning"
          >
            Réinitialiser
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={save}
            disabled={!dirty}
          >
            Enregistrer
          </Button>
        </Stack>
      </Stack>

      {saved && (
        <Alert severity="success">
          <AlertTitle>Tarifs sauvegardés</AlertTitle>
          Recalcul des anomalies et économies à l'écran suivant.
        </Alert>
      )}

      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="center" mb={2}>
            <ReceiptLongIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Tarifs de base par prestation
            </Typography>
          </Stack>

          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Clé</TableCell>
                  <TableCell>Libellé</TableCell>
                  <TableCell align="right">1ère tranche (€)</TableCell>
                  <TableCell align="right">Poids inclus (kg)</TableCell>
                  <TableCell align="right">Kg sup (€/kg)</TableCell>
                  <TableCell align="right">Poids max (kg)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {PRESTATION_KEYS.map((k) => {
                  const t = tariffs[k];
                  return (
                    <TableRow key={k} hover>
                      <TableCell>
                        <Chip
                          size="small"
                          label={k}
                          variant="outlined"
                          sx={{ fontFamily: "monospace" }}
                        />
                      </TableCell>
                      <TableCell>{t.label}</TableCell>
                      <TableCell align="right" sx={{ width: 130 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ step: 0.01, min: 0 }}
                          value={t.firstTier}
                          onChange={(e) =>
                            updateTariff(k, "firstTier", +e.target.value)
                          }
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ width: 120 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ step: 0.5, min: 0 }}
                          value={t.firstTierMaxKg}
                          onChange={(e) =>
                            updateTariff(
                              k,
                              "firstTierMaxKg",
                              +e.target.value,
                            )
                          }
                          sx={{ width: 90 }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ width: 120 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ step: 0.01, min: 0 }}
                          value={t.extraKgRate}
                          onChange={(e) =>
                            updateTariff(k, "extraKgRate", +e.target.value)
                          }
                          sx={{ width: 90 }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ width: 120 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ step: 0.5, min: 0 }}
                          value={t.maxKg ?? ""}
                          placeholder="—"
                          onChange={(e) =>
                            updateTariff(
                              k,
                              "maxKg",
                              e.target.value === ""
                                ? undefined
                                : +e.target.value,
                            )
                          }
                          sx={{ width: 90 }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            mt={1}
            display="block"
          >
            <strong>Exemple de calcul</strong> : H12 + colis 5 kg → 4,16 +
            (5 - 3) × 0,61 = <strong>5,38 €</strong>. Avec supplément AVI : +
            0,18 €.
          </Typography>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ sm: "center" }}
            spacing={1}
            mb={2}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalOfferIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>
                Codes suppléments
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                placeholder="Code"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                sx={{ width: 100 }}
                inputProps={{ maxLength: 8 }}
              />
              <TextField
                size="small"
                placeholder="Montant"
                type="number"
                inputProps={{ step: 0.01, min: 0 }}
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                sx={{ width: 110 }}
              />
              <Button
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={addSupplement}
                disabled={!newCode.trim() || !newAmount}
              >
                Ajouter
              </Button>
            </Stack>
          </Stack>

          <Box sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell align="right">Montant (€)</TableCell>
                  <TableCell align="right">Référence 2026</TableCell>
                  <TableCell align="right" sx={{ width: 60 }}>
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(supplements)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([code, amount]) => {
                    const ref =
                      code in DEFAULT_SUPPLEMENT_CODES
                        ? DEFAULT_SUPPLEMENT_CODES[code]
                        : null;
                    const diff = ref !== null ? amount - ref : null;
                    return (
                      <TableRow key={code} hover>
                        <TableCell>
                          <Chip
                            size="small"
                            label={code}
                            sx={{ fontFamily: "monospace", fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <TextField
                            size="small"
                            type="number"
                            inputProps={{ step: 0.01, min: 0 }}
                            value={amount}
                            onChange={(e) =>
                              updateSupplement(code, +e.target.value)
                            }
                            sx={{ width: 110 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          {ref !== null ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="flex-end"
                            >
                              <Typography
                                fontSize={12.5}
                                color="text.secondary"
                              >
                                {ref.toFixed(2)} €
                              </Typography>
                              {diff !== null && Math.abs(diff) > 0.001 && (
                                <Chip
                                  size="small"
                                  label={`${diff > 0 ? "+" : ""}${diff.toFixed(2)}`}
                                  color={diff > 0 ? "warning" : "info"}
                                  variant="outlined"
                                />
                              )}
                            </Stack>
                          ) : (
                            <Typography
                              fontSize={11}
                              color="text.secondary"
                            >
                              ajouté
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Supprimer">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => removeSupplement(code)}
                                disabled={code in DEFAULT_SUPPLEMENT_CODES}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            mt={1}
            display="block"
          >
            Les codes sont cumulables : un libellé "AVI ER2" dans le CSV ={" "}
            <strong>AVI + ER2</strong>.
          </Typography>
        </CardContent>
      </Card>

      <Alert severity="info" variant="outlined">
        <AlertTitle>Comment ça marche</AlertTitle>
        Pour chaque expédition, le moteur calcule le <strong>prix attendu</strong>{" "}
        = tarif de base de la prestation + (poids excédentaire × kg sup) +{" "}
        Σ codes suppléments présents dans la colonne <code>Supplement</code>.
        Si le prix facturé dépasse ce prix attendu de plus de 5 %, une anomalie
        de surfacturation est levée.
      </Alert>
    </Stack>
  );
}
