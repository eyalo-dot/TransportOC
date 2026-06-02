import type { ClientStat, DayNightDuplicate, SavingOpportunity, Shipment } from "@/types";
import { computeExpectedPrice } from "@/services/tariffs";

const PROJECT_DAILY_BUSINESS_DAYS_PER_MONTH = 21;

function annualize(totalSaving: number, distinctDays: number): number {
  if (distinctDays <= 0) return totalSaving * 12;
  const daily = totalSaving / distinctDays;
  return daily * PROJECT_DAILY_BUSINESS_DAYS_PER_MONTH * 12;
}

function monthlyProj(totalSaving: number, distinctDays: number): number {
  if (distinctDays <= 0) return totalSaving;
  return (totalSaving / distinctDays) * PROJECT_DAILY_BUSINESS_DAYS_PER_MONTH;
}

export function detectDayNightDuplicates(
  shipments: Shipment[],
): DayNightDuplicate[] {
  const map = new Map<string, DayNightDuplicate>();
  for (const s of shipments) {
    if (!s.destinataire || !s.dateStr) continue;
    if (s.service !== "JOUR" && s.service !== "NIGHT") continue;
    const k = `${s.destinataire}__${s.dateStr}`;
    let entry = map.get(k);
    if (!entry) {
      entry = {
        client: s.destinataire,
        date: s.dateStr,
        dateObj: s.date,
        jourShipments: 0,
        nightShipments: 0,
        jourCost: 0,
        nightCost: 0,
        totalCost: 0,
        potentialSavings: 0,
        optimizationScore: 0,
      };
      map.set(k, entry);
    }
    if (s.service === "JOUR") {
      entry.jourShipments += 1;
      entry.jourCost += s.total;
    } else {
      entry.nightShipments += 1;
      entry.nightCost += s.total;
    }
    entry.totalCost += s.total;
  }
  const out = [...map.values()].filter(
    (e) => e.jourShipments > 0 && e.nightShipments > 0,
  );
  for (const e of out) {
    const overlap = Math.min(e.jourCost, e.nightCost);
    e.potentialSavings = overlap * 0.7;
    e.optimizationScore = Math.min(
      100,
      Math.round(
        (overlap / Math.max(e.totalCost, 1)) * 70 +
          Math.min(30, e.jourShipments + e.nightShipments),
      ),
    );
  }
  return out.sort((a, b) => b.potentialSavings - a.potentialSavings);
}

