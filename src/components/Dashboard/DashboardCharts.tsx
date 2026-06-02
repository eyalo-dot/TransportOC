import { Card, CardContent, Stack, Typography, useTheme } from "@mui/material";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useMemo } from "react";
import { useData } from "@/context/DataContext";
import {
  groupByCountry,
  groupByDate,
  groupByZone,
  priceHistogram,
} from "@/services/analytics";
import { eur } from "@/utils/format";

const PIE_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#0ea5e9"];

export default function DashboardCharts() {
  const theme = useTheme();
  const { filteredShipments, filteredKpis } = useData();

  const timeSeries = useMemo(
    () => groupByDate(filteredShipments),
    [filteredShipments],
  );
  const zoneData = useMemo(
    () => groupByZone(filteredShipments).slice(0, 8),
    [filteredShipments],
  );
  const countryData = useMemo(
    () => groupByCountry(filteredShipments).slice(0, 6),
    [filteredShipments],
  );
  const histo = useMemo(
    () => priceHistogram(filteredShipments, 18),
    [filteredShipments],
  );

  const pieData = filteredKpis
    ? [
        { name: "JOUR", value: filteredKpis.jourCost },
        { name: "NIGHT", value: filteredKpis.nightCost },
      ]
    : [];

  const grid = theme.palette.divider;
  const axis = theme.palette.text.secondary;

  return (
    <Stack spacing={2}>
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={1}>
            Évolution des dépenses transport
          </Typography>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={timeSeries}>
              <defs>
                <linearGradient id="gJour" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={grid} vertical={false} />
              <XAxis dataKey="date" tick={{ fill: axis, fontSize: 11 }} />
              <YAxis tick={{ fill: axis, fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 8,
                }}
                formatter={(v: number) => eur(v)}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="jour"
                name="JOUR"
                stroke="#2563eb"
                fill="url(#gJour)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="night"
                name="NIGHT"
                stroke="#8b5cf6"
                fill="url(#gNight)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={1}>
              Répartition JOUR vs NIGHT
            </Typography>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={92}
                  paddingAngle={2}
                  label={(d: { name?: string; percent?: number }) =>
                    `${d.name} ${(d.percent ?? 0) * 100 > 0 ? ((d.percent ?? 0) * 100).toFixed(0) + "%" : ""}`
                  }
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => eur(v)}
                  contentStyle={{
                    background: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={1}>
              Top zones par coût
            </Typography>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={zoneData} layout="vertical">
                <CartesianGrid stroke={grid} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: axis, fontSize: 11 }}
                  tickFormatter={(v) => eur(v)}
                />
                <YAxis
                  type="category"
                  dataKey="zone"
                  tick={{ fill: axis, fontSize: 11 }}
                  width={110}
                />
                <Tooltip
                  formatter={(v: number) => eur(v)}
                  contentStyle={{
                    background: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="cost" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Stack>

      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={1}>
              Top pays destinataires
            </Typography>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={countryData}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="country" tick={{ fill: axis, fontSize: 11 }} />
                <YAxis
                  tick={{ fill: axis, fontSize: 11 }}
                  tickFormatter={(v) => eur(v)}
                />
                <Tooltip
                  formatter={(v: number) => eur(v)}
                  contentStyle={{
                    background: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="cost" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={1}>
              Distribution prix / kg
            </Typography>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={histo}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: axis, fontSize: 10 }} />
                <YAxis tick={{ fill: axis, fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Stack>
    </Stack>
  );
}
