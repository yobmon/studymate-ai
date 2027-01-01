import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, BarChart3 } from 'lucide-react';
import EmptyState from './ui/EmptyState';

function CustomTooltip({ active, payload, label, valueLabel = 'Score' }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value;
  return (
    <div className="bg-surface border border-line rounded-xl px-3 py-2 shadow-[0_8px_24px_-8px_rgba(24,24,27,0.18)]">
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
      <p className="mt-0.5 text-[13px] font-semibold text-ink-strong tabular-nums">
        <span className="inline-block h-2 w-2 rounded-full bg-accent mr-1.5 align-middle" />
        {valueLabel}: {val}%
      </p>
    </div>
  );
}

export function ScoreTrendChart({ data, action }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        compact
        icon={TrendingUp}
        title="No score trend yet"
        description="Complete a quiz or practice exam to track how your performance evolves over time."
        action={action}
        className="h-60"
      />
    );
  }

  const avg = Math.round(data.reduce((sum, d) => sum + (Number(d.score) || 0), 0) / data.length);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, left: -16, bottom: 2 }}>
          <defs>
            <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#254EDB" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#254EDB" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#E5E5DF" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#71717A' }}
            axisLine={false}
            tickLine={false}
            dy={6}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#71717A' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <ReferenceLine
            y={avg}
            stroke="#C7D2FE"
            strokeDasharray="4 4"
            ifOverflow="extendDomain"
          />
          <Tooltip content={<CustomTooltip valueLabel="Score" />} cursor={{ stroke: '#C7D2FE', strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#254EDB"
            strokeWidth={2.25}
            fill="url(#scoreFill)"
            activeDot={{ r: 5, fill: '#254EDB', stroke: '#FFFFFF', strokeWidth: 2 }}
            dot={{ r: 3, fill: '#FFFFFF', stroke: '#254EDB', strokeWidth: 1.75 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubjectPerformanceChart({ data, action }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        compact
        icon={BarChart3}
        title="No subject data yet"
        description="Your average score by subject will appear here once you complete assessments."
        action={action}
        className="h-60"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 12, left: -16, bottom: 2 }}>
          <defs>
            <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#254EDB" stopOpacity={1} />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.82} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#E5E5DF" vertical={false} />
          <XAxis
            dataKey="subject"
            tick={{ fontSize: 11, fill: '#71717A' }}
            axisLine={false}
            tickLine={false}
            dy={6}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#71717A' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip content={<CustomTooltip valueLabel="Avg Score" />} cursor={{ fill: '#EEF2FF', opacity: 0.6 }} />
          <Bar
            dataKey="average_score"
            name="Avg Score (%)"
            fill="url(#barFill)"
            radius={[8, 8, 2, 2]}
            maxBarSize={46}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