export function buildSavingOpportunities(
  shipments: Shipment[],
  clients: ClientStat[],
  duplicates: DayNightDuplicate[],
  distinctDays: number,
): SavingOpportunity[] {
  const out: SavingOpportunity[] = [];

  // 0) Surfacturation vs grille 2026 — agrégé par client
  const surfByClient = new Map<
    string,
    { affected: number; cost: number; saving: number }
  >();
  for (const s of shipments) {
    if (!s.destinataire || s.total <= 0) continue;
    const exp = computeExpectedPrice(s);
    if (!exp.isCovered || exp.expected <= 0) continue;
    const delta = s.total - exp.expected;
    if (delta <= exp.expected * 0.05) continue; // tolérance 5 %
    let entry = surfByClient.get(s.destinataire);
    if (!entry) {
      entry = { affected: 0, cost: 0, saving: 0 };
      surfByClient.set(s.destinataire, entry);
    }
    entry.affected += 1;
    entry.cost += s.total;
    entry.saving += delta;
  }
  for (const [client, v] of surfByClient) {
    if (v.saving < 5) continue;
    out.push({
      id: `surf-${client}`,
      client,
      type: "CONSOLIDATION",
      label: "Surfacturation vs tarif 2026",
      description: `Réclamer auprès du transporteur l'écart entre prix facturé et grille 2026.`,
      affectedShipments: v.affected,
      currentCost: v.cost,
      estimatedSaving: v.saving,
      monthlyProjection: monthlyProj(v.saving, distinctDays),
      yearlyProjection: annualize(v.saving, distinctDays),
      confidence: "high",
    });
  }

  const dupSavingByClient = new Map<
    string,
    { affected: number; cost: number; saving: number }
  >();
  for (const d of duplicates) {
    let entry = dupSavingByClient.get(d.client);
    if (!entry) {
      entry = { affected: 0, cost: 0, saving: 0 };
      dupSavingByClient.set(d.client, entry);
    }
    entry.affected += d.jourShipments + d.nightShipments;
    entry.cost += d.totalCost;
    entry.saving += d.potentialSavings;
  }
  for (const [client, v] of dupSavingByClient) {
    out.push({
      id: `dup-${client}`,
      client,
      type: "DOUBLON_JOUR_NIGHT",
      label: "Doublon JOUR + NIGHT le même jour",
      description: `Consolider en une seule expédition lorsque le client commande en JOUR et NIGHT le même jour.`,
      affectedShipments: v.affected,
      currentCost: v.cost,
      estimatedSaving: v.saving,
      monthlyProjection: monthlyProj(v.saving, distinctDays),
      yearlyProjection: annualize(v.saving, distinctDays),
      confidence: "high",
    });
  }

  const smallNightByClient = new Map<
    string,
    { affected: number; cost: number; saving: number }
  >();
  for (const s of shipments) {
    if (s.service !== "NIGHT") continue;
    if (s.poids <= 0 || s.poids >= 0.1) continue;
    if (s.total <= 0) continue;
    let entry = smallNightByClient.get(s.destinataire);
    if (!entry) {
      entry = { affected: 0, cost: 0, saving: 0 };
      smallNightByClient.set(s.destinataire, entry);
    }
    entry.affected += 1;
    entry.cost += s.total;
    entry.saving += s.total * 0.5;
  }
  for (const [client, v] of smallNightByClient) {
    if (v.affected < 3) continue;
    out.push({
      id: `pcn-${client}`,
      client,
      type: "PETIT_COLIS_NIGHT",
      label: "Petits colis < 100 g en NIGHT",
      description: `Basculer vers le jour ou groupage les colis <100g actuellement envoyés en NIGHT.`,
      affectedShipments: v.affected,
      currentCost: v.cost,
      estimatedSaving: v.saving,
      monthlyProjection: monthlyProj(v.saving, distinctDays),
      yearlyProjection: annualize(v.saving, distinctDays),
      confidence: "medium",
    });
  }

  const excByClient = new Map<
    string,
    { affected: number; cost: number; saving: number }
  >();
  for (const s of shipments) {
    const hay = `${s.lot} ${s.prestation} ${s.zone}`.toUpperCase();
    const exc = hay.includes("EXCENTRE") || hay.includes("EX CENTRE");
    if (!exc) continue;
    if (s.poids > 0.5) continue;
    let entry = excByClient.get(s.destinataire);
    if (!entry) {
      entry = { affected: 0, cost: 0, saving: 0 };
      excByClient.set(s.destinataire, entry);
    }
    entry.affected += 1;
    entry.cost += s.total;
    entry.saving += s.total * 0.5;
  }
  for (const [client, v] of excByClient) {
    if (v.affected < 2) continue;
    out.push({
      id: `exc-${client}`,
      client,
      type: "EXCENTRE_FAIBLE_POIDS",
      label: "Zones EXCENTRE faible poids",
      description: `Optimiser le routing ou consolider les envois excentrés à faible poids.`,
      affectedShipments: v.affected,
      currentCost: v.cost,
      estimatedSaving: v.saving,
      monthlyProjection: monthlyProj(v.saving, distinctDays),
      yearlyProjection: annualize(v.saving, distinctDays),
      confidence: "medium",
    });
  }

  for (const c of clients) {
    if (c.shipments < 20) continue;
    const sameDayLoad = new Map<string, number>();
    for (const s of shipments) {
      if (s.destinataire !== c.client || !s.dateStr) continue;
      sameDayLoad.set(s.dateStr, (sameDayLoad.get(s.dateStr) || 0) + 1);
    }
    let multipleDays = 0;
    let multipleTotal = 0;
    for (const [, n] of sameDayLoad) {
      if (n >= 3) {
        multipleDays += 1;
        multipleTotal += n;
      }
    }
    if (multipleDays >= 3) {
      const cost = c.avgCostPerShipment * multipleTotal;
      const saving = cost * 0.15;
      out.push({
        id: `cons-${c.client}`,
        client: c.client,
        type: "CONSOLIDATION",
        label: "Consolidation possible",
        description: `${multipleDays} jours avec ≥ 3 expéditions vers ${c.client} — potentiel de regroupement.`,
        affectedShipments: multipleTotal,
        currentCost: cost,
        estimatedSaving: saving,
        monthlyProjection: monthlyProj(saving, distinctDays),
        yearlyProjection: annualize(saving, distinctDays),
        confidence: "low",
      });
    }
  }

  return out.sort((a, b) => b.yearlyProjection - a.yearlyProjection);
}

export function distinctDayCount(shipments: Shipment[]): number {
  const set = new Set<string>();
  for (const s of shipments) if (s.dateStr) set.add(s.dateStr);
  return set.size;
}
