/**
 * Grille tarifaire 2026 — communication interne transporteur.
 * Source de vérité pour détecter les surfacturations.
 */

import type { Shipment } from "@/types";

export type PrestationKey =
  | "H12"
  | "HNIGHT"
  | "HN_EXCENTRE"
  | "HN_PAS_DE_BOITE"
  | "BELGIQUE"
  | "EXPORT_UE"
  | "IMPORT"
  | "AUTRE";

export interface TariffRule {
  key: PrestationKey;
  label: string;
  firstTier: number; // prix de la 1ère tranche
  firstTierMaxKg: number; // poids inclus
  extraKgRate: number; // tarif kg supplémentaire (0 = pas de kg sup)
  maxKg?: number; // poids maximum toléré
}

export const DEFAULT_TARIFFS: Record<PrestationKey, TariffRule> = {
  H12: {
    key: "H12",
    label: "H12 (JOUR)",
    firstTier: 4.16,
    firstTierMaxKg: 3,
    extraKgRate: 0.61,
  },
  HNIGHT: {
    key: "HNIGHT",
    label: "H NIGHT",
    firstTier: 3.51,
    firstTierMaxKg: 2,
    extraKgRate: 0,
    maxKg: 2,
  },
  HN_EXCENTRE: {
    key: "HN_EXCENTRE",
    label: "HN EXCENTRE",
    firstTier: 3.51,
    firstTierMaxKg: 2,
    extraKgRate: 0,
    maxKg: 2,
  },
  HN_PAS_DE_BOITE: {
    key: "HN_PAS_DE_BOITE",
    label: "HN PAS DE BOITE",
    firstTier: 4.42,
    firstTierMaxKg: 2,
    extraKgRate: 0,
    maxKg: 2,
  },
  BELGIQUE: {
    key: "BELGIQUE",
    label: "Belgique",
    firstTier: 6.21,
    firstTierMaxKg: 1,
    extraKgRate: 0.57,
  },
  EXPORT_UE: {
    key: "EXPORT_UE",
    label: "Export UE",
    firstTier: 0,
    firstTierMaxKg: 0,
    extraKgRate: 0,
  },
  IMPORT: {
    key: "IMPORT",
    label: "Import",
    firstTier: 0,
    firstTierMaxKg: 0,
    extraKgRate: 0,
  },
  AUTRE: {
    key: "AUTRE",
    label: "Autre",
    firstTier: 0,
    firstTierMaxKg: 0,
    extraKgRate: 0,
  },
};

/**
 * Suppléments codés — facturés en plus du tarif de base.
 * Les codes peuvent apparaître seuls ou combinés dans la colonne Supplement
 * (ex: "AVI ER2" = AVI + ER2 = 0,18 + 0,03 = 0,21 €).
 */
export const DEFAULT_SUPPLEMENT_CODES: Record<string, number> = {
  AVI: 0.18,
  AVP: 20.07,
  CBA: 14.06,
  CPA: 21.19,
  CRT: 14.06,
  EDI: 1.02,
  ENL: 6.67,
  ER1: 0,
  ER2: 0.03,
  FNM: 4.0,
  HNO: 53.54,
  IMP: 35.12,
  ISP: 14.06,
  ZDA: 5.05, // au colis depuis 2026
};

const NIGHT_VARIANTS = ["HN PAS DE BOITE", "HN EXCENTRE", "H NIGHT"];

// ===== Configuration runtime (overrides via localStorage) =====

const STORAGE_KEY = "transport-analyzer:tariffs";

interface StoredOverrides {
  tariffs?: Record<PrestationKey, TariffRule>;
  supplements?: Record<string, number>;
}

function loadOverrides(): StoredOverrides {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredOverrides;
  } catch {
    return {};
  }
}

let _tariffs: Record<PrestationKey, TariffRule> = { ...DEFAULT_TARIFFS };
let _supplements: Record<string, number> = { ...DEFAULT_SUPPLEMENT_CODES };

function applyOverrides() {
  const o = loadOverrides();
  _tariffs = o.tariffs
    ? { ...DEFAULT_TARIFFS, ...o.tariffs }
    : { ...DEFAULT_TARIFFS };
  _supplements = o.supplements
    ? { ...DEFAULT_SUPPLEMENT_CODES, ...o.supplements }
    : { ...DEFAULT_SUPPLEMENT_CODES };
}

if (typeof window !== "undefined") {
  applyOverrides();
}

