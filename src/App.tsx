import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Cell } from 'recharts';

interface NotificationItem {
  id: number;
  text: string;
  type: 'success' | 'warning' | 'info';
  time: string;
}

interface AQIMetrics {
  aqi: number;
  status: 'Good' | 'Moderate' | 'Unhealthy';
  colorClass: string;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  advice: string;
}

interface BadgeItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  condition: string;
}

// ─── Dynamic 7-day rolling history ───────────────────────────────────────────
interface DayEntry {
  date: string;       // display label e.g. "Mon", "Sat"
  fullDate: string;   // ISO date string e.g. "2025-06-07"
  emissions: number;
  isWeekend: boolean;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildRolling7Days(): DayEntry[] {
  const today = new Date();
  const entries: DayEntry[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().split('T')[0];
    const dow = d.getDay(); // 0=Sun, 6=Sat
    entries.push({
      date: DAY_LABELS[dow],
      fullDate: iso,
      emissions: 0,
      isWeekend: dow === 0 || dow === 6,
    });
  }
  return entries;
}

function loadHistory(): DayEntry[] {
  const base = buildRolling7Days();
  try {
    const saved: Record<string, number> = JSON.parse(localStorage.getItem('eco_history') || '{}');
    return base.map(entry => ({
      ...entry,
      emissions: saved[entry.fullDate] ?? 0,
    }));
  } catch {
    return base;
  }
}

function saveHistoryEntry(iso: string, emissions: number) {
  try {
    const saved: Record<string, number> = JSON.parse(localStorage.getItem('eco_history') || '{}');
    saved[iso] = emissions;
    // Prune entries older than 30 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    Object.keys(saved).forEach(k => {
      if (new Date(k) < cutoff) delete saved[k];
    });
    localStorage.setItem('eco_history', JSON.stringify(saved));
  } catch {}
}

