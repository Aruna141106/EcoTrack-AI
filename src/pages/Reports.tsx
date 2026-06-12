import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  Download, FileText, TrendingDown, Target, Sparkles, ArrowRight, Leaf, Calendar,
} from "lucide-react";
import { getSnapshots, getTravelLogs, DailySnapshot } from "@/lib/trackingStore";
import { toast } from "@/hooks/use-toast";

const fmtShort = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function Reports() {
  const [snaps, setSnaps] = useState<DailySnapshot[]>([]);
  const [travel, setTravel] = useState<ReturnType<typeof getTravelLogs>>([]);

  useEffect(() => {
    setSnaps(getSnapshots());
    setTravel(getTravelLogs());
  }, []);

  // Reduction trend (cumulative average improving)
  const trend = useMemo(
    () => snaps.map((s) => ({ date: fmtShort(s.date), total: s.totalKg })),
    [snaps]
  );

  // Category breakdown (last 30d)
  const breakdown = useMemo(() => {
    const e = snaps.reduce((s, d) => s + d.electricityKwh * 0.475, 0);
    const f = snaps.reduce((s, d) => s + d.fuelLitres * 2.31, 0);
    const w = snaps.reduce((s, d) => s + d.waterLitres * 0.00034, 0);
    const t = travel.reduce((s, l) => s + l.emissionKg, 0);
    return [
      { name: "Electricity", value: +e.toFixed(1), color: "hsl(var(--chart-3))" },
      { name: "Fuel", value: +f.toFixed(1), color: "hsl(var(--chart-4))" },
      { name: "Travel", value: +t.toFixed(1), color: "hsl(var(--primary))" },
      { name: "Water", value: +w.toFixed(2), color: "hsl(var(--chart-2))" },
    ].filter((b) => b.value > 0);
  }, [snaps, travel]);

  // Monthly comparison: split last 30 into 2 halves
  const monthly = useMemo(() => {
    const half = Math.floor(snaps.length / 2);
    const prev = snaps.slice(0, half);
    const curr = snaps.slice(half);
    const buckets = Math.min(prev.length, curr.length, 6);
    return Array.from({ length: buckets }).map((_, i) => ({
      week: `W${i + 1}`,
      previous: +(prev.slice(i * 2, i * 2 + 2).reduce((s, d) => s + d.totalKg, 0)).toFixed(1),
      current: +(curr.slice(i * 2, i * 2 + 2).reduce((s, d) => s + d.totalKg, 0)).toFixed(1),
    }));
  }, [snaps]);

  // AI prediction (simple decay forecast)
  const prediction = useMemo(() => {
    const last7avg = snaps.slice(-7).reduce((s, d) => s + d.totalKg, 0) / Math.max(snaps.slice(-7).length, 1);
    return Array.from({ length: 6 }).map((_, i) => ({
      month: ["Now", "+1m", "+2m", "+3m", "+4m", "+5m"][i],
      projected: +(last7avg * 30 * Math.pow(0.94, i)).toFixed(0),
    }));
  }, [snaps]);

  const totalCo2 = snaps.reduce((s, d) => s + d.totalKg, 0);
  const reduction = monthly.length ? (
    ((monthly.reduce((s, m) => s + m.previous, 0) - monthly.reduce((s, m) => s + m.current, 0))
      / Math.max(monthly.reduce((s, m) => s + m.previous, 0), 1)) * 100
  ).toFixed(1) : "0";

  const goalProgress = Math.min(100, Math.max(0, parseFloat(reduction) * 4));

  const exportCSV = () => {
    const rows = [
      ["Date", "Electricity_kWh", "Fuel_L", "Water_L", "Total_kgCO2", "Score"],
      ...snaps.map((s) => [
        new Date(s.date).toISOString(),
        s.electricityKwh, s.fuelLitres, s.waterLitres, s.totalKg, s.score,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `ecotrack-report-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Report downloaded", description: "CSV export complete." });
  };

  return (
    <div className="p-5 lg:p-6 max-w-[1400px] mx-auto space-y-5">
      {/* Header KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPI label="Total tracked" value={`${totalCo2.toFixed(0)}`} unit="kg CO₂" icon={Leaf} />
        <KPI label="Reduction" value={`${reduction}%`} unit="vs last period" icon={TrendingDown} accent="text-primary" />
        <KPI label="Goal progress" value={`${goalProgress.toFixed(0)}%`} unit="of 25% target" icon={Target} />
        <KPI label="Data points" value={`${snaps.length + travel.length}`} unit="entries" icon={Calendar} />
      </div>

      {/* Trend + breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="lg:col-span-2 surface-card border border-border rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-semibold text-foreground">Carbon reduction trend</h3>
              <p className="text-[11px] text-muted-foreground">Daily total emissions · last 30 days</p>
            </div>
            <button
              onClick={exportCSV}
              className="text-[11px] flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-border bg-secondary/40 hover:bg-secondary text-foreground font-medium transition-colors"
            >
              <Download className="h-3 w-3" /> Export CSV
            </button>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trend} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="rTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rTrend)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="surface-card border border-border rounded-lg p-4"
        >
          <h3 className="text-[13px] font-semibold text-foreground">Emission breakdown</h3>
          <p className="text-[11px] text-muted-foreground mb-2">By category</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={breakdown} dataKey="value" cx="50%" cy="50%" innerRadius={48} outerRadius={70} paddingAngle={2}>
                {breakdown.map((b) => <Cell key={b.name} fill={b.color} />)}
              </Pie>
              <Tooltip content={<TT />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {breakdown.map((b) => {
              const total = breakdown.reduce((s, x) => s + x.value, 0);
              const pct = total ? ((b.value / total) * 100).toFixed(1) : "0";
              return (
                <div key={b.name} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="h-2 w-2 rounded-sm" style={{ background: b.color }} />
                    {b.name}
                  </span>
                  <span className="font-mono text-foreground">{pct}%</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Monthly comparison + prediction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
          className="surface-card border border-border rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-semibold text-foreground">Monthly comparison</h3>
              <p className="text-[11px] text-muted-foreground">Previous vs current period · kg CO₂</p>
            </div>
            <span className="text-[11px] text-primary font-medium">−{reduction}%</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthly} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="previous" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              <Line type="monotone" dataKey="current" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3, fill: "hsl(var(--primary))" }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="surface-card border border-border rounded-lg p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                AI 6-month forecast
              </h3>
              <p className="text-[11px] text-muted-foreground">Projected monthly emissions if current habits continue</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={prediction} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="pPred" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-2))" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Area type="monotone" dataKey="projected" stroke="hsl(var(--chart-2))" strokeWidth={2} fill="url(#pPred)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Reports + progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}
          className="lg:col-span-2 surface-card border border-border rounded-lg p-4"
        >
          <h3 className="text-[13px] font-semibold text-foreground mb-1">Sustainability progress</h3>
          <p className="text-[11px] text-muted-foreground mb-4">Tracking toward 25% annual reduction goal</p>

          <div className="space-y-3">
            {[
              { label: "Carbon reduction", value: parseFloat(reduction), goal: 25, suffix: "%" },
              { label: "Renewable energy share", value: 42, goal: 60, suffix: "%" },
              { label: "Low-carbon trips", value: 68, goal: 80, suffix: "%" },
              { label: "Water conservation", value: 31, goal: 40, suffix: "%" },
            ].map((g) => {
              const pct = Math.min(100, Math.max(0, (g.value / g.goal) * 100));
              return (
                <div key={g.label}>
                  <div className="flex items-center justify-between mb-1 text-[12px]">
                    <span className="text-foreground font-medium">{g.label}</span>
                    <span className="font-mono text-muted-foreground">
                      <span className="text-foreground font-semibold">{g.value}{g.suffix}</span> / {g.goal}{g.suffix}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className="h-full eco-gradient rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="surface-card border border-border rounded-lg p-4"
        >
          <h3 className="text-[13px] font-semibold text-foreground mb-3">Downloadable reports</h3>
          <div className="space-y-2">
            {[
              { name: "Q4 emissions summary", size: "PDF · 2.1 MB" },
              { name: "Monthly utility breakdown", size: "CSV · 84 KB" },
              { name: "Travel log export", size: "CSV · 31 KB" },
              { name: "Annual sustainability report", size: "PDF · 4.8 MB" },
            ].map((r) => (
              <button
                key={r.name}
                onClick={exportCSV}
                className="w-full flex items-center gap-3 p-2.5 rounded-md bg-secondary/30 hover:bg-secondary/70 transition-colors group text-left"
              >
                <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium text-foreground truncate">{r.name}</p>
                  <p className="text-[10px] text-muted-foreground">{r.size}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Insight banner */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
        className="rounded-lg border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 flex items-center gap-4"
      >
        <div className="h-10 w-10 rounded-md eco-gradient flex items-center justify-center shrink-0">
          <Sparkles className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex-1">
          <h4 className="text-[13px] font-semibold text-foreground">Environmental impact insight</h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            At this trajectory you'll offset <span className="text-primary font-semibold">~{(totalCo2 * 0.3).toFixed(0)} kg CO₂</span> over the next quarter —
            equivalent to planting <span className="text-foreground font-medium">{Math.round(totalCo2 * 0.3 / 22)} trees</span>.
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function KPI({ icon: Icon, label, value, unit, accent = "text-foreground" }: any) {
  return (
    <div className="surface-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-[22px] font-semibold font-mono leading-none ${accent}`}>{value}</span>
        <span className="text-[11px] text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

function TT({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover/95 backdrop-blur-md px-2.5 py-2 shadow-elevated">
      {label && <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{label}</p>}
      {payload.map((p: any) => (
        <div key={p.dataKey ?? p.name} className="flex items-center gap-2 text-[11px]">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color ?? p.payload?.color }} />
          <span className="text-muted-foreground capitalize">{p.name ?? p.dataKey}</span>
          <span className="font-mono font-semibold text-foreground ml-auto">{p.value}</span>
        </div>
      ))}
    </div>
  );
}
