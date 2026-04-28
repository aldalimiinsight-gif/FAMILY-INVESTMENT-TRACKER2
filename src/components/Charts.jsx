import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { fmtMoney, fmtMonth } from '../lib/format.js';
import { ASSET_PALETTE } from '../store/useStore.js';

export function AllocationPie({ data, currency = 'USD' }) {
  const filtered = data.filter((d) => d.value > 0);
  if (filtered.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm muted">
        No allocation data yet
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={filtered}
          dataKey="value"
          nameKey="name"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          stroke="none"
        >
          {filtered.map((entry) => (
            <Cell
              key={entry.name}
              fill={ASSET_PALETTE[entry.name] || '#94a3b8'}
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => fmtMoney(value, currency)}
          contentStyle={{ borderRadius: 12 }}
        />
        <Legend verticalAlign="bottom" iconType="circle" />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function GrowthArea({ data, currency = 'USD' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm muted">
        No timeline data yet
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="cumulativeGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.25} />
        <XAxis
          dataKey="period"
          tickFormatter={fmtMonth}
          tick={{ fontSize: 11, fill: 'currentColor' }}
          stroke="currentColor"
          strokeOpacity={0.4}
        />
        <YAxis
          tickFormatter={(v) => fmtMoney(v, currency, { compact: true, digits: 0 })}
          tick={{ fontSize: 11, fill: 'currentColor' }}
          stroke="currentColor"
          strokeOpacity={0.4}
          width={70}
        />
        <Tooltip
          formatter={(value) => fmtMoney(value, currency)}
          labelFormatter={fmtMonth}
        />
        <Area
          type="monotone"
          dataKey="cumulative"
          stroke="#10b981"
          strokeWidth={2.5}
          fill="url(#cumulativeGradient)"
          name="Cumulative deposits"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MonthlyBars({ data, currency = 'USD' }) {
  if (!data || data.length === 0) return null;
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.25} />
        <XAxis
          dataKey="period"
          tickFormatter={fmtMonth}
          tick={{ fontSize: 11, fill: 'currentColor' }}
          stroke="currentColor"
          strokeOpacity={0.4}
        />
        <YAxis
          tickFormatter={(v) => fmtMoney(v, currency, { compact: true, digits: 0 })}
          tick={{ fontSize: 11, fill: 'currentColor' }}
          stroke="currentColor"
          strokeOpacity={0.4}
          width={70}
        />
        <Tooltip
          formatter={(value) => fmtMoney(value, currency)}
          labelFormatter={fmtMonth}
        />
        <Bar dataKey="deposits" fill="#0ea5e9" radius={[6, 6, 0, 0]} name="Monthly deposits" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RatioLine({ data, ratioKey, label, sectorAvg }) {
  if (!data) return null;
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.25} />
        <XAxis dataKey="year" tick={{ fontSize: 11, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.4} />
        <YAxis tick={{ fontSize: 11, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.4} width={50} />
        <Tooltip />
        <Line
          type="monotone"
          dataKey={ratioKey}
          stroke="#10b981"
          strokeWidth={2.5}
          dot={{ r: 3 }}
          name={label}
        />
        {sectorAvg != null && (
          <Line
            type="monotone"
            dataKey={() => sectorAvg}
            data={data}
            stroke="#94a3b8"
            strokeDasharray="4 4"
            dot={false}
            name="Sector avg"
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
