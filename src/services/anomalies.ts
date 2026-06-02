import type { Anomaly, Shipment } from "@/types";
import {
  classifyPrestation,
  computeExpectedPrice,
  getMaxAllowedWeight,
  TARIFFS,
} from "@/services/tariffs";

/**
 * Tolérance d'écart entre prix réel et prix attendu avant d'alerter.
 * 5 % = bruit acceptable (arrondis, indexations carburant).
 */
const SURFACTURATION_TOLERANCE = 0.05;

/**
 * Seuil de gravité critique : surfacturation > 30 %.
 */
const SURFACTURATION_CRITICAL = 0.3;

const PETIT_COLIS_POIDS = 0.1;

export function detectAnomalies(shipments: Shipment[]): Anomaly[] {
  const anomalies: Anomaly[] = [];

  // Statistiques par client (pour suppléments fréquents)
  const supplementByClient = new Map<string, number>();
  const shipmentsByClient = new Map<string, number>();
  for (const s of shipments) {
    if (!s.destinataire) continue;
    shipmentsByClient.set(
      s.destinataire,
      (shipmentsByClient.get(s.destinataire) || 0) + 1,
    );
    if (s.supplement > 0 || s.supplementLabel) {
      supplementByClient.set(
        s.destinataire,
        (supplementByClient.get(s.destinataire) || 0) + 1,
      );
    }
  }

  for (const s of shipments) {
    const prest = classifyPrestation(s);
    const exp = computeExpectedPrice(s);

    // 1) Surfacturation vs grille tarifaire 2026
    if (exp.isCovered && exp.expected > 0 && s.total > 0) {
      const delta = s.total - exp.expected;
      const ratio = delta / exp.expected;
      if (ratio > SURFACTURATION_TOLERANCE) {
        anomalies.push({
          id: `surfact-${s.id}`,
          shipmentId: s.id,
          shipment: s,
          type: "PRIX_KG_ELEVE",
          severity: ratio > SURFACTURATION_CRITICAL ? "critical" : "warning",
          label: "Surfacturation vs tarif 2026",
          description: `Facturé ${s.total.toFixed(2)} € vs attendu ${exp.expected.toFixed(2)} € (+${(ratio * 100).toFixed(0)} %)`,
          value: s.total,
          benchmark: exp.expected,
        });
      }
    }

    // 2) NIGHT > poids maximum autorisé (2 kg)
    const maxKg = getMaxAllowedWeight(prest);
    if (maxKg !== undefined && s.poids > maxKg) {
      anomalies.push({
        id: `night-overweight-${s.id}`,
        shipmentId: s.id,
        shipment: s,
        type: "NIGHT_COUTEUX",
        severity: s.poids > maxKg * 1.5 ? "critical" : "warning",
        label: "NIGHT > 2 kg",
        description: `${TARIFFS[prest].label} ${(s.poids).toFixed(2)} kg — limite ${maxKg} kg`,
        value: s.poids,
        benchmark: maxKg,
      });
    }

    // 3) Petit colis NIGHT (toujours utile : indicateur de mauvais usage du NIGHT)
    if (
      (prest === "HNIGHT" ||
        prest === "HN_EXCENTRE" ||
        prest === "HN_PAS_DE_BOITE") &&
      s.poids > 0 &&
      s.poids < PETIT_COLIS_POIDS
    ) {
      anomalies.push({
        id: `petit-night-${s.id}`,
        shipmentId: s.id,
        shipment: s,
        type: "PETIT_COLIS_CHER",
        severity: "info",
        label: "Petit colis < 100 g en NIGHT",
        description: `${(s.poids * 1000).toFixed(0)} g en ${TARIFFS[prest].label} — basculer en H12 possible`,
        value: s.poids,
        benchmark: PETIT_COLIS_POIDS,
      });
    }

    // 4) Zone EXCENTRE faible poids (cumulable avec NIGHT)
    if (prest === "HN_EXCENTRE" && s.poids < 0.5) {
      anomalies.push({
        id: `excentre-${s.id}`,
        shipmentId: s.id,
        shipment: s,
        type: "EXCENTRE",
        severity: "info",
        label: "Zone EXCENTRE petit colis",
        description: `Zone excentrée pour ${(s.poids * 1000).toFixed(0)} g — optimisation routing possible`,
        value: s.total,
        benchmark: 0,
      });
    }

    // 5) Belgique facturée comme H12 (erreur de classification)
    if (
      s.paysDestinataire?.toUpperCase() === "BE" &&
      prest === "H12" &&
      s.total > 0
    ) {
      anomalies.push({
        id: `be-h12-${s.id}`,
        shipmentId: s.id,
        shipment: s,
        type: "PRIX_KG_ELEVE",
        severity: "warning",
        label: "Destination Belgique mal classée",
        description: `Destinataire BE facturé en H12 — devrait être tarif Belgique`,
        value: s.total,
        benchmark: TARIFFS.BELGIQUE.firstTier,
      });
    }

    // 6) Suppléments fréquents par client
    if (s.supplement > 0 || s.supplementLabel) {
      const supCount = supplementByClient.get(s.destinataire) || 0;
      const shipCount = shipmentsByClient.get(s.destinataire) || 1;
      const ratio = supCount / shipCount;
      if (ratio > 0.7 && shipCount >= 10) {
        // Anomalie unique par client, sur la 1ère expédition rencontrée
        const already = anomalies.some(
          (a) =>
            a.type === "SUPPLEMENT_FREQUENT" &&
            a.shipment.destinataire === s.destinataire,
        );
        if (!already) {
          anomalies.push({
            id: `sup-freq-${s.destinataire}`,
            shipmentId: s.id,
            shipment: s,
            type: "SUPPLEMENT_FREQUENT",
            severity: "warning",
            label: "Suppléments très fréquents",
            description: `${(ratio * 100).toFixed(0)} % des expéditions ${s.destinataire} portent un supplément (${supCount}/${shipCount})`,
            value: ratio,
            benchmark: 0.7,
          });
        }
      }
    }
  }

  return anomalies;
}

export function buildAnomalyMap(
  anomalies: Anomaly[],
): Map<string, Anomaly[]> {
  const m = new Map<string, Anomaly[]>();
  for (const a of anomalies) {
    const arr = m.get(a.shipmentId);
    if (arr) arr.push(a);
    else m.set(a.shipmentId, [a]);
  }
  return m;
}
