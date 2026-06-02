import type {
  ClientStat,
  KpiSummary,
  MetaLine,
  Shipment,
} from "@/types";

export function computeKpis(
  shipments: Shipment[],
  metaLines: MetaLine[],
): KpiSummary {
  const shipmentLineTotal = shipments.reduce((s, x) => s + x.total, 0);
  const totalShipments = shipments.length;
  const totalWeight = shipments.reduce((s, x) => s + x.poids, 0);

  let nightCost = 0;
  let jourCost = 0;
  let nightShipments = 0;
  let jourShipments = 0;
  let supplementCost = 0;
  let supplementCount = 0;
  let dateMin: Date | null = null;
  let dateMax: Date | null = null;
  const countries = new Set<string>();

  for (const s of shipments) {
    if (s.service === "NIGHT") {
      nightCost += s.total;
      nightShipments += 1;
    } else if (s.service === "JOUR") {
      jourCost += s.total;
      jourShipments += 1;
    }
    if (s.supplement > 0 || s.supplementLabel) {
      supplementCost += s.total;
      supplementCount += 1;
    }
    if (s.paysDestinataire) countries.add(s.paysDestinataire);
    if (s.date) {
      if (!dateMin || s.date < dateMin) dateMin = s.date;
      if (!dateMax || s.date > dateMax) dateMax = s.date;
    }
  }

  const pctNight =
    totalShipments > 0 ? (nightShipments / totalShipments) * 100 : 0;

  let surchargeFuelTotal = 0;
  let remiseLitigesTotal = 0;
  let otherMetaTotal = 0;
  for (const m of metaLines) {
    if (m.type === "SURCHARGE") surchargeFuelTotal += m.prix;
    else if (m.type === "REMISE") remiseLitigesTotal += m.prix;
    else otherMetaTotal += m.prix;
  }

  const totalCost =
    shipmentLineTotal + surchargeFuelTotal + remiseLitigesTotal + otherMetaTotal;
  const avgCostPerKg = totalWeight > 0 ? totalCost / totalWeight : 0;
  const avgCostPerShipment =
    totalShipments > 0 ? totalCost / totalShipments : 0;

  const clientStats = computeClientStats(shipments);
  const topClients = [...clientStats]
    .sort((a, b) => b.totalCost - a.totalCost)
    .slice(0, 10);

  const doubleShipmentDays = countDoubleShipmentDays(shipments);
  const potentialSavings = estimateGlobalSavings(shipments, clientStats);

  return {
    totalCost,
    totalShipments,
    totalWeight,
    avgCostPerKg,
    avgCostPerShipment,
    nightCost,
    jourCost,
    nightShipments,
    jourShipments,
    pctNight,
    supplementCost,
    supplementCount,
    surchargeFuelTotal,
    remiseLitigesTotal,
    topClients,
    uniqueClients: new Set(shipments.map((s) => s.destinataire)).size,
    uniqueCountries: countries.size,
    dateRangeStart: dateMin,
    dateRangeEnd: dateMax,
    potentialSavings,
    doubleShipmentDays,
  };
}

export function computeClientStats(shipments: Shipment[]): ClientStat[] {
  const map = new Map<string, ClientStat>();
  for (const s of shipments) {
    const key = s.destinataire || "(inconnu)";
    let stat = map.get(key);
    if (!stat) {
      stat = {
        client: key,
        shipments: 0,
        totalCost: 0,
        totalWeight: 0,
        avgCostPerKg: 0,
        nightCost: 0,
        jourCost: 0,
        nightShipments: 0,
        jourShipments: 0,
        supplementCost: 0,
        avgCostPerShipment: 0,
        potentialSavings: 0,
      };
      map.set(key, stat);
    }
    stat.shipments += 1;
    stat.totalCost += s.total;
    stat.totalWeight += s.poids;
    if (s.service === "NIGHT") {
      stat.nightCost += s.total;
      stat.nightShipments += 1;
    } else if (s.service === "JOUR") {
      stat.jourCost += s.total;
      stat.jourShipments += 1;
    }
    if (s.supplement > 0 || s.supplementLabel) stat.supplementCost += s.total;
  }
  for (const stat of map.values()) {
    stat.avgCostPerKg =
      stat.totalWeight > 0 ? stat.totalCost / stat.totalWeight : 0;
    stat.avgCostPerShipment =
      stat.shipments > 0 ? stat.totalCost / stat.shipments : 0;
  }
  return [...map.values()];
}

