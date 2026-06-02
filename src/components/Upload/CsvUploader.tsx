import { useCallback, useState } from "react";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import UploadIcon from "@mui/icons-material/CloudUpload";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { parseInvoiceCsv, previewCsv } from "@/services/csvParser";
import { useData } from "@/context/DataContext";
import { useNavigate } from "react-router-dom";

export default function CsvUploader() {
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string[][] | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { parseResult, setParseResult } = useData();
  const navigate = useNavigate();

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const rows = await previewCsv(file, 8);
      setPreview(rows);
      setPreviewFile(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de lecture");
    } finally {
      setBusy(false);
    }
  }, []);

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) await handleFile(file);
    },
    [handleFile],
  );

  const onInput = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) await handleFile(file);
    },
    [handleFile],
  );

  const confirmImport = useCallback(async () => {
    if (!previewFile) return;
    setBusy(true);
    setError(null);
    try {
      const result = await parseInvoiceCsv(previewFile);
      setParseResult(result);
      setTimeout(() => navigate("/"), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de parsing");
    } finally {
      setBusy(false);
    }
  }, [previewFile, setParseResult, navigate]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" fontWeight={700}>
          Import CSV
        </Typography>
        <Typography color="text.secondary">
          Glissez votre fichier de facturation transport, ou cliquez pour le
          sélectionner. Le format attendu : séparateur <code>;</code>, encodage
          Latin-1 / Windows-1252.
        </Typography>
      </Box>

      <Paper
        variant="outlined"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        sx={{
          p: 6,
          textAlign: "center",
          borderStyle: "dashed",
          borderWidth: 2,
          borderColor: dragOver ? "primary.main" : "divider",
          background: (t) =>
            dragOver
              ? t.palette.mode === "light"
                ? "rgba(37,99,235,0.05)"
                : "rgba(37,99,235,0.10)"
              : "transparent",
          transition: "all 200ms ease",
          cursor: "pointer",
        }}
      >
        <input
          id="csv-input"
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={onInput}
        />
        <label htmlFor="csv-input" style={{ cursor: "pointer" }}>
          <Stack spacing={2} alignItems="center">
            <Box
              sx={{
                width: 80,
                height: 80,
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
              <UploadIcon fontSize="large" />
            </Box>
            <Typography variant="h6">
              Glissez-déposez un fichier CSV ici
            </Typography>
            <Typography color="text.secondary">
              ou cliquez pour parcourir vos fichiers
            </Typography>
            <Button variant="outlined" component="span">
              Choisir un fichier
            </Button>
          </Stack>
        </label>
      </Paper>

      {busy && <LinearProgress />}

      {error && (
        <Alert severity="error">
          <AlertTitle>Erreur</AlertTitle>
          {error}
        </Alert>
      )}

      {preview && previewFile && (
        <Card>
          <CardContent>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ sm: "center" }}
              spacing={2}
              mb={2}
            >
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  Prévisualisation
                </Typography>
                <Typography color="text.secondary" fontSize={14}>
                  {previewFile.name} ·{" "}
                  {(previewFile.size / 1024).toFixed(0)} Ko ·{" "}
                  {preview[0]?.length ?? 0} colonnes détectées
                </Typography>
              </Box>
              <Button
                variant="contained"
                onClick={confirmImport}
                disabled={busy}
                startIcon={
                  busy ? <CircularProgress size={16} /> : <CheckCircleIcon />
                }
              >
                {busy ? "Analyse en cours…" : "Confirmer l'import"}
              </Button>
            </Stack>

            <TableContainer
              component={Paper}
              variant="outlined"
              sx={{ maxHeight: 360 }}
            >
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    {preview[0]?.map((h, i) => (
                      <TableCell key={i} sx={{ whiteSpace: "nowrap" }}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {preview.slice(1).map((row, ri) => (
                    <TableRow key={ri} hover>
                      {row.map((c, ci) => (
                        <TableCell
                          key={ci}
                          sx={{
                            whiteSpace: "nowrap",
                            maxWidth: 220,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {c}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {parseResult && !preview && (
        <Alert severity="success">
          <AlertTitle>Données chargées</AlertTitle>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Chip
              label={`${parseResult.parsedShipments.toLocaleString("fr-FR")} expéditions`}
              size="small"
            />
            <Chip
              label={`${parseResult.metaLines.length} lignes meta`}
              size="small"
            />
            <Chip label={parseResult.fileName} size="small" />
            <Button
              size="small"
              variant="text"
              onClick={() => navigate("/")}
              sx={{ ml: 1 }}
            >
              Voir le dashboard →
            </Button>
          </Stack>
        </Alert>
      )}
    </Stack>
  );
}
