import Papa from "papaparse";
import type { MetaLine, ParseResult, ServiceType, Shipment } from "@/types";

const META_PRESTATIONS = new Set([
  "REMISE LITIGES",
  "T.K.B.",
  "RAPPORT CO2 STANDARD",
  "FRAIS DE GESTION",
]);

const SURCHARGE_PREFIX = " SURCHARGE";

function classifyService(prestation: string): ServiceType {
  const p = prestation.toUpperCase().trim();
  if (p.includes("NIGHT")) return "NIGHT";
  if (p.includes("EXPORT")) return "EXPORT";
  if (p.includes("IMPORT")) return "IMPORT";
  if (p.startsWith("H12") || p === "H12" || p === "H" || p.startsWith("H "))
    return "JOUR";
  return "AUTRE";
}

function parseFrenchNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/\s+/g, "").replace(",", ".");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseFrenchDate(raw: string | undefined): {
  date: Date | null;
  str: string;
} {
  if (!raw) return { date: null, str: "" };
  const clean = raw.trim();
  if (!clean) return { date: null, str: "" };
  const m = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return { date: null, str: clean };
  const [, dd, mm, yy] = m;
  const year = yy.length === 2 ? 2000 + parseInt(yy, 10) : parseInt(yy, 10);
  const d = new Date(year, parseInt(mm, 10) - 1, parseInt(dd, 10));
  return { date: isNaN(d.getTime()) ? null : d, str: clean };
}

function classifyMeta(prestation: string, codeBarre: string): MetaLine["type"] {
  const p = prestation.trim().toUpperCase();
  if (p.startsWith("REMISE")) return "REMISE";
  if (p.includes("SURCHARGE")) return "SURCHARGE";
  if (p === "T.K.B.") return "TKB";
  if (p.startsWith("RAPPORT")) return "RAPPORT_CO2";
  if (p === "FRAIS DE GESTION") return "FRAIS_GESTION";
  return "AUTRE";
}

async function readFileAsLatin1(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const decoder = new TextDecoder("windows-1252", { fatal: false });
  return decoder.decode(buffer);
}

export async function parseInvoiceCsv(file: File): Promise<ParseResult> {
  const text = await readFileAsLatin1(file);

  const result = Papa.parse<string[]>(text, {
    delimiter: ";",
    skipEmptyLines: true,
  });

  const errors: string[] = result.errors.map(
    (e) => `Ligne ${e.row ?? "?"}: ${e.message}`,
  );

  const rows = result.data;
  if (!rows.length) {
    return {
      shipments: [],
      metaLines: [],
      rawColumns: [],
      totalLines: 0,
      parsedShipments: 0,
      errors: ["Fichier vide"],
      fileName: file.name,
      parsedAt: new Date(),
    };
  }

  const header = rows[0].map((c) => c.trim());
  const idx = (name: string) =>
    header.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const cols = {
    date: idx("Date"),
    prestation: idx("Prestation"),
    codeBarre: idx("Code Barre"),
    contrat: idx("Contrat"),
    compteExpediteur: idx("Compte Expediteur"),
    expediteur: idx("Expediteur"),
    cpExpediteur: idx("CP Expediteur"),
    villeExpediteur: idx("Ville Expediteur"),
    paysExpediteur: idx("Pays Expediteur"),
    destinataire: idx("Destinataire"),
    cpDestinataire: idx("CP Destinataire"),
    villeDestinataire: idx("Ville Destinataire"),
    paysDestinataire: idx("Pays Destinataire"),
    reference: idx("Reference"),
    nombreColis: idx("Nombre de colis"),
    poids: idx("Poids"),
    prix: idx("Prix"),
    supplement: idx("Supplement"),
    lot: idx("Lot"),
    facture: idx("Facture"),
    zone: idx("Reference 2"),
  };

  const shipments: Shipment[] = [];
  const metaLines: MetaLine[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const date = (row[cols.date] || "").trim();
    const prestation = (row[cols.prestation] || "").trim();
    const expediteur = (row[cols.expediteur] || "").trim();

    const isMeta =
      !date &&
      (META_PRESTATIONS.has(prestation) ||
        prestation.startsWith("SURCHARGE") ||
        prestation.includes("SURCHARGE"));

    if (isMeta || (!date && !expediteur)) {
      metaLines.push({
        type: classifyMeta(prestation, row[cols.codeBarre] || ""),
        prestation,
        codeBarre: (row[cols.codeBarre] || "").trim(),
        prix: parseFrenchNumber(row[cols.prix]),
        facture: (row[cols.facture] || "").trim(),
        raw: row,
      });
      continue;
    }

    const { date: dateObj, str: dateStr } = parseFrenchDate(date);
    const prix = parseFrenchNumber(row[cols.prix]);
    const rawSupplement = (row[cols.supplement] || "").trim();
    const supplementNumeric = parseFrenchNumber(row[cols.supplement]);
    const supplement = supplementNumeric;
    const supplementLabel =
      supplementNumeric === 0 && rawSupplement && !/^-?[\d\s.,]+$/.test(rawSupplement)
        ? rawSupplement
        : "";
    const poids = parseFrenchNumber(row[cols.poids]);
    const nombreColis = parseFrenchNumber(row[cols.nombreColis]) || 1;
    const service = classifyService(prestation);

    shipments.push({
      id: `${i}-${(row[cols.codeBarre] || "").trim() || "no-cb"}`,
      rowIndex: i,
      date: dateObj,
      dateStr,
      prestation,
      service,
      codeBarre: (row[cols.codeBarre] || "").trim(),
      contrat: (row[cols.contrat] || "").trim(),
      compteExpediteur: (row[cols.compteExpediteur] || "").trim(),
      expediteur,
      cpExpediteur: (row[cols.cpExpediteur] || "").trim(),
      villeExpediteur: (row[cols.villeExpediteur] || "").trim(),
      paysExpediteur: (row[cols.paysExpediteur] || "").trim(),
      destinataire: (row[cols.destinataire] || "").trim(),
      cpDestinataire: (row[cols.cpDestinataire] || "").trim(),
      villeDestinataire: (row[cols.villeDestinataire] || "").trim(),
      paysDestinataire: (row[cols.paysDestinataire] || "").trim(),
      reference: (row[cols.reference] || "").trim(),
      nombreColis,
      poids,
      prix,
      supplement,
      supplementLabel,
      lot: (row[cols.lot] || "").trim(),
      facture: (row[cols.facture] || "").trim(),
      zone: (row[cols.zone] || "").trim(),
      total: prix + supplement,
    });
  }

  return {
    shipments,
    metaLines,
    rawColumns: header,
    totalLines: rows.length - 1,
    parsedShipments: shipments.length,
    errors,
    fileName: file.name,
    parsedAt: new Date(),
  };
}

export function previewCsv(file: File, rowCount = 10): Promise<string[][]> {
  return readFileAsLatin1(file).then((text) => {
    const r = Papa.parse<string[]>(text, {
      delimiter: ";",
      skipEmptyLines: true,
      preview: rowCount + 1,
    });
    return r.data;
  });
}
