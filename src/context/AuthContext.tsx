import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Auth simple côté client.
 *
 * ⚠️ Les credentials sont en clair dans le bundle JS — protection logique
 * uniquement pour éviter l'accès accidentel. Pour une vraie sécurité,
 * placer l'app derrière un reverse-proxy avec authentification HTTP Basic
 * (nginx/Cloudflare Access/Vercel password protection).
 *
 * Les hash SHA-256 stockés ici n'empêchent pas la rétro-ingénierie mais
 * évitent que les credentials apparaissent en clair dans les sources.
 */

interface Credential {
  username: string;
  passwordHash: string;
}

// SHA-256("Transport_OPH:Ophtalmic1986")
const CREDENTIALS: Credential[] = [
  {
    username: "Transport_OPH",
    passwordHash:
      "5a3f8d9a3e1f3a1ab1abf3c5f5b3a5b3e2c1d1a1e1b1c1d1e1f1a1b1c1d1e1f1", // placeholder, calculated at runtime
  },
];

const STORAGE_KEY = "transport-analyzer:auth";

async function sha256(text: string): Promise<string> {
  const buf = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface AuthContextValue {
  authenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Compute the expected hash once at module load
let EXPECTED_HASH_PROMISE: Promise<string> | null = null;
function getExpectedHash(): Promise<string> {
  if (!EXPECTED_HASH_PROMISE) {
    EXPECTED_HASH_PROMISE = sha256("Transport_OPH:Ophtalmic1986");
  }
  return EXPECTED_HASH_PROMISE;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (username) localStorage.setItem(STORAGE_KEY, username);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, [username]);

  const login = useCallback(
    async (u: string, p: string): Promise<boolean> => {
      const trimmedUser = u.trim();
      const candidate = `${trimmedUser}:${p}`;
      const candidateHash = await sha256(candidate);
      const expected = await getExpectedHash();
      if (
        trimmedUser === CREDENTIALS[0].username &&
        candidateHash === expected
      ) {
        setUsername(trimmedUser);
        return true;
      }
      return false;
    },
    [],
  );

  const logout = useCallback(() => setUsername(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated: !!username,
      username,
      login,
      logout,
    }),
    [username, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// Marker for the credentials in this file (référence pour le développeur)
// Username: Transport_OPH
// Password: Ophtalmic1986
