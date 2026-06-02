import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  Anomaly,
  DayNightDuplicate,
  KpiSummary,
  SavingOpportunity,
  Shipment,
} from "@/types";

function fmtDate(d?: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportShipmentsExcel(shipments: Shipment[]): void {
  const rows = shipments.map((s) => ({
    Date: s.dateStr,
    Prestation: s.prestation,
    Service: s.service,
    "Code Barre": s.codeBarre,
    Expediteur: s.expediteur,
    Destinataire: s.destinataire,
    "CP Dest.": s.cpDestinataire,
    "Ville Dest.": s.villeDestinataire,
    Pays: s.paysDestinataire,
    Reference: s.reference,
    Colis: s.nombreColis,
    "Poids (kg)": s.poids,
    "Prix (€)": s.prix,
    "Supplement (€)": s.supplement,
    "Lib. Suppl.": s.supplementLabel,
    Zone: s.zone,
    "Total (€)": s.total,
    Facture: s.facture,
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Expéditions");
  XLSX.writeFile(book, `expeditions_${Date.now()}.xlsx`);
}

export function exportShipmentsCsv(shipments: Shipment[]): void {
  const header = [
    "Date",
    "Prestation",
    "Service",
    "Destinataire",
    "Pays",
    "Poids",
    "Prix",
    "Supplement",
    "Total",
  ];
  const lines = [
    header.join(";"),
    ...shipments.map((s) =>
      [
        s.dateStr,
        s.prestation,
        s.service,
        s.destinataire.replace(/;/g, ","),
        s.paysDestinataire,
        s.poids.toString(),
        s.prix.toString(),
        s.supplement.toString(),
        s.total.toString(),
      ].join(";"),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, `expeditions_${Date.now()}.csv`);
}

export function exportAnomaliesExcel(anomalies: Anomaly[]): void {
  const rows = anomalies.map((a) => ({
    Type: a.type,
    Sévérité: a.severity,
    Libellé: a.label,
    Description: a.description,
    Date: a.shipment.dateStr,
    Destinataire: a.shipment.destinataire,
    Prestation: a.shipment.prestation,
    "Poids (kg)": a.shipment.poids,
    "Total (€)": a.shipment.total,
    Valeur: a.value,
    Benchmark: a.benchmark,
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Anomalies");
  XLSX.writeFile(book, `anomalies_${Date.now()}.xlsx`);
}

export function exportSavingsExcel(
  savings: SavingOpportunity[],
  duplicates: DayNightDuplicate[],
): void {
  const rows = savings.map((s) => ({
    Client: s.client,
    Type: s.type,
    Libellé: s.label,
    "Expéditions concernées": s.affectedShipments,
    "Coût actuel (€)": s.currentCost,
    "Économie estimée (€)": s.estimatedSaving,
    "Économie mensuelle (€)": s.monthlyProjection,
    "Économie annuelle (€)": s.yearlyProjection,
    Confiance: s.confidence,
    Description: s.description,
  }));
  const dupRows = duplicates.map((d) => ({
    Client: d.client,
    Date: d.date,
    "Exp. JOUR": d.jourShipments,
    "Exp. NIGHT": d.nightShipments,
    "Coût JOUR (€)": d.jourCost,
    "Coût NIGHT (€)": d.nightCost,
    "Coût Total (€)": d.totalCost,
    "Économie estimée (€)": d.potentialSavings,
    "Score d'optimisation": d.optimizationScore,
  }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.json_to_sheet(rows),
    "Opportunités",
  );
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.json_to_sheet(dupRows),
    "Doublons JOUR+NIGHT",
  );
  XLSX.writeFile(book, `economies_${Date.now()}.xlsx`);
}

export function exportDashboardPdf(
  kpis: KpiSummary,
  topAnomalies: Anomaly[],
  savings: SavingOpportunity[],
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  doc.setFontSize(18);
  doc.text("Rapport Transport Analyzer", 40, 50);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(
    `Période ${fmtDate(kpis.dateRangeStart)} → ${fmtDate(kpis.dateRangeEnd)}`,
    40,
    68,
  );
  doc.text(`Édition: ${new Date().toLocaleString("fr-FR")}`, 40, 82);

  autoTable(doc, {
    startY: 100,
    head: [["KPI", "Valeur"]],
    body: [
      ["Coût total transport", `${kpis.totalCost.toFixed(2)} €`],
      ["Expéditions", kpis.totalShipments.toString()],
      ["Coût moyen / expédition", `${kpis.avgCostPerShipment.toFixed(2)} €`],
      ["Coût moyen / kg", `${kpis.avgCostPerKg.toFixed(2)} €`],
      ["Coût NIGHT", `${kpis.nightCost.toFixed(2)} €`],
      ["% NIGHT", `${kpis.pctNight.toFixed(1)} %`],
      ["Coût suppléments", `${kpis.supplementCost.toFixed(2)} €`],
      ["Surcharge carburant", `${kpis.surchargeFuelTotal.toFixed(2)} €`],
      ["Remises litiges", `${kpis.remiseLitigesTotal.toFixed(2)} €`],
      [
        "Économies potentielles estimées",
        `${kpis.potentialSavings.toFixed(2)} €`,
      ],
    ],
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [37, 99, 235] },
  });

  if (savings.length) {
    autoTable(doc, {
      head: [["Client", "Type", "Économie annuelle (€)"]],
      body: savings
        .slice(0, 15)
        .map((s) => [
          s.client,
          s.label,
          s.yearlyProjection.toFixed(0),
        ]),
      theme: "striped",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [16, 185, 129] },
    });
  }

  if (topAnomalies.length) {
    autoTable(doc, {
      head: [["Type", "Client", "Description", "Total (€)"]],
      body: topAnomalies
        .slice(0, 15)
        .map((a) => [
          a.label,
          a.shipment.destinataire,
          a.description,
          a.shipment.total.toFixed(2),
        ]),
      theme: "striped",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [239, 68, 68] },
    });
  }

  doc.save(`rapport_transport_${Date.now()}.pdf`);
}
