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
  if (!data.length)
    return (
      <Empty
        title="No telemetry available"
        description="Readings will appear here after telemetry has been recorded."
      />
    );
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="powerFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={time}
            axisLine={false}
            tickLine={false}
            minTickGap={45}
          />
          <YAxis axisLine={false} tickLine={false} width={55} tickFormatter={(v) => number(v, 0)} />
          <Tooltip
            labelFormatter={(v) => `${String(v).slice(0, 10)} ${time(String(v))} UTC`}
            formatter={(v) => [`${number(Number(v), 2)} MW`, 'Power']}
          />
          <Area
            type="monotone"
            dataKey="powerMW"
            stroke="#6366f1"
            strokeWidth={2.5}
            fill="url(#powerFill)"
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
  if (!data.length) return <Empty title="No energy readings" />;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => String(v).slice(5)}
            axisLine={false}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis width={55} axisLine={false} tickLine={false} tickFormatter={(v) => number(v, 0)} />
          <Tooltip formatter={(v, n) => [`${number(Number(v))} MWh`, n]} />
          <Legend iconType="circle" />
          <Bar
            name="Generated"
            dataKey="energyMWh"
            fill="#6366f1"
            radius={[4, 4, 0, 0]}
            maxBarSize={38}
          />
          {consumption && (
            <Bar
              name="Consumed"
              dataKey="consumptionMWh"
              fill="#94a3b8"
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
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 4" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v) => number(v, 0)}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tickFormatter={(v) =>
              String(v).length > 19 ? String(v).slice(0, 18) + '…' : String(v)
            }
            axisLine={false}
            tickLine={false}
          />
          <Tooltip formatter={(v) => [`${number(Number(v))} MWh`, 'Generated']} />
          <Bar dataKey="energyMWh" fill="#818cf8" radius={[0, 4, 4, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
