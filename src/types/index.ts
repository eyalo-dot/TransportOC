export type ServiceType = "JOUR" | "NIGHT" | "EXPORT" | "IMPORT" | "AUTRE";

export interface Shipment {
  id: string;
  rowIndex: number;
  date: Date | null;
  dateStr: string;
  prestation: string;
  service: ServiceType;
  codeBarre: string;
  contrat: string;
  compteExpediteur: string;
  expediteur: string;
  cpExpediteur: string;
  villeExpediteur: string;
  paysExpediteur: string;
  destinataire: string;
  cpDestinataire: string;
  villeDestinataire: string;
  paysDestinataire: string;
  reference: string;
  nombreColis: number;
  poids: number;
  prix: number;
  supplement: number;
  supplementLabel: string;
  lot: string;
  facture: string;
  zone: string;
  total: number;
}

export interface MetaLine {
  type:
    | "REMISE"
    | "SURCHARGE"
    | "TKB"
    | "RAPPORT_CO2"
    | "FRAIS_GESTION"
    | "AUTRE";
  prestation: string;
  codeBarre: string;
  prix: number;
  facture: string;
  raw: string[];
}

export interface ParseResult {
  shipments: Shipment[];
  metaLines: MetaLine[];
  rawColumns: string[];
  totalLines: number;
  parsedShipments: number;
  errors: string[];
  fileName: string;
  parsedAt: Date;
}

export interface KpiSummary {
  totalCost: number;
  totalShipments: number;
  totalWeight: number;
  avgCostPerKg: number;
  avgCostPerShipment: number;
  nightCost: number;
  jourCost: number;
  nightShipments: number;
  jourShipments: number;
  pctNight: number;
  supplementCost: number;
  supplementCount: number;
  surchargeFuelTotal: number;
  remiseLitigesTotal: number;
  topClients: ClientStat[];
  uniqueClients: number;
  uniqueCountries: number;
  dateRangeStart: Date | null;
  dateRangeEnd: Date | null;
  potentialSavings: number;
  doubleShipmentDays: number;
}

export interface ClientStat {
  client: string;
  shipments: number;
  totalCost: number;
  totalWeight: number;
  avgCostPerKg: number;
  nightCost: number;
  jourCost: number;
  nightShipments: number;
  jourShipments: number;
  supplementCost: number;
  avgCostPerShipment: number;
  potentialSavings: number;
}

export type AnomalySeverity = "critical" | "warning" | "info";

export interface Anomaly {
  id: string;
  shipmentId: string;
  shipment: Shipment;
  type:
    | "PRIX_KG_ELEVE"
    | "PETIT_COLIS_CHER"
    | "NIGHT_COUTEUX"
    | "EXCENTRE"
    | "SUPPLEMENT_FREQUENT"
    | "DOUBLON_JOUR_NIGHT";
  severity: AnomalySeverity;
  label: string;
  description: string;
  value: number;
  benchmark: number;
}

export interface DayNightDuplicate {
  client: string;
  date: string;
  dateObj: Date | null;
  jourShipments: number;
  nightShipments: number;
  jourCost: number;
  nightCost: number;
  totalCost: number;
  potentialSavings: number;
  optimizationScore: number;
}

export interface SavingOpportunity {
  id: string;
  client: string;
  type:
    | "DOUBLON_JOUR_NIGHT"
    | "PETIT_COLIS_NIGHT"
    | "EXCENTRE_FAIBLE_POIDS"
    | "CONSOLIDATION";
  label: string;
  description: string;
  affectedShipments: number;
  currentCost: number;
  estimatedSaving: number;
  monthlyProjection: number;
  yearlyProjection: number;
  confidence: "high" | "medium" | "low";
}

export interface Recommendation {
  id: string;
  client?: string;
  title: string;
  insight: string;
  action: string;
  estimatedYearlySaving: number;
  severity: AnomalySeverity;
  category:
    | "NIGHT_ABUSE"
    | "CONSOLIDATION"
    | "ANOMALY"
    | "BENCHMARK"
    | "GENERAL";
}

export interface DataFilters {
  search: string;
  clients: string[];
  countries: string[];
  prestations: string[];
  services: ServiceType[];
  dateFrom: Date | null;
  dateTo: Date | null;
  minPoids: number | null;
  maxPoids: number | null;
  minPrix: number | null;
  maxPrix: number | null;
  onlyAnomalies: boolean;
}

export const defaultFilters: DataFilters = {
  search: "",
  clients: [],
  countries: [],
  prestations: [],
  services: [],
  dateFrom: null,
  dateTo: null,
  minPoids: null,
  maxPoids: null,
  minPrix: null,
  maxPrix: null,
  onlyAnomalies: false,
};
