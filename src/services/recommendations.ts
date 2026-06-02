import type {
  Anomaly,
  ClientStat,
  KpiSummary,
  Recommendation,
  SavingOpportunity,
  Shipment,
} from "@/types";

const EUR = (n: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);

export function generateRecommendations(
  kpis: KpiSummary,
  clients: ClientStat[],
  shipments: Shipment[],
  anomalies: Anomaly[],
  savings: SavingOpportunity[],
): Recommendation[] {
  const out: Recommendation[] = [];

  for (const op of savings.slice(0, 10)) {
    out.push({
      id: `rec-sav-${op.id}`,
      client: op.client,
      title: `${op.client} — ${op.label}`,
      insight: op.description,
      action: `${op.affectedShipments} expéditions sur ${EUR(op.currentCost)} — économie estimée ${EUR(op.yearlyProjection)} / an.`,
      estimatedYearlySaving: op.yearlyProjection,
      severity:
        op.yearlyProjection > 5000
          ? "critical"
          : op.yearlyProjection > 1000
            ? "warning"
            : "info",
      category:
        op.type === "DOUBLON_JOUR_NIGHT"
          ? "CONSOLIDATION"
          : op.type === "PETIT_COLIS_NIGHT"
            ? "NIGHT_ABUSE"
            : op.type === "EXCENTRE_FAIBLE_POIDS"
              ? "ANOMALY"
              : "CONSOLIDATION",
    });
  }

  const nightAbusers = clients
    .filter((c) => c.nightShipments >= 10 && c.nightCost > c.jourCost)
    .sort((a, b) => b.nightCost - a.nightCost)
    .slice(0, 5);
  for (const c of nightAbusers) {
    const smallNightShipments = shipments.filter(
      (s) =>
        s.destinataire === c.client &&
        s.service === "NIGHT" &&
        s.poids > 0 &&
        s.poids < 0.1,
    );
    if (smallNightShipments.length < 5) continue;
    const cost = smallNightShipments.reduce((s, x) => s + x.total, 0);
    const saving = cost * 0.5 * 12;
    out.push({
      id: `rec-night-${c.client}`,
      client: c.client,
      title: `${c.client} génère beaucoup de NIGHT pour des colis < 100g`,
      insight: `${smallNightShipments.length} colis NIGHT < 100g (${EUR(cost)}) sur la période. Le NIGHT pour des micro-colis offre peu de valeur.`,
      action: `Passer ces flux en JOUR — économie projetée ${EUR(saving)} / an.`,
      estimatedYearlySaving: saving,
      severity: saving > 4000 ? "critical" : "warning",
      category: "NIGHT_ABUSE",
    });
  }

  const benchmarkPpkg =
    kpis.totalWeight > 0 ? kpis.totalCost / kpis.totalWeight : 0;
  const outliers = clients
    .filter((c) => c.totalWeight > 5 && c.shipments >= 10)
    .map((c) => ({ ...c, ppkg: c.avgCostPerKg }))
    .filter((c) => c.ppkg > benchmarkPpkg * 1.8)
    .sort((a, b) => b.totalCost - a.totalCost)
    .slice(0, 5);
  for (const c of outliers) {
    const saving = (c.avgCostPerKg - benchmarkPpkg) * c.totalWeight * 12;
    out.push({
      id: `rec-bench-${c.client}`,
      client: c.client,
      title: `${c.client} — prix/kg ${(c.avgCostPerKg).toFixed(1)} € vs benchmark ${(benchmarkPpkg).toFixed(1)} €`,
      insight: `Le prix moyen / kg de ce client est ${((c.avgCostPerKg / benchmarkPpkg - 1) * 100).toFixed(0)} % au-dessus de la moyenne du portefeuille.`,
      action: `Analyser le mix prestations & suppléments — économie projetée ${EUR(saving)} / an.`,
      estimatedYearlySaving: Math.max(0, saving),
      severity: "warning",
      category: "BENCHMARK",
    });
  }

  if (kpis.pctNight > 35) {
    out.push({
      id: "rec-night-global",
      title: `Part de NIGHT élevée (${kpis.pctNight.toFixed(1)} %)`,
      insight: `Une part NIGHT au-dessus de 30 % est généralement le signe d'un excès d'expéditions urgentes.`,
      action: `Audit du processus de commande — viser une cible 20-25 %.`,
      estimatedYearlySaving: kpis.nightCost * 0.15 * 12,
      severity: "warning",
      category: "GENERAL",
    });
  }

  if (anomalies.length > 20) {
    const critical = anomalies.filter((a) => a.severity === "critical").length;
    out.push({
      id: "rec-anom-global",
      title: `${anomalies.length} anomalies détectées (${critical} critiques)`,
      insight: `Des écarts significatifs ont été détectés sur les prix/kg et les suppléments.`,
      action: `Prioriser la revue des anomalies critiques — export Excel disponible.`,
      estimatedYearlySaving: 0,
      severity: critical > 0 ? "critical" : "warning",
      category: "ANOMALY",
    });
  }

  return out.sort((a, b) => b.estimatedYearlySaving - a.estimatedYearlySaving);
}
