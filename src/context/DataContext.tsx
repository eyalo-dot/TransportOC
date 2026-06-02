import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Anomaly,
  ClientStat,
  DataFilters,
  DayNightDuplicate,
  KpiSummary,
  ParseResult,
  Recommendation,
  SavingOpportunity,
  ServiceType,
  Shipment,
} from "@/types";
import { defaultFilters } from "@/types";
import { computeClientStats, computeKpis } from "@/services/analytics";
import { buildAnomalyMap, detectAnomalies } from "@/services/anomalies";
import {
  buildSavingOpportunities,
  detectDayNightDuplicates,
  distinctDayCount,
} from "@/services/savings";
import { generateRecommendations } from "@/services/recommendations";

interface DataContextValue {
  parseResult: ParseResult | null;
  setParseResult: (r: ParseResult | null) => void;
  shipments: Shipment[];
  filteredShipments: Shipment[];
  kpis: KpiSummary | null;
  filteredKpis: KpiSummary | null;
  clients: ClientStat[];
  anomalies: Anomaly[];
  anomaliesById: Map<string, Anomaly[]>;
  duplicates: DayNightDuplicate[];
  savings: SavingOpportunity[];
  recommendations: Recommendation[];
  filters: DataFilters;
  setFilters: (f: DataFilters) => void;
  patchFilters: (p: Partial<DataFilters>) => void;
  resetFilters: () => void;
  availableClients: string[];
  availableCountries: string[];
  availablePrestations: string[];
  availableServices: ServiceType[];
}

const DataContext = createContext<DataContextValue | null>(null);

function matchShipment(s: Shipment, f: DataFilters, anomalyIds: Set<string>) {
  if (f.search) {
    const q = f.search.toLowerCase();
    const haystack =
      `${s.destinataire} ${s.expediteur} ${s.codeBarre} ${s.reference} ${s.prestation} ${s.zone}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (f.clients.length && !f.clients.includes(s.destinataire)) return false;
  if (f.countries.length && !f.countries.includes(s.paysDestinataire)) return false;
  if (f.prestations.length && !f.prestations.includes(s.prestation)) return false;
  if (f.services.length && !f.services.includes(s.service)) return false;
  if (f.dateFrom && s.date && s.date < f.dateFrom) return false;
  if (f.dateTo && s.date && s.date > f.dateTo) return false;
  if (f.minPoids != null && s.poids < f.minPoids) return false;
  if (f.maxPoids != null && s.poids > f.maxPoids) return false;
  if (f.minPrix != null && s.total < f.minPrix) return false;
  if (f.maxPrix != null && s.total > f.maxPrix) return false;
  if (f.onlyAnomalies && !anomalyIds.has(s.id)) return false;
  return true;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [filters, setFilters] = useState<DataFilters>(defaultFilters);
  const [tariffVersion, setTariffVersion] = useState(0);

  useEffect(() => {
    const handler = () => setTariffVersion((v) => v + 1);
    window.addEventListener("tariffs:updated", handler);
    return () => window.removeEventListener("tariffs:updated", handler);
  }, []);

  const shipments = parseResult?.shipments ?? [];

  const clients = useMemo(() => computeClientStats(shipments), [shipments]);

  const anomalies = useMemo(
    () => detectAnomalies(shipments),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shipments, tariffVersion],
  );
  const anomaliesById = useMemo(
    () => buildAnomalyMap(anomalies),
    [anomalies],
  );
  const anomalyIds = useMemo(
    () => new Set(anomalies.map((a) => a.shipmentId)),
    [anomalies],
  );

  const duplicates = useMemo(
    () => detectDayNightDuplicates(shipments),
    [shipments],
  );

  const distinctDays = useMemo(() => distinctDayCount(shipments), [shipments]);

  const savings = useMemo(
    () => buildSavingOpportunities(shipments, clients, duplicates, distinctDays),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shipments, clients, duplicates, distinctDays, tariffVersion],
  );

  const kpis = useMemo(
    () =>
      parseResult
        ? computeKpis(parseResult.shipments, parseResult.metaLines)
        : null,
    [parseResult],
  );

  const filteredShipments = useMemo(
    () => shipments.filter((s) => matchShipment(s, filters, anomalyIds)),
    [shipments, filters, anomalyIds],
  );

  const filteredKpis = useMemo(
    () =>
      parseResult
        ? computeKpis(filteredShipments, parseResult.metaLines)
        : null,
    [filteredShipments, parseResult],
  );

  const recommendations = useMemo(
    () =>
      kpis
        ? generateRecommendations(kpis, clients, shipments, anomalies, savings)
        : [],
    [kpis, clients, shipments, anomalies, savings],
  );

  const availableClients = useMemo(
    () =>
      [...new Set(shipments.map((s) => s.destinataire).filter(Boolean))].sort(),
    [shipments],
  );
  const availableCountries = useMemo(
    () =>
      [...new Set(shipments.map((s) => s.paysDestinataire).filter(Boolean))].sort(),
    [shipments],
  );
  const availablePrestations = useMemo(
    () => [...new Set(shipments.map((s) => s.prestation).filter(Boolean))].sort(),
    [shipments],
  );
  const availableServices = useMemo(
    () =>
      [...new Set(shipments.map((s) => s.service))] as ServiceType[],
    [shipments],
  );

  const patchFilters = useCallback(
    (p: Partial<DataFilters>) => setFilters((f) => ({ ...f, ...p })),
    [],
  );
  const resetFilters = useCallback(() => setFilters(defaultFilters), []);

  const value: DataContextValue = {
    parseResult,
    setParseResult,
    shipments,
    filteredShipments,
    kpis,
    filteredKpis,
    clients,
    anomalies,
    anomaliesById,
    duplicates,
    savings,
    recommendations,
    filters,
    setFilters,
    patchFilters,
    resetFilters,
    availableClients,
    availableCountries,
    availablePrestations,
    availableServices,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