function countDoubleShipmentDays(shipments: Shipment[]): number {
  const seen = new Map<string, { jour: boolean; night: boolean }>();
  for (const s of shipments) {
    if (!s.destinataire || !s.dateStr) continue;
    if (s.service !== "JOUR" && s.service !== "NIGHT") continue;
    const k = `${s.destinataire}__${s.dateStr}`;
    let entry = seen.get(k);
    if (!entry) {
      entry = { jour: false, night: false };
      seen.set(k, entry);
    }
    if (s.service === "JOUR") entry.jour = true;
    else if (s.service === "NIGHT") entry.night = true;
  }
  let count = 0;
  for (const e of seen.values()) if (e.jour && e.night) count += 1;
  return count;
}

function estimateGlobalSavings(
  shipments: Shipment[],
  clients: ClientStat[],
): number {
  let saving = 0;
  for (const s of shipments) {
    if (s.service === "NIGHT" && s.poids > 0 && s.poids < 0.1 && s.total > 0) {
      saving += s.total * 0.5;
    }
    if ((s.supplement > 4 || s.supplementLabel) && s.poids < 0.5 && s.total > 0) {
      saving += s.total * 0.4;
    }
  }
  for (const c of clients) {
    if (c.nightCost > 0 && c.jourCost > 0) {
      saving += Math.min(c.nightCost, c.jourCost) * 0.25;
    }
  }
  return saving;
}

export function groupByDate(
  shipments: Shipment[],
): { date: string; jour: number; night: number; total: number }[] {
  const map = new Map<
    string,
    { date: string; jour: number; night: number; total: number; dateObj: Date }
  >();
  for (const s of shipments) {
    if (!s.date) continue;
    const k = s.date.toISOString().slice(0, 10);
    let entry = map.get(k);
    if (!entry) {
      entry = { date: k, jour: 0, night: 0, total: 0, dateObj: s.date };
      map.set(k, entry);
    }
    entry.total += s.total;
    if (s.service === "NIGHT") entry.night += s.total;
    else if (s.service === "JOUR") entry.jour += s.total;
  }
  return [...map.values()].sort(
    (a, b) => a.dateObj.getTime() - b.dateObj.getTime(),
  );
}

export function groupByZone(
  shipments: Shipment[],
): { zone: string; count: number; cost: number }[] {
  const map = new Map<string, { zone: string; count: number; cost: number }>();
  for (const s of shipments) {
    const z = s.zone || "(non zoné)";
    let entry = map.get(z);
    if (!entry) {
      entry = { zone: z, count: 0, cost: 0 };
      map.set(z, entry);
    }
    entry.count += 1;
    entry.cost += s.total;
  }
  return [...map.values()].sort((a, b) => b.cost - a.cost);
}

export function groupByCountry(
  shipments: Shipment[],
): { country: string; count: number; cost: number }[] {
  const map = new Map<
    string,
    { country: string; count: number; cost: number }
  >();
  for (const s of shipments) {
    const k = s.paysDestinataire || "?";
    let entry = map.get(k);
    if (!entry) {
      entry = { country: k, count: 0, cost: 0 };
      map.set(k, entry);
    }
    entry.count += 1;
    entry.cost += s.total;
  }
  return [...map.values()].sort((a, b) => b.cost - a.cost);
}

export function priceHistogram(
  shipments: Shipment[],
  buckets = 20,
): { bucket: string; count: number; minPpkg: number }[] {
  const ppkg = shipments
    .filter((s) => s.poids > 0 && s.total > 0)
    .map((s) => s.total / s.poids);
  if (!ppkg.length) return [];
  ppkg.sort((a, b) => a - b);
  const min = ppkg[0];
  const p95 = ppkg[Math.floor(ppkg.length * 0.95)] || ppkg[ppkg.length - 1];
  const step = (p95 - min) / buckets || 1;
  const out: { bucket: string; count: number; minPpkg: number }[] = [];
  for (let i = 0; i < buckets; i++) {
    const lo = min + i * step;
    const hi = lo + step;
    out.push({
      bucket: `${lo.toFixed(1)}–${hi.toFixed(1)}`,
      count: 0,
      minPpkg: lo,
    });
  }
  for (const v of ppkg) {
    const i = Math.min(buckets - 1, Math.floor((v - min) / step));
    out[i].count += 1;
  }
  return out;
}