export const TARIFFS = new Proxy({} as Record<PrestationKey, TariffRule>, {
  get: (_, key: string) => _tariffs[key as PrestationKey],
  has: (_, key: string) => key in _tariffs,
  ownKeys: () => Object.keys(_tariffs),
  getOwnPropertyDescriptor: (_, key) => ({
    enumerable: true,
    configurable: true,
    value: _tariffs[key as PrestationKey],
  }),
});

export const SUPPLEMENT_CODES = new Proxy({} as Record<string, number>, {
  get: (_, key: string) => _supplements[key],
  has: (_, key: string) => key in _supplements,
  ownKeys: () => Object.keys(_supplements),
  getOwnPropertyDescriptor: (_, key) => ({
    enumerable: true,
    configurable: true,
    value: _supplements[key as string],
  }),
});

export function saveTariffOverrides(
  tariffs: Record<PrestationKey, TariffRule>,
  supplements: Record<string, number>,
): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ tariffs, supplements } satisfies StoredOverrides),
  );
  applyOverrides();
  window.dispatchEvent(new Event("tariffs:updated"));
}

export function resetTariffOverrides(): void {
  localStorage.removeItem(STORAGE_KEY);
  applyOverrides();
  window.dispatchEvent(new Event("tariffs:updated"));
}

export function getCurrentTariffs(): Record<PrestationKey, TariffRule> {
  return { ..._tariffs };
}

export function getCurrentSupplements(): Record<string, number> {
  return { ..._supplements };
}

export function hasCustomTariffs(): boolean {
  try {
    return !!localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

export function classifyPrestation(s: Shipment): PrestationKey {
  const p = s.prestation.toUpperCase().trim();
  if (p.includes("BELGIQUE")) return "BELGIQUE";
  if (p.includes("EXPORT")) return "EXPORT_UE";
  if (p.includes("IMPORT")) return "IMPORT";
  if (p.includes("PAS DE BOITE")) return "HN_PAS_DE_BOITE";
  if (p.includes("EXCENTRE")) return "HN_EXCENTRE";
  if (p.includes("NIGHT")) return "HNIGHT";
  if (p.startsWith("H12") || p === "H12") return "H12";
  // Fallback: Belgique sur destination BE
  if (s.paysDestinataire?.toUpperCase() === "BE") return "BELGIQUE";
  return "AUTRE";
}

/**
 * Parse les codes suppléments depuis le libellé brut (ex: "AVI ER2", "ZDA").
 * Retourne la liste des codes reconnus + leur montant unitaire.
 */
export function parseSupplementCodes(
  label: string,
): { code: string; amount: number }[] {
  if (!label) return [];
  const tokens = label
    .toUpperCase()
    .split(/[\s/,;+]+/)
    .filter(Boolean);
  const out: { code: string; amount: number }[] = [];
  for (const t of tokens) {
    if (t in SUPPLEMENT_CODES) {
      out.push({ code: t, amount: SUPPLEMENT_CODES[t] });
    }
  }
  return out;
}

export interface ExpectedPrice {
  prestationKey: PrestationKey;
  baseTariff: number; // 1ère tranche
  extraKgCost: number; // poids supplémentaire
  supplementsCost: number; // somme des suppléments codés
  recognizedCodes: string[];
  expected: number; // total attendu
  isCovered: boolean; // true si la prestation a un tarif référencé
}

export function computeExpectedPrice(s: Shipment): ExpectedPrice {
  const key = classifyPrestation(s);
  const rule = TARIFFS[key];

  const supplements = parseSupplementCodes(s.supplementLabel);
  const supplementsCost = supplements.reduce((a, x) => a + x.amount, 0);
  const recognizedCodes = supplements.map((x) => x.code);

  const isCovered = key !== "AUTRE" && key !== "EXPORT_UE" && key !== "IMPORT";

  if (!isCovered) {
    return {
      prestationKey: key,
      baseTariff: 0,
      extraKgCost: 0,
      supplementsCost,
      recognizedCodes,
      expected: supplementsCost,
      isCovered,
    };
  }

  const baseTariff = rule.firstTier;
  const overweight = Math.max(0, s.poids - rule.firstTierMaxKg);
  const extraKgCost = overweight * rule.extraKgRate;
  const expected = baseTariff + extraKgCost + supplementsCost;

  return {
    prestationKey: key,
    baseTariff,
    extraKgCost,
    supplementsCost,
    recognizedCodes,
    expected,
    isCovered,
  };
}

export function getMaxAllowedWeight(key: PrestationKey): number | undefined {
  return TARIFFS[key].maxKg;
}
