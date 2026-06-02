import { useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import LoginIcon from "@mui/icons-material/Login";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const ok = await login(username, password);
      if (!ok) setError("Identifiants invalides");
    } catch {
      setError("Une erreur est survenue");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: (t) =>
          t.palette.mode === "light"
            ? "linear-gradient(135deg, #f5f7fb 0%, #e0e7ff 100%)"
            : "linear-gradient(135deg, #0b1220 0%, #1e1b4b 100%)",
        p: 2,
      }}
    >
      <Card sx={{ maxWidth: 420, width: "100%" }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack alignItems="center" spacing={1} mb={3}>
            <Box
              sx={{
                width: 60,
                height: 60,
                borderRadius: 3,
                background: "linear-gradient(135deg,#2563eb,#10b981)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 8px 24px rgba(37,99,235,0.30)",
              }}
            >
              <LocalShippingIcon fontSize="large" />
            </Box>
            <Typography variant="h5" fontWeight={700} textAlign="center">
              Transport Analyzer
            </Typography>
            <Typography color="text.secondary" textAlign="center" fontSize={14}>
              Pilotage des coûts logistiques
            </Typography>
          </Stack>

          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              <TextField
                label="Identifiant"
                fullWidth
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={busy}
              />
              <TextField
                label="Mot de passe"
                type={showPwd ? "text" : "password"}
                fullWidth
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPwd((v) => !v)}
                        edge="end"
                      >
                        {showPwd ? (
                          <VisibilityOffIcon fontSize="small" />
                        ) : (
                          <VisibilityIcon fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              {error && <Alert severity="error">{error}</Alert>}
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={busy || !username || !password}
                startIcon={
                  busy ? <CircularProgress size={18} /> : <LoginIcon />
                }
              >
                {busy ? "Connexion…" : "Se connecter"}
              </Button>
            </Stack>
          </form>

          <Typography
            variant="caption"
            color="text.secondary"
            textAlign="center"
            display="block"
            mt={3}
          >
            v1.0 · Accès réservé
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
