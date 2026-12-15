import { useId } from 'react';
import { useChartMotion } from '../../lib/useChartMotion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Empty } from '../common';
import { number, time } from '../../lib/utils';
export function PowerChart({ data }: { data: { timestamp: string; powerMW: number }[] }) {
  const motion = useChartMotion(data);
  const fillId = useId();
  if (!data.length)
    return (
      <Empty
        title="No telemetry available"
        description="Readings will appear here after telemetry has been recorded."
      />
    );
  return (
    <div className="chart" role="img" aria-label="Power generation in MW over time">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7771ce" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#7771ce" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 5" vertical={false} stroke="#e9e9e7" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={time}
            tick={{ fill: '#000000', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={45}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={55}
            tick={{ fill: '#000000', fontSize: 11 }}
            tickFormatter={(v) => number(v, 0)}
          />
          <Tooltip animationDuration={140}
            labelFormatter={(v) => `${String(v).slice(0, 10)} ${time(String(v))} UTC`}
            formatter={(v) => [`${number(Number(v), 2)} MW`, 'Power']}
          />
          <Area
            {...motion}
            type="linear"
            connectNulls={false}
            dataKey="powerMW"
            stroke="#7771ce"
            strokeWidth={2.5}
            fill={`url(#${fillId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function EnergyChart({
  data,
  consumption = false,
}: {
  data: {
    date: string;
    energyMWh: number;
    consumptionMWh?: number;
    expectedEnergyMWh?: number | null;
  }[];
  consumption?: boolean;
}) {
  const motion = useChartMotion(data);
  if (!data.length) return <Empty title="No energy readings" />;
  return (
    <div className="chart" role="img" aria-label={consumption ? "Daily generation and consumption in MWh" : "Daily energy generation in MWh"}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="2 5" vertical={false} stroke="#e9e9e7" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => String(v).slice(5)}
            tick={{ fill: '#000000', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            width={55}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#000000', fontSize: 11 }}
            tickFormatter={(v) => number(v, 0)}
          />
          <Tooltip animationDuration={140} formatter={(v, n) => [`${number(Number(v))} MWh`, n]} />
          <Legend iconType="circle" />
          <Bar
            {...motion}
            name="Generated"
            dataKey="energyMWh"
            fill="#7771ce"
            radius={[4, 4, 0, 0]}
            maxBarSize={38}
          />
          {consumption && (
            <Bar
            {...motion}
              name="Consumed"
              dataKey="consumptionMWh"
              fill="#929299"
              radius={[4, 4, 0, 0]}
              maxBarSize={38}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function ComparisonChart({ data }: { data: { name: string; energyMWh: number }[] }) {
  if (!data.length) return <Empty />;
  const sorted = [...data].sort((a, b) => b.energyMWh - a.energyMWh);
  const max = Math.max(...sorted.map((item) => item.energyMWh), 1);

  return (
    <div className="comparison-chart" role="img" aria-label="Energy generation by plant in MWh">
      {sorted.map((plant) => {
        const widthPct = plant.energyMWh > 0 ? Math.max((plant.energyMWh / max) * 100, 2) : 0;
        return (
          <div className="comparison-row" key={plant.name}>
            <div className="comparison-meta">
              <span className="comparison-name" title={plant.name}>
                {plant.name}
              </span>
              <strong className="comparison-value">{number(plant.energyMWh)} MWh</strong>
            </div>
            <div className="comparison-track" aria-hidden="true">
              <div className="comparison-fill" style={{ width: `${widthPct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