// ─── Analytics-specific helpers ──────────────────────────────────────────────
function getDayInsight(entry: DayEntry, dailyBudget: number): string {
  if (entry.emissions === 0) {
    if (entry.isWeekend) return 'No data logged — weekends are often lower-activity days.';
    return 'No emissions logged for this day yet.';
  }
  const diff = entry.emissions - dailyBudget;
  if (diff > 0) return `Exceeded budget by ${diff.toFixed(1)} kg CO₂. Consider reducing car or energy usage.`;
  if (diff > -3) return `Just within budget — ${Math.abs(diff).toFixed(1)} kg headroom. Stay mindful.`;
  return `Well under budget by ${Math.abs(diff).toFixed(1)} kg CO₂. Great eco discipline!`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: DayEntry }>;
  label?: string;
  dailyBudget: number;
}
const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, dailyBudget }) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload;
  const val = payload[0].value;
  const over = val > dailyBudget;
  return (
    <div style={{
      background: '#0f172a', border: '1px solid #334155', borderRadius: '10px',
      padding: '0.85rem 1.1rem', color: '#f8fafc', fontSize: '0.88rem', minWidth: 180,
    }}>
      <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 6 }}>
        {entry.date} {entry.isWeekend ? '🏖️' : ''}
        <span style={{ fontWeight: 400, color: '#64748b', fontSize: '0.8rem', marginLeft: 6 }}>{entry.fullDate}</span>
      </div>
      <div style={{ marginBottom: 4 }}>
        <span style={{ color: '#94a3b8' }}>Emissions: </span>
        <span style={{ color: over ? '#f87171' : '#34d399', fontWeight: 700 }}>{val.toFixed(1)} kg CO₂</span>
      </div>
      <div style={{ marginBottom: 8 }}>
        <span style={{ color: '#94a3b8' }}>Budget: </span>
        <span style={{ color: '#fbbf24' }}>{dailyBudget} kg CO₂</span>
      </div>
      <div style={{
        fontSize: '0.78rem', color: '#94a3b8', borderTop: '1px solid #1e293b',
        paddingTop: 6, lineHeight: 1.4,
      }}>
        {getDayInsight(entry, dailyBudget)}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    localStorage.getItem('eco_authenticated') === 'true'
  );
  const [userEmail, setUserEmail] = useState<string>(() => localStorage.getItem('eco_email') || '');
  const [userName, setUserName] = useState<string>(() => localStorage.getItem('eco_username') || '');
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [systemTime, setSystemTime] = useState<Date>(new Date());

  const [carTravel, setCarTravel] = useState<string>('');
  const [carOccupants, setCarOccupants] = useState<string>('1');
  const [busTravel, setBusTravel] = useState<string>('');
  const [busLoad, setBusLoad] = useState<string>('average');
  const [trainTravel, setTrainTravel] = useState<string>('');
  const [trainLoad, setTrainLoad] = useState<string>('average');
  const [flightDistance, setFlightDistance] = useState<string>('');
  const [electricity, setElectricity] = useState<string>('');
  const [naturalGas, setNaturalGas] = useState<string>('');
  const [lpg, setLpg] = useState<string>('');

  // ── Dynamic rolling 7-day history (persisted) ──
  const [history, setHistory] = useState<DayEntry[]>(() => loadHistory());

  const [dailyBudget, setDailyBudget] = useState<number>(() => {
    const saved = localStorage.getItem('eco_daily_budget');
    return saved ? parseFloat(saved) : 20.0;
  });
  const [streakCount, setStreakCount] = useState<number>(() => {
    const saved = localStorage.getItem('eco_streak');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [ecoPoints, setEcoPoints] = useState<number>(() => {
    const saved = localStorage.getItem('eco_points');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [unlockedBadgeIds, setUnlockedBadgeIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('eco_badges');
    return saved ? JSON.parse(saved) : ['first_step'];
  });
  const [hasLoggedToday, setHasLoggedToday] = useState<boolean>(() => {
    const lastLogDate = localStorage.getItem('eco_last_log_date');
    return lastLogDate === new Date().toDateString();
  });

  // Refresh history to rolling 7 days at midnight
  useEffect(() => {
    const refreshHistory = () => setHistory(loadHistory());
    refreshHistory();
    const now = new Date();
    const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
    const midnight = setTimeout(() => {
      refreshHistory();
      setHasLoggedToday(false);
    }, msToMidnight);
    return () => clearTimeout(midnight);
  }, []);

  const rewardsBadges: BadgeItem[] = [
    { id: 'first_step', title: 'Eco Initiate', description: 'Logged your first calculated carbon footprint asset.', icon: '🌱', condition: 'Account Active' },
    { id: 'carpool_hero', title: 'Carpool Champion', description: 'Shared a personal vehicle commute with 3 or more total occupants.', icon: '👥', condition: 'Car riders ≥ 3' },
    { id: 'transit_pro', title: 'Mass Transit Master', description: 'Traveled via highly crowded public transit to maximize group efficiency.', icon: '🚌', condition: 'Bus/Train set to Crowded' },
    { id: 'streak_five', title: 'Unstoppable Green', description: 'Achieved an active carbon saving streak of 5 or more days.', icon: '🔥', condition: 'Streak Count ≥ 5' },
    { id: 'carbon_minimalist', title: 'Zero Deficit', description: 'Kept total daily emissions completely under 5 kg.', icon: '🍃', condition: 'Emissions < 5kg' },
  ];

  const [prefNotifications, setPrefNotifications] = useState<boolean>(() =>
    localStorage.getItem('eco_pref_notif') !== 'false'
  );
  const [prefWeeklyReport, setPrefWeeklyReport] = useState<boolean>(() =>
    localStorage.getItem('eco_pref_weekly') === 'true'
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    { id: 1, text: 'Welcome to your Sustainability Hub!', type: 'info', time: 'Just now' },
    { id: 2, text: 'Your Air Quality index is currently optimal.', type: 'success', time: '5m ago' },
  ]);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedStation, setSelectedStation] = useState<string>('Downtown Core');

  const airQualityStations: Record<string, AQIMetrics> = {
    'Downtown Core': { aqi: 42, status: 'Good', colorClass: 'text-green', pm25: 10, pm10: 22, no2: 14, o3: 28, advice: 'Air quality is fully satisfactory. Perfect conditions for outdoor exercise.' },
    'Eco Reserve': { aqi: 15, status: 'Good', colorClass: 'text-green', pm25: 3, pm10: 8, no2: 4, o3: 19, advice: 'Pristine atmospheric purity. Environmental offsets from local woodlands are active.' },
    'Industrial Cluster': { aqi: 124, status: 'Unhealthy', colorClass: 'text-red', pm25: 45, pm10: 78, no2: 38, o3: 52, advice: 'Elevated particulate volume detected. Sensitive groups should restrict exposure.' },
  };

  const currentAQI = airQualityStations[selectedStation];

  const carNum = parseFloat(carTravel) || 0;
  const carPeople = Math.max(1, parseFloat(carOccupants) || 1);
  const busNum = parseFloat(busTravel) || 0;
  const trainNum = parseFloat(trainTravel) || 0;
  const flightNum = parseFloat(flightDistance) || 0;
  const elecNum = parseFloat(electricity) || 0;
  const gasNum = parseFloat(naturalGas) || 0;
  const lpgNum = parseFloat(lpg) || 0;

  const getBusFactor = (load: string) => load === 'empty' ? 0.25 : load === 'crowded' ? 0.04 : 0.08;
  const getTrainFactor = (load: string) => load === 'empty' ? 0.12 : load === 'crowded' ? 0.01 : 0.04;

  const carEmissions = parseFloat(((carNum * 0.2) / carPeople).toFixed(1));
  const busEmissions = parseFloat((busNum * getBusFactor(busLoad)).toFixed(1));
  const trainEmissions = parseFloat((trainNum * getTrainFactor(trainLoad)).toFixed(1));
  const flightEmissions = parseFloat((flightNum * 0.15).toFixed(1));
  const elecEmissions = parseFloat((elecNum * 0.45).toFixed(1));
  const gasEmissions = parseFloat((gasNum * 2.0).toFixed(1));
  const lpgEmissions = parseFloat((lpgNum * 1.6).toFixed(1));

  const transportTotal = parseFloat((carEmissions + busEmissions + trainEmissions + flightEmissions).toFixed(1));
  const energyTotal = parseFloat((elecEmissions + gasEmissions + lpgEmissions).toFixed(1));
  const totalEmissions = parseFloat((transportTotal + energyTotal).toFixed(1));
  const dynamicEcoScore = Math.max(0, Math.min(100, Math.round(100 - totalEmissions / 2)));
  const maxTransitValue = Math.max(carEmissions, busEmissions, trainEmissions, 1);

  useEffect(() => {
    const clockTimer = setInterval(() => setSystemTime(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const addNotification = useCallback((text: string, type: 'success' | 'warning' | 'info') => {
    if (!prefNotifications && type === 'info') return;
    const newNotif: NotificationItem = { id: Date.now(), text, type, time: 'Just now' };
    setNotifications(prev => [newNotif, ...prev]);
    setToast(text);
    setTimeout(() => setToast(null), 4000);
  }, [prefNotifications]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) { alert('Please provide a valid display username.'); return; }
    localStorage.setItem('eco_authenticated', 'true');
    localStorage.setItem('eco_email', userEmail);
    localStorage.setItem('eco_username', userName);
    setIsAuthenticated(true);
  };

  const handleLogDailyFootprint = () => {
    if (totalEmissions === 0) { addNotification('Please enter travel or utility numbers before logging!', 'warning'); return; }
    if (hasLoggedToday) { addNotification("Today's log has already been saved.", 'info'); return; }

    let pointsEarned = 50;
    let nextStreak = streakCount;
    const newBadges: string[] = [...unlockedBadgeIds];
    const todayString = new Date().toDateString();
    const todayISO = new Date().toISOString().split('T')[0];

    if (totalEmissions <= dailyBudget) {
      nextStreak += 1;
      const savingsSurplus = Math.round((dailyBudget - totalEmissions) * 5);
      pointsEarned += savingsSurplus;
      addNotification(`Log Success! Budget intact. Streak: ${nextStreak} Days! +${pointsEarned} Points.`, 'success');
    } else {
      nextStreak = 0;
      addNotification(`Budget exceeded your ${dailyBudget} kg limit. Streak reset.`, 'warning');
    }

    if (carPeople >= 3 && carNum > 0 && !newBadges.includes('carpool_hero')) { newBadges.push('carpool_hero'); addNotification('🏅 Achievement Unlocked: Carpool Champion!', 'success'); }
    if ((busLoad === 'crowded' && busNum > 0) || (trainLoad === 'crowded' && trainNum > 0)) {
      if (!newBadges.includes('transit_pro')) { newBadges.push('transit_pro'); addNotification('🏅 Achievement Unlocked: Mass Transit Master!', 'success'); }
    }
    if (nextStreak >= 5 && !newBadges.includes('streak_five')) { newBadges.push('streak_five'); addNotification('🏅 Achievement Unlocked: Unstoppable Green!', 'success'); }
    if (totalEmissions < 5.0 && totalEmissions > 0 && !newBadges.includes('carbon_minimalist')) { newBadges.push('carbon_minimalist'); addNotification('🏅 Achievement Unlocked: Zero Deficit!', 'success'); }

    const finalPoints = ecoPoints + pointsEarned;
    setStreakCount(nextStreak);
    setEcoPoints(finalPoints);
    setUnlockedBadgeIds(newBadges);
    setHasLoggedToday(true);

    // ── Persist today's emissions to rolling history ──
    saveHistoryEntry(todayISO, totalEmissions);
    setHistory(loadHistory());

    localStorage.setItem('eco_streak', nextStreak.toString());
    localStorage.setItem('eco_points', finalPoints.toString());
    localStorage.setItem('eco_badges', JSON.stringify(newBadges));
    localStorage.setItem('eco_last_log_date', todayString);
  };

  const handleUpdateBudget = (val: string) => {
    const num = parseFloat(val) || 5;
    setDailyBudget(num);
    localStorage.setItem('eco_daily_budget', num.toString());
  };

  const handleUpdateNameInSettings = (val: string) => {
    setUserName(val);
    localStorage.setItem('eco_username', val);
  };

  const handleToggleNotifications = (checked: boolean) => {
    setPrefNotifications(checked);
    localStorage.setItem('eco_pref_notif', checked.toString());
  };

  const handleToggleWeekly = (checked: boolean) => {
    setPrefWeeklyReport(checked);
    localStorage.setItem('eco_pref_weekly', checked.toString());
  };

  const handleExportData = () => {
    const dataProfile = {
      user: userName, email: userEmail, currentStreak: streakCount,
      totalPoints: ecoPoints, allocatedBudgetThreshold: dailyBudget,
      badgesEarned: unlockedBadgeIds, weeklyHistory: history,
      timestamp: new Date().toISOString(),
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dataProfile, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `eco_profile_${userName}.json`);
    document.body.appendChild(a); a.click(); a.remove();
    addNotification('Environmental footprint log dataset exported successfully.', 'success');
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsAuthenticated(false); setUserName(''); setUserEmail('');
    setStreakCount(0); setEcoPoints(0); setUnlockedBadgeIds(['first_step']);
    setHasLoggedToday(false); setDailyBudget(20.0); setActiveTab('Dashboard');
    setHistory(buildRolling7Days());
  };

  const getScoreColorClass = (score: number) =>
    score >= 80 ? 'text-green' : score >= 50 ? 'text-orange' : 'text-red';

  const currentDayOfWeek = systemTime.toLocaleDateString(undefined, { weekday: 'long' });
  const currentCalendarDate = systemTime.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  const loginBg = 'https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?w=1920&q=80';
  const dashboardBg = 'https://images.unsplash.com/photo-1511497584788-876760111969?w=1920&q=80';

  // ── Analytics-derived stats ──
  const loggedDays = history.filter(d => d.emissions > 0);
  const weeklyAvg = loggedDays.length ? loggedDays.reduce((a, b) => a + b.emissions, 0) / loggedDays.length : 0;
  const weekTotal = history.reduce((a, b) => a + b.emissions, 0);
  const daysOverBudget = history.filter(d => d.emissions > dailyBudget && d.emissions > 0).length;
  const bestDay = loggedDays.length ? loggedDays.reduce((a, b) => a.emissions < b.emissions ? a : b) : null;
  const worstDay = loggedDays.length ? loggedDays.reduce((a, b) => a.emissions > b.emissions ? a : b) : null;
  const weekendDays = history.filter(d => d.isWeekend);
  const weekdayDays = history.filter(d => !d.isWeekend);
  const weekendAvg = weekendDays.filter(d => d.emissions > 0).length
    ? weekendDays.filter(d => d.emissions > 0).reduce((a, b) => a + b.emissions, 0) / weekendDays.filter(d => d.emissions > 0).length
    : 0;
  const weekdayAvg = weekdayDays.filter(d => d.emissions > 0).length
    ? weekdayDays.filter(d => d.emissions > 0).reduce((a, b) => a + b.emissions, 0) / weekdayDays.filter(d => d.emissions > 0).length
    : 0;

  void notifications; void flightDistance; void lpg; void flightNum; void lpgNum; void flightEmissions; void lpgEmissions;

  return (
    <div className={isDarkMode ? 'dark-theme-root' : 'light-theme-root'}>
      <style>{`
        .dark-theme-root {
          --bg-page: #0b0f19;
          --bg-panel: rgba(19, 28, 46, 0.82);
          --border: rgba(30, 41, 59, 0.8);
          --text-main: #ffffff;
          --text-muted: #94a3b8;
          --accent: #00a3ff;
          --accent-hover: #008be0;
          --welcome-grad: linear-gradient(135deg, rgba(19, 28, 46, 0.85) 0%, rgba(15, 23, 42, 0.85) 100%);
          --chart-grid: rgba(30, 41, 59, 0.6);
          --chart-bar-bg: rgba(30, 41, 59, 0.7);
          --sidebar-bg: rgba(11, 15, 25, 0.88);
          --card-bg: rgba(19, 28, 46, 0.82);
        }
        .light-theme-root {
          --bg-page: rgba(248, 250, 252, 0.6);
          --bg-panel: rgba(255, 255, 255, 0.82);
          --border: rgba(226, 232, 240, 0.9);
          --text-main: #0f172a;
          --text-muted: #64748b;
          --accent: #0284c7;
          --accent-hover: #0369a1;
          --welcome-grad: linear-gradient(135deg, rgba(241,245,249,0.85) 0%, rgba(226,232,240,0.85) 100%);
          --chart-grid: rgba(226, 232, 240, 0.8);
          --chart-bar-bg: rgba(241, 245, 249, 0.8);
          --sidebar-bg: rgba(248, 250, 252, 0.88);
          --card-bg: rgba(255, 255, 255, 0.82);
        }
        * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', sans-serif; transition: background-color 0.25s, border-color 0.25s; }

        .dashboard-layout {
          display: flex; min-height: 100vh; color: var(--text-main); position: relative;
          background-image: url('${dashboardBg}'); background-size: cover;
          background-position: center; background-attachment: fixed; background-repeat: no-repeat;
        }
        .dashboard-layout::before {
          content: ''; position: fixed; inset: 0;
          background: rgba(0, 0, 0, 0.45); z-index: 0; pointer-events: none;
        }
        .sidebar, .main-content, .toast-popup { position: relative; z-index: 1; }

        .login-page {
          background-image: url('${loginBg}'); background-size: cover; background-position: center;
          min-height: 100vh; display: flex; justify-content: center; align-items: center;
          color: var(--text-main); position: relative;
        }
        .login-page::before { content: ''; position: absolute; inset: 0; background: rgba(0,0,0,0.5); z-index: 0; }
        .login-container {
          position: relative; z-index: 1; background: rgba(19, 28, 46, 0.88);
          backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          padding: 2.5rem; border-radius: 16px; width: 100%; max-width: 420px;
          border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 20px 50px rgba(0,0,0,0.4); color: #fff;
        }
        .login-form .form-group { margin-bottom: 1.25rem; }
        .login-form label { display: block; font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.5rem; text-transform: uppercase; font-weight: 600; }
        .login-form input { width: 100%; padding: 0.75rem 1rem; background: rgba(11,15,25,0.6); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #fff; font-size: 1rem; outline: none; }
        .login-form input:focus { border-color: #00a3ff; }
        .login-btn { width: 100%; padding: 0.85rem; background-color: #00a3ff; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; margin-top: 0.5rem; font-size: 1.05rem; }
        .login-btn:hover { background-color: #008be0; }

        .sidebar {
          width: 250px; background: var(--sidebar-bg);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
          border-right: 1px solid var(--border); padding: 1.5rem;
          display: flex; flex-direction: column; justify-content: space-between;
        }
        .brand-title { font-size: 1.4rem; font-weight: 800; letter-spacing: 1px; margin-bottom: 2rem; color: #10b981; }
        .nav-menu { display: flex; flex-direction: column; gap: 0.5rem; }
        .nav-item { padding: 0.75rem 1rem; border-radius: 8px; cursor: pointer; color: var(--text-muted); font-size: 0.95rem; display: flex; justify-content: space-between; align-items: center; font-weight: 500; }
        .nav-item:hover, .nav-item.active { background: rgba(0,163,255,0.08); color: var(--text-main); }
        .nav-item.active { border-left: 3px solid var(--accent); border-radius: 0 8px 8px 0; font-weight: 700; }
        .sidebar-utilities { padding: 1rem 0; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 0.75rem; }
        .theme-toggle-btn { background: rgba(255,255,255,0.06); border: 1px solid var(--border); color: var(--text-main); padding: 0.7rem; border-radius: 8px; cursor: pointer; font-size: 0.9rem; width: 100%; font-weight: 600; }
        .theme-toggle-btn:hover { border-color: var(--text-muted); }
        .user-profile { display: flex; align-items: center; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--border); }
        .avatar { width: 40px; height: 40px; border-radius: 50%; background-color: var(--accent); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1.1rem; text-transform: uppercase; }

        .main-content { flex-grow: 1; padding: 2.5rem; display: flex; flex-direction: column; gap: 1.5rem; overflow-y: auto; }

        .dashboard-welcome {
          background: var(--welcome-grad); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--border); border-radius: 12px; padding: 2rem; position: relative;
        }
        .dashboard-welcome h1 { font-size: 2.2rem; margin-bottom: 0.5rem; }
        .dashboard-welcome p { font-size: 1.1rem; color: var(--text-muted); }
        .live-calendar-ticker { position: absolute; top: 1.5rem; right: 2rem; display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem; }
        .date-badge { background: rgba(255,255,255,0.07); border: 1px solid var(--border); padding: 0.4rem 0.8rem; border-radius: 8px; font-size: 0.9rem; font-weight: 600; color: var(--text-main); }
        .time-badge { font-family: monospace; color: var(--accent); font-weight: bold; font-size: 1.1rem; }

        .top-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5rem; }
        .stat-card {
          background: var(--card-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        }
        .stat-card span { font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600; }
        .stat-card h2 { font-size: 2rem; margin-top: 0.5rem; color: var(--text-main); }

        .text-green { color: #4ade80; }
        .text-orange { color: #fb923c; }
        .text-red { color: #f87171; }
        .text-blue { color: var(--accent); }

        .toast-popup { position: fixed; top: 20px; right: 20px; background: var(--card-bg); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid var(--border); border-left: 4px solid var(--accent); padding: 1rem 1.5rem; border-radius: 8px; color: var(--text-main); box-shadow: 0 10px 25px rgba(0,0,0,0.3); z-index: 9999; font-weight: 500; font-size: 1.05rem; }

        .rewards-panel, .ai-insights-panel, .air-quality-panel, .analytics-panel, .settings-panel {
          background: var(--card-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--border); border-radius: 12px; padding: 2rem;
        }

        .rewards-showcase-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.5rem; margin-top: 1.5rem; }
        .badge-reward-card { background: rgba(255,255,255,0.04); border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; opacity: 0.4; filter: grayscale(100%); transition: all 0.3s; }
        .badge-reward-card.unlocked { opacity: 1; filter: grayscale(0%); border-top: 3px solid #4ade80; box-shadow: 0 5px 20px rgba(74,222,128,0.1); }
        .badge-reward-icon { font-size: 3rem; margin-bottom: 0.5rem; }
        .badge-reward-card h4 { font-size: 1.1rem; color: var(--text-main); margin: 0; }
        .badge-reward-card p { font-size: 0.85rem; color: var(--text-muted); line-height: 1.4; margin-bottom: 1rem; }
        .badge-status-lbl { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; padding: 0.25rem 0.75rem; border-radius: 12px; margin-top: auto; }
        .badge-status-lbl.unlocked-style { background-color: rgba(74,222,128,0.15); color: #4ade80; }
        .badge-status-lbl.locked-style { background-color: rgba(30,41,59,0.4); color: var(--text-muted); }

        .chart-wrapper { position: relative; margin-top: 2rem; }
        .chart-gridline-container { position: absolute; width: 100%; height: 180px; top: 0; left: 0; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; }
        .chart-gridline { width: 100%; border-top: 1px dashed var(--chart-grid); position: relative; }
        .chart-gridline-label { position: absolute; right: 4px; top: -18px; font-size: 0.75rem; color: var(--text-muted); font-family: monospace; }
        .professional-bar-chart { position: relative; display: flex; justify-content: space-around; align-items: flex-end; height: 180px; border-bottom: 2px solid var(--border); padding-bottom: 2px; }
        .prof-bar-container { display: flex; flex-direction: column; align-items: center; width: 20%; position: relative; }
        .prof-bar-track { width: 40px; height: 100%; background: var(--chart-bar-bg); border-radius: 6px 6px 0 0; display: flex; align-items: flex-end; }
        .prof-bar-fill { width: 100%; border-radius: 6px 6px 0 0; background: linear-gradient(180deg, var(--accent) 0%, rgba(0,163,255,0.6) 100%); transition: height 0.5s ease-out; min-height: 2px; }
        .prof-bar-fill.car-color { background: linear-gradient(180deg, #f87171 0%, rgba(248,113,113,0.6) 100%); }
        .prof-bar-fill.bus-color { background: linear-gradient(180deg, #fb923c 0%, rgba(251,146,60,0.6) 100%); }
        .prof-bar-fill.train-color { background: linear-gradient(180deg, #4ade80 0%, rgba(74,222,128,0.6) 100%); }
        .prof-bar-label { font-size: 1rem; color: var(--text-main); margin-top: 0.75rem; }
        .prof-bar-value { font-size: 0.85rem; color: var(--text-muted); font-family: monospace; margin-bottom: 0.25rem; font-weight: bold; }

        .calculator-section {
          background: var(--card-bg); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--border); border-radius: 12px; padding: 2rem;
        }
        .calculator-grid { display: grid; grid-template-columns: 1.3fr 0.9fr; gap: 2rem; }
        .inputs-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem; }
        .input-box { display: flex; flex-direction: column; gap: 0.5rem; }
        .input-box label { font-size: 0.9rem; color: var(--text-muted); font-weight: 600; }
        .input-box input, .input-box select { background: rgba(11,15,25,0.4); border: 1px solid var(--border); padding: 0.75rem; border-radius: 8px; color: var(--text-main); outline: none; font-size: 1rem; }
        .input-box input:focus, .input-box select:focus { border-color: var(--accent); }
        .calculate-btn { width: 100%; background-color: var(--accent); color: white; border: none; padding: 0.85rem; border-radius: 8px; font-weight: bold; cursor: pointer; margin-bottom: 0.75rem; font-size: 1rem; transition: background 0.2s; }
        .calculate-btn:hover { background-color: var(--accent-hover); }
        .log-btn-rewards { width: 100%; background-color: #10b981; color: white; border: none; padding: 0.85rem; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 1rem; transition: background 0.2s; }
        .log-btn-rewards:hover { background-color: #059669; }
        .log-btn-rewards:disabled { background-color: var(--border); color: var(--text-muted); cursor: not-allowed; }

        .settings-block { border-bottom: 1px solid var(--border); padding-bottom: 1.5rem; margin-bottom: 1.5rem; }
        .settings-block h3 { font-size: 1.3rem; margin-bottom: 1rem; color: var(--text-main); }
        .settings-row-item { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; }
        .settings-row-item label { font-size: 1.05rem; color: var(--text-main); }
        .settings-row-item input[type="text"], .settings-row-item select { background: rgba(11,15,25,0.4); border: 1px solid var(--border); padding: 0.75rem; border-radius: 8px; color: var(--text-main); width: 300px; font-size: 1rem; }
        .action-button-group { display: flex; gap: 1rem; margin-top: 1.5rem; }
        .settings-action-btn { background: transparent; border: 2px solid var(--border); color: var(--text-main); padding: 0.75rem 1.5rem; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 1rem; transition: all 0.2s; }
        .settings-action-btn:hover { background: rgba(255,255,255,0.05); border-color: var(--text-muted); }
        .btn-danger { color: #f87171; border-color: #f87171; }
        .btn-danger:hover { background: rgba(248,113,113,0.1); border-color: #f87171; }
        .progress-bar-container { width: 100%; height: 14px; background: var(--chart-bar-bg); border-radius: 7px; overflow: hidden; margin-top: 0.75rem; border: 1px solid var(--border); }
        .progress-bar-fill { height: 100%; transition: width 0.6s ease-in-out, background-color 0.3s; }
        .right-inner-card { background: rgba(11,15,25,0.5); border: 1px solid var(--border); padding: 1.5rem; border-radius: 12px; }

        /* ── Analytics-specific styles ── */
        .analytics-stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
        .analytics-mini-card {
          background: rgba(41, 75, 152, 0.5); border: 1px solid var(--border);
          border-radius: 10px; padding: 1rem 1.25rem;
        }
        .analytics-mini-card .mini-label { font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600; margin-bottom: 0.35rem; }
        .analytics-mini-card .mini-value { font-size: 1.5rem; font-weight: 800; }
        .analytics-mini-card .mini-sub { font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem; }

        .analytics-legend { display: flex; gap: 1.5rem; align-items: center; margin-top: 0.75rem; flex-wrap: wrap; }
        .legend-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 5px; }

        .day-breakdown-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.75rem; margin-top: 1.5rem; }
        .day-breakdown-card {
          background: rgba(11,15,25,0.4); border: 1px solid var(--border);
          border-radius: 10px; padding: 0.85rem 0.6rem; text-align: center;
          transition: border-color 0.2s;
        }
        .day-breakdown-card.weekend-card { border-color: rgba(251,191,36,0.25); background: rgba(251,191,36,0.04); }
        .day-breakdown-card.over-budget { border-color: rgba(248,113,113,0.4); }
        .day-breakdown-card.under-budget { border-color: rgba(52,211,153,0.3); }
        .day-breakdown-card.no-data { opacity: 0.5; }
        .day-name { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.35rem; }
        .day-emission-val { font-size: 1.1rem; font-weight: 800; }
        .day-date-lbl { font-size: 0.68rem; color: var(--text-muted); margin-top: 0.2rem; }
        .day-insight-lbl { font-size: 0.68rem; margin-top: 0.4rem; line-height: 1.3; color: var(--text-muted); }

        .weekend-vs-weekday { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1.5rem; }
        .compare-card {
          background: rgba(11,15,25,0.4); border: 1px solid var(--border);
          border-radius: 10px; padding: 1.1rem 1.25rem;
        }
        .compare-card h4 { font-size: 0.9rem; font-weight: 700; margin-bottom: 0.5rem; }
        .compare-bar-track { height: 8px; background: rgba(30,41,59,0.7); border-radius: 4px; overflow: hidden; margin-top: 0.4rem; }
        .compare-bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s; }
      `}</style>

      {isAuthenticated ? (
        <div className="dashboard-layout">
          {toast && <div className="toast-popup">🔔 {toast}</div>}

          <aside className="sidebar">
            <div>
              <div className="brand-title">🌲 ECOTRACK</div>
              <nav className="nav-menu">
                {(['Dashboard', 'Rewards', 'Analytics', 'AI Insights', 'Air Quality', 'Settings'] as const).map((tab, i) => {
                  const icons = ['🏠', '🏆', '📊', '💡', '💨', '⚙️'];
                  return (
                    <div key={tab} className={`nav-item ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                      <span>{icons[i]} {tab}</span>
                    </div>
                  );
                })}
              </nav>
            </div>
            <div className="sidebar-utilities">
              <button className="theme-toggle-btn" onClick={() => setIsDarkMode(!isDarkMode)}>
                {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
              </button>
              <div className="user-profile">
                <div className="avatar">{userName ? userName.substring(0, 2) : 'US'}</div>
                <div>
                  <p style={{ fontWeight: 'bold' }}>{userName || 'User'}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Eco Tier Elite</p>
                </div>
              </div>
            </div>
          </aside>

          <main className="main-content">
            {activeTab === 'Dashboard' && (
              <>
                <div className="dashboard-welcome">
                  <h1>Welcome Back, {userName || 'Explorer'}!</h1>
                  <p>Your environmental carbon metrics are fully synced. Tracking threshold: <strong>{dailyBudget} kg CO₂</strong>.</p>
                  <div className="live-calendar-ticker">
                    <div className="date-badge">🗓️ {currentDayOfWeek}, {currentCalendarDate}</div>
                    <div className="time-badge">⏱️ {systemTime.toLocaleTimeString()}</div>
                  </div>
                </div>

                <header className="top-stats">
                  <div className="stat-card"><span>Eco Score</span><h2 className={getScoreColorClass(dynamicEcoScore)}>{dynamicEcoScore}/100</h2></div>
                  <div className="stat-card"><span>Allocated Share</span><h2>{totalEmissions} kg</h2></div>
                  <div className="stat-card"><span>Active Streak</span><h2 className="text-orange">🔥 {streakCount} Days</h2></div>
                  <div className="stat-card"><span>Eco Points Balance</span><h2 className="text-blue">🪙 {ecoPoints}</h2></div>
                </header>

                <section className="calculator-section">
                  <h2>Shared Footprint Allocation Engine</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>Log calculations under your allowance profile to grow your consecutive streak progression.</p>
                  <div className="calculator-grid" style={{ marginTop: '1.5rem' }}>
                    <div>
                      <div className="inputs-row">
                        <div className="input-box"><label>🚗 Car Distance (km)</label><input type="number" placeholder="0" value={carTravel} onChange={e => setCarTravel(e.target.value)} /></div>
                        <div className="input-box"><label>👥 Car Occupants (Riders)</label><input type="number" min="1" value={carOccupants} onChange={e => setCarOccupants(e.target.value)} /></div>
                      </div>
                      <div className="inputs-row">
                        <div className="input-box"><label>🚌 Bus Distance (km)</label><input type="number" placeholder="0" value={busTravel} onChange={e => setBusTravel(e.target.value)} /></div>
                        <div className="input-box">
                          <label>📈 Bus Crowdedness Profile</label>
                          <select value={busLoad} onChange={e => setBusLoad(e.target.value)}>
                            <option value="empty">Near Empty (High Share Penalty)</option>
                            <option value="average">Standard Shared Average</option>
                            <option value="crowded">Highly Crowded (Peak Efficiency)</option>
                          </select>
                        </div>
                      </div>
                      <div className="inputs-row">
                        <div className="input-box"><label>🚂 Train Distance (km)</label><input type="number" placeholder="0" value={trainTravel} onChange={e => setTrainTravel(e.target.value)} /></div>
                        <div className="input-box">
                          <label>📉 Train Capacity Distribution</label>
                          <select value={trainLoad} onChange={e => setTrainLoad(e.target.value)}>
                            <option value="empty">Off-Peak Empty</option>
                            <option value="average">Standard Capacity Split</option>
                            <option value="crowded">Peak Commute Efficiency</option>
                          </select>
                        </div>
                      </div>
                      <div className="inputs-row">
                        <div className="input-box"><label>⚡ Electricity (kWh)</label><input type="number" placeholder="0" value={electricity} onChange={e => setElectricity(e.target.value)} /></div>
                        <div className="input-box"><label>🔥 Natural Gas (m³)</label><input type="number" placeholder="0" value={naturalGas} onChange={e => setNaturalGas(e.target.value)} /></div>
                      </div>
                      <button className="calculate-btn" onClick={() => addNotification('Allocation computations synchronized instantly.', 'info')}>Re-Calculate Real-time Allocations 🔄</button>
                      <button className="log-btn-rewards" disabled={hasLoggedToday} onClick={handleLogDailyFootprint}>
                        {hasLoggedToday ? '✓ Carbon Data Synchronized for Today' : '💾 Commit & Log Daily Footprint Asset'}
                      </button>
                    </div>
                    <div>
                      <div className="right-inner-card">
                        <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Daily Allotted Carbon Budget Allowance</h3>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Target Threshold Limit</span>
                          <span style={{ fontWeight: 'bold' }}>{totalEmissions} / {dailyBudget} kg CO₂</span>
                        </div>
                        <div className="progress-bar-container">
                          <div className="progress-bar-fill" style={{ width: `${Math.min(100, (totalEmissions / dailyBudget) * 100)}%`, backgroundColor: totalEmissions > dailyBudget ? '#f87171' : '#4ade80' }} />
                        </div>
                        <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: totalEmissions > dailyBudget ? '#f87171' : 'var(--text-muted)' }}>
                          {totalEmissions > dailyBudget ? '⚠️ You have exceeded your daily configuration allowance.' : '✓ You are operating within optimal threshold limits.'}
                        </p>
                      </div>
                      <div className="right-inner-card" style={{ marginTop: '1.5rem' }}>
                        <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Transit Share Comparison</h3>
                        <div className="chart-wrapper">
                          <div className="chart-gridline-container">
                            <div className="chart-gridline"><span className="chart-gridline-label">MAX ({maxTransitValue} kg)</span></div>
                            <div className="chart-gridline"></div>
                          </div>
                          <div className="professional-bar-chart">
                            <div className="prof-bar-container">
                              <span className="prof-bar-value">{carEmissions}</span>
                              <div className="prof-bar-track"><div className="prof-bar-fill car-color" style={{ height: `${(carEmissions / maxTransitValue) * 100}%` }}></div></div>
                              <span className="prof-bar-label">🚗</span>
                            </div>
                            <div className="prof-bar-container">
                              <span className="prof-bar-value">{busEmissions}</span>
                              <div className="prof-bar-track"><div className="prof-bar-fill bus-color" style={{ height: `${(busEmissions / maxTransitValue) * 100}%` }}></div></div>
                              <span className="prof-bar-label">🚌</span>
                            </div>
                            <div className="prof-bar-container">
                              <span className="prof-bar-value">{trainEmissions}</span>
                              <div className="prof-bar-track"><div className="prof-bar-fill train-color" style={{ height: `${(trainEmissions / maxTransitValue) * 100}%` }}></div></div>
                              <span className="prof-bar-label">🚂</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === 'Rewards' && (
              <section className="rewards-panel">
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '2rem' }}>🏆 Sustainability Achievements Hub</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginTop: '0.5rem' }}>Tracking configurations linked under user profile: <strong style={{ color: 'var(--text-main)' }}>{userName}</strong></p>
                </div>
                <div className="top-stats" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '2rem' }}>
                  <div className="stat-card" style={{ textAlign: 'center' }}>
                    <span>Current Multiplier Record</span>
                    <h3 style={{ fontSize: '3.5rem', color: '#fb923c', margin: '0.5rem 0 0 0' }}>🔥 {streakCount}</h3>
                    <span style={{ fontSize: '1rem', textTransform: 'none' }}>Consecutive Days Logged</span>
                  </div>
                  <div className="stat-card" style={{ textAlign: 'center' }}>
                    <span>System Balance Account</span>
                    <h3 style={{ fontSize: '3.5rem', color: '#00a3ff', margin: '0.5rem 0 0 0' }}>🪙 {ecoPoints}</h3>
                    <span style={{ fontSize: '1rem', textTransform: 'none' }}>Total Earned Eco Points</span>
                  </div>
                </div>
                <h3 style={{ fontSize: '1.4rem' }}>Available Badges Matrix</h3>
                <div className="rewards-showcase-grid">
                  {rewardsBadges.map(badge => {
                    const isUnlocked = unlockedBadgeIds.includes(badge.id);
                    return (
                      <div key={badge.id} className={`badge-reward-card ${isUnlocked ? 'unlocked' : ''}`}>
                        <div className="badge-reward-icon">{badge.icon}</div>
                        <h4>{badge.title}</h4>
                        <p>{badge.description}</p>
                        <span className={`badge-status-lbl ${isUnlocked ? 'unlocked-style' : 'locked-style'}`}>
                          {isUnlocked ? '✓ Active' : `🔒 Goal: ${badge.condition}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ══════════════════════════ ANALYTICS TAB ══════════════════════════ */}
            {activeTab === 'Analytics' && (
              <div className="analytics-panel">

                {/* Header */}
                <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem' }}>
                  <h2 style={{ fontSize: '1.75rem', color: 'var(--text-main)' }}>📊 Weekly Impact Summary</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.6 }}>
                    A rolling 7-day window — <strong style={{ color: 'var(--text-main)' }}>Monday through Sunday</strong> — automatically updated each day.
                    Bars in <span style={{ color: '#34d399' }}>green</span> are under your budget; <span style={{ color: '#f87171' }}>red</span> bars exceed it.
                    Weekend days (Sat & Sun) are marked with 🏖️ and typically show different patterns due to lower commute activity.
                    Hover any bar for a per-day insight.
                  </p>
                </div>

                {/* Summary KPI cards */}
                <div className="analytics-stat-grid">
                  <div className="analytics-mini-card">
                    <div className="mini-label">7-Day Average</div>
                    <div className="mini-value" style={{ color: weeklyAvg > dailyBudget ? '#f87171' : '#34d399' }}>
                      {weeklyAvg.toFixed(1)} kg
                    </div>
                    <div className="mini-sub">Daily budget: {dailyBudget} kg</div>
                  </div>
                  <div className="analytics-mini-card">
                    <div className="mini-label">Weekly Total</div>
                    <div className="mini-value" style={{ color: '#00a3ff' }}>{weekTotal.toFixed(1)} kg</div>
                    <div className="mini-sub">Across {loggedDays.length} logged day{loggedDays.length !== 1 ? 's' : ''}</div>
                  </div>
                  <div className="analytics-mini-card">
                    <div className="mini-label">Days Over Budget</div>
                    <div className="mini-value" style={{ color: daysOverBudget > 0 ? '#f87171' : '#34d399' }}>
                      {daysOverBudget} / {loggedDays.length}
                    </div>
                    <div className="mini-sub">{daysOverBudget === 0 ? 'All clear this week!' : 'Review flagged days below'}</div>
                  </div>
                  <div className="analytics-mini-card">
                    <div className="mini-label">Best Day</div>
                    <div className="mini-value" style={{ color: '#4ade80' }}>
                      {bestDay ? `${bestDay.date} · ${bestDay.emissions.toFixed(1)}kg` : '–'}
                    </div>
                    <div className="mini-sub">{worstDay ? `Worst: ${worstDay.date} · ${worstDay.emissions.toFixed(1)}kg` : 'No data yet'}</div>
                  </div>
                </div>

                {/* Main bar chart */}
                <div style={{ width: '100%', height: 300, background: 'rgba(39, 134, 153, 0.5)', padding: '1.25rem 1.5rem 0.75rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <ResponsiveContainer>
                    <BarChart data={history} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                      <XAxis
                        dataKey="date"
                        stroke="#64748b"
                        tick={(props) => {
                          const entry = history[props.index];
                          return (
                            <text x={props.x} y={props.y + 12} textAnchor="middle" fontSize={12} fill={entry?.isWeekend ? '#fbbf24' : '#64748b'} fontWeight={entry?.isWeekend ? 700 : 400}>
                              {entry?.isWeekend ? `${props.payload.value} 🏖` : props.payload.value}
                            </text>
                          );
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis stroke="#64748b" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip dailyBudget={dailyBudget} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                      <ReferenceLine
                        y={dailyBudget}
                        stroke="#fbbf24"
                        strokeDasharray="4 4"
                        label={{ value: `Budget (${dailyBudget}kg)`, fill: '#fbbf24', fontSize: 10, position: 'insideTopRight' }}
                      />
                      <Bar dataKey="emissions" radius={[6, 6, 0, 0]} barSize={36}>
                        {history.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.emissions === 0 ? '#1e293b' : entry.emissions > dailyBudget ? '#f87171' : '#34d399'}
                            opacity={entry.emissions === 0 ? 0.4 : 1}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend */}
                <div className="analytics-legend" style={{ marginTop: '0.75rem', paddingLeft: '0.25rem' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span className="legend-dot" style={{ background: '#34d399' }}></span>Under budget
                  </span>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span className="legend-dot" style={{ background: '#f87171' }}></span>Over budget
                  </span>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span className="legend-dot" style={{ background: '#1e293b', border: '1px solid #334155' }}></span>No data
                  </span>
                  <span style={{ fontSize: '0.82rem', color: '#fbbf24' }}>
                    — — Budget line
                  </span>
                  <span style={{ fontSize: '0.82rem', color: '#fbbf24' }}>
                    🏖️ Weekend days
                  </span>
                </div>

                {/* Per-day breakdown cards */}
                <div style={{ marginTop: '1.75rem' }}>
                  <h3 style={{ fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                    Day-by-Day Breakdown
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Each card shows that day's emissions and a short contextual note. Weekend cards have a gold tint — they often reflect leisure travel or home energy use rather than commuting.
                  </p>
                  <div className="day-breakdown-grid">
                    {history.map((entry, i) => {
                      const statusClass = entry.emissions === 0 ? 'no-data' : entry.emissions > dailyBudget ? 'over-budget' : 'under-budget';
                      const emColor = entry.emissions === 0 ? 'var(--text-muted)' : entry.emissions > dailyBudget ? '#f87171' : '#34d399';
                      return (
                        <div key={i} className={`day-breakdown-card ${entry.isWeekend ? 'weekend-card' : ''} ${statusClass}`}>
                          <div className="day-name" style={{ color: entry.isWeekend ? '#fbbf24' : 'var(--text-muted)' }}>
                            {entry.date}{entry.isWeekend ? ' 🏖' : ''}
                          </div>
                          <div className="day-emission-val" style={{ color: emColor }}>
                            {entry.emissions > 0 ? `${entry.emissions.toFixed(1)}` : '—'}
                          </div>
                          {entry.emissions > 0 && <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>kg CO₂</div>}
                          <div className="day-date-lbl">{entry.fullDate.slice(5)}</div>
                          <div className="day-insight-lbl">{getDayInsight(entry, dailyBudget)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Weekend vs Weekday comparison */}
                <div style={{ marginTop: '1.75rem' }}>
                  <h3 style={{ fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                    Weekend vs Weekday Pattern
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Comparing your average emissions on working days vs rest days helps identify whether your footprint is driven by commuting or home energy habits.
                  </p>
                  <div className="weekend-vs-weekday">
                    <div className="compare-card">
                      <h4 style={{ color: '#64748b' }}>📅 Weekday Average</h4>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: weekdayAvg > dailyBudget ? '#f87171' : '#34d399' }}>
                        {weekdayAvg > 0 ? `${weekdayAvg.toFixed(1)} kg` : '— kg'}
                      </div>
                      <div className="compare-bar-track">
                        <div className="compare-bar-fill" style={{ width: `${Math.min(100, (weekdayAvg / (dailyBudget * 1.5)) * 100)}%`, background: '#34d399' }} />
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Mon – Fri · {weekdayDays.filter(d => d.emissions > 0).length} days logged
                      </div>
                    </div>
                    <div className="compare-card">
                      <h4 style={{ color: '#fbbf24' }}>🏖️ Weekend Average</h4>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: weekendAvg > dailyBudget ? '#f87171' : '#34d399' }}>
                        {weekendAvg > 0 ? `${weekendAvg.toFixed(1)} kg` : '— kg'}
                      </div>
                      <div className="compare-bar-track">
                        <div className="compare-bar-fill" style={{ width: `${Math.min(100, (weekendAvg / (dailyBudget * 1.5)) * 100)}%`, background: '#fbbf24' }} />
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Sat & Sun · {weekendDays.filter(d => d.emissions > 0).length} days logged
                      </div>
                    </div>
                  </div>
                  {weekendAvg > 0 && weekdayAvg > 0 && (
                    <div style={{ marginTop: '1rem', padding: '0.85rem 1.1rem', background: 'rgba(11,15,25,0.4)', border: '1px solid var(--border)', borderRadius: '10px', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      {weekendAvg > weekdayAvg
                        ? `📌 Your weekend emissions average is ${(weekendAvg - weekdayAvg).toFixed(1)} kg higher than weekdays. This likely reflects leisure driving, home cooking, or higher energy use at home. Consider greener weekend activities or pre-cooling/pre-heating your home.`
                        : weekdayAvg > weekendAvg
                        ? `📌 Your weekday emissions are ${(weekdayAvg - weekendAvg).toFixed(1)} kg higher on average — typical for commute-heavy work days. Switching to public transit even 2 days a week could significantly lower your weekday footprint.`
                        : `📌 Your weekday and weekend emissions are very similar. Your carbon footprint is likely driven by consistent home energy usage rather than commuting patterns.`
                      }
                    </div>
                  )}
                </div>

              </div>
            )}
            {/* ════════════════════════ END ANALYTICS TAB ════════════════════════ */}

            {activeTab === 'AI Insights' && (
              <section className="ai-insights-panel">
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '2rem' }}>💡 AI Strategic Environmental Analytics</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginTop: '0.5rem' }}>Real-time machine learning suggestions based on current logged configurations.</p>
                </div>
                <div className="stat-card" style={{ borderLeft: '4px solid var(--accent)' }}>
                  <h3 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>System Assessment: {dynamicEcoScore >= 80 ? 'Excellent' : dynamicEcoScore >= 50 ? 'Moderate' : 'Critical Action Needed'}</h3>
                  <p style={{ fontSize: '1rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                    Based on your calculated score of <strong>{dynamicEcoScore}/100</strong> and a total emission output of <strong>{totalEmissions} kg</strong>, the algorithm suggests focusing heavily on {transportTotal > energyTotal ? 'reducing vehicle dependency through carpooling or remote work' : 'lowering domestic utility consumption by optimizing thermostat settings and unplugging idle electronics'}.
                  </p>
                </div>
              </section>
            )}

            {activeTab === 'Air Quality' && (
              <section className="air-quality-panel">
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '2rem' }}>💨 Atmospheric Monitoring Stations</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginTop: '0.5rem' }}>Live telemetry feeds from regional environmental sensors.</p>
                </div>
                <div style={{ marginBottom: '2rem' }}>
                  <label style={{ fontSize: '1.1rem', fontWeight: '600', marginRight: '1rem' }}>Select Telemetry Node: </label>
                  <select value={selectedStation} onChange={e => setSelectedStation(e.target.value)} style={{ background: 'rgba(11,15,25,0.5)', color: 'var(--text-main)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: '8px', fontSize: '1rem', width: '300px' }}>
                    {Object.keys(airQualityStations).map(station => (<option key={station} value={station}>{station}</option>))}
                  </select>
                </div>
                <div className="stat-card" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'center' }}>
                  <div style={{ textAlign: 'center', borderRight: '1px solid var(--border)', paddingRight: '2rem' }}>
                    <span style={{ fontSize: '1.2rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 'bold' }}>Primary AQI Index</span>
                    <h3 className={currentAQI.colorClass} style={{ fontSize: '5rem', margin: '0.5rem 0' }}>{currentAQI.aqi}</h3>
                    <div style={{ display: 'inline-block', padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '20px', fontWeight: 'bold', fontSize: '1.1rem' }} className={currentAQI.colorClass}>Status: {currentAQI.status}</div>
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>Atmospheric Composition Breakdown</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                      {([
                        ['PM2.5 Particulates', currentAQI.pm25, 'µg/m³'],
                        ['PM10 Particulates', currentAQI.pm10, 'µg/m³'],
                        ['Nitrogen Dioxide (NO₂)', currentAQI.no2, 'ppb'],
                        ['Ground Ozone (O₃)', currentAQI.o3, 'ppb'],
                      ] as [string, number, string][]).map(([label, val, unit]) => (
                        <div key={label} style={{ background: 'rgba(11,15,25,0.4)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{label}</span>
                          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', marginTop: '0.25rem' }}>{val} <span style={{ fontSize: '0.9rem' }}>{unit}</span></div>
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>"{currentAQI.advice}"</p>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'Settings' && (
              <section className="settings-panel">
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '2rem' }}>⚙️ ECOTRACK Telemetry Control Panel</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginTop: '0.5rem' }}>Configure user profile strings, adjust thresholds, or download log history files.</p>
                </div>
                <div className="settings-block">
                  <h3>👤 Profile Customization</h3>
                  <div className="settings-row-item">
                    <label>Active Profile Username</label>
                    <input type="text" value={userName} onChange={(e) => handleUpdateNameInSettings(e.target.value)} />
                  </div>
                  <div className="settings-row-item">
                    <label>Linked Email Address</label>
                    <input type="text" value={userEmail} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                  </div>
                </div>
                <div className="settings-block">
                  <h3>📉 Target Allowances</h3>
                  <div className="settings-row-item" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '1rem' }}>
                    <label>Daily Ceiling Allowance Quota ({dailyBudget} kg)</label>
                    <input type="range" min="5" max="50" step="0.5" value={dailyBudget} onChange={(e) => handleUpdateBudget(e.target.value)} style={{ width: '100%', maxWidth: '400px', cursor: 'pointer' }} />
                  </div>
                </div>
                <div className="settings-block">
                  <h3>🔔 Communication Loops</h3>
                  <div className="settings-row-item" style={{ justifyContent: 'flex-start', gap: '1.5rem' }}>
                    <input type="checkbox" checked={prefNotifications} onChange={(e) => handleToggleNotifications(e.target.checked)} style={{ cursor: 'pointer', transform: 'scale(1.3)' }} />
                    <label>Enable Application Notification Popups</label>
                  </div>
                  <div className="settings-row-item" style={{ justifyContent: 'flex-start', gap: '1.5rem' }}>
                    <input type="checkbox" checked={prefWeeklyReport} onChange={(e) => handleToggleWeekly(e.target.checked)} style={{ cursor: 'pointer', transform: 'scale(1.3)' }} />
                    <label>Send Weekly Metrics Progress Report Audits</label>
                  </div>
                </div>
                <div className="settings-block" style={{ borderBottom: 'none', margin: 0, padding: 0 }}>
                  <h3>💾 Memory Functions</h3>
                  <div className="action-button-group">
                    <button className="settings-action-btn" onClick={handleExportData}>📥 Export Dynamic Metric Profile (CSV/JSON)</button>
                    <button className="settings-action-btn btn-danger" onClick={handleLogout}>🛑 Clear Memory Storage & End Session</button>
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      ) : (
        <div className="login-page">
          <div className="login-container">
            <h2 style={{ marginBottom: '0.5rem', textAlign: 'center', fontSize: '2.2rem', color: '#10b981' }}>🌲 ECOTRACK</h2>
            <p style={{ color: '#94a3b8', fontSize: '1rem', textAlign: 'center', marginBottom: '2.5rem' }}>Establish your tracking workspace profile metrics framework.</p>
            <form className="login-form" onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label>Display Username / Full Name</label>
                <input type="text" placeholder="e.g. Alex Green" value={userName} onChange={e => setUserName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" placeholder="alex@domain.com" value={userEmail} onChange={e => setUserEmail(e.target.value)} required />
              </div>
              <button type="submit" className="login-btn">Initialize App Session</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
