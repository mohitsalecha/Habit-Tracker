import React, { useState, useMemo, useEffect } from 'react';
import {
    CheckCircle2,
    Circle,
    ChevronLeft,
    ChevronRight,
    BarChart3,
    Calendar,
    Plus,
    Trash2,
    Settings,
    Flame,
    TrendingUp,
    Target,
    LayoutDashboard,
    Check,
    RefreshCcw,
    Save,
    Zap,
    Lock,
    User,
    LogOut,
    ArrowRight,
    Sun,
    Moon
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
    Cell
} from 'recharts';

// --- Encryption Utility ---
// Simple XOR-based encryption using username as key for simulation of requested behavior
const encryptPassword = (password, key) => {
    const textToChars = (text) => text.split('').map((c) => c.charCodeAt(0));
    const byteHex = (n) => ("0" + Number(n).toString(16)).slice(-2);
    const applySaltToChar = (code) => textToChars(key).reduce((a, b) => a ^ b, code);

    return password
        .split('')
        .map(textToChars)
        .map(applySaltToChar)
        .map(byteHex)
        .join('');
};

// --- Constants ---
const DEFAULT_HABITS = [
    { id: '1', name: 'Wake up at 5:00 AM', category: 'Productivity', color: '#10b981' },
    { id: '2', name: 'Morning Gym Session', category: 'Health', color: '#3b82f6' },
    { id: '3', name: 'Reading (30 mins)', category: 'Learning', color: '#f59e0b' },
    { id: '4', name: 'Drink 2L Water', category: 'Health', color: '#06b6d4' },
    { id: '5', name: 'Meditate (15 mins)', category: 'Productivity', color: '#8b5cf6' },
    { id: '6', name: 'Track Expenses', category: 'Finance', color: '#ec4899' },
];

const CATEGORIES = ['Health', 'Learning', 'Finance', 'Productivity', 'Digital Detox'];

const App = () => {
    // --- Auth State ---
    const [user, setUser] = useState(() => {
        const savedSession = localStorage.getItem('habit_flow_session');
        return savedSession ? JSON.parse(savedSession) : null;
    });
    const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [authError, setAuthError] = useState('');

    // --- Main App State ---
    const [view, setView] = useState('daily');
    const [currentDate, setCurrentDate] = useState(new Date());

    // Storage Keys per User
    const STORAGE_KEYS = useMemo(() => ({
        HABITS: `habit_flow_habits_${user?.username}`,
        COMPLETIONS: `habit_flow_completions_${user?.username}`
    }), [user]);

    const [habits, setHabits] = useState([]);
    const [completions, setCompletions] = useState({});
    const [newHabitName, setNewHabitName] = useState('');
    const [newHabitCategory, setNewHabitCategory] = useState(CATEGORIES[3]);
    const [showSaveFeedback, setShowSaveFeedback] = useState(false);

    // --- Theme State ---
    const [isDark, setIsDark] = useState(() => {
        const savedTheme = localStorage.getItem('habit_flow_theme');
        return savedTheme === 'dark';
    });

    useEffect(() => {
        if (isDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('habit_flow_theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('habit_flow_theme', 'light');
        }
    }, [isDark]);

    // Modal State
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: null,
        type: 'danger'
    });

    // Load user data on login or session restore
    useEffect(() => {
        if (user) {
            const savedHabits = localStorage.getItem(STORAGE_KEYS.HABITS);
            setHabits(savedHabits ? JSON.parse(savedHabits) : DEFAULT_HABITS);
            const savedComps = localStorage.getItem(STORAGE_KEYS.COMPLETIONS);
            setCompletions(savedComps ? JSON.parse(savedComps) : {});
        }
    }, [user, STORAGE_KEYS]);

    // --- Auth Logic ---
    const handleAuth = (e) => {
        e.preventDefault();
        setAuthError('');
        const users = JSON.parse(localStorage.getItem('habit_flow_users') || '{}');
        const { username, password } = formData;

        if (!username || !password) {
            setAuthError('Please fill in all fields.');
            return;
        }

        const encrypted = encryptPassword(password, username);

        if (authMode === 'register') {
            if (users[username]) {
                setAuthError('Username already exists.');
                return;
            }
            users[username] = encrypted;
            localStorage.setItem('habit_flow_users', JSON.stringify(users));
            setAuthMode('login');
            alert('Registration successful! Please login.');
        } else {
            if (users[username] === encrypted) {
                const session = { username, loginTime: Date.now() };
                localStorage.setItem('habit_flow_session', JSON.stringify(session));
                setUser(session);
            } else {
                setAuthError('Invalid username or password.');
            }
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('habit_flow_session');
        setUser(null);
        setFormData({ username: '', password: '' });
        setHabits([]);
        setCompletions({});
        setAuthError('');
        setView('daily');
    };

    const handleClearData = () => {
        setModalConfig({
            isOpen: true,
            title: 'Clear All Progress?',
            message: 'This will reset all your habit completions and habits to default. This action cannot be undone.',
            type: 'danger',
            onConfirm: () => {
                localStorage.removeItem(STORAGE_KEYS.HABITS);
                localStorage.removeItem(STORAGE_KEYS.COMPLETIONS);
                setHabits(DEFAULT_HABITS);
                setCompletions({});
                setModalConfig(prev => ({ ...prev, isOpen: false }));
            }
        });
    };

    const handleDeleteAccount = () => {
        setModalConfig({
            isOpen: true,
            title: 'Delete Account Permanently?',
            message: 'CRITICAL: This will permanently delete your account and all associated data from the system. You will be logged out immediately.',
            type: 'critical',
            onConfirm: () => {
                const users = JSON.parse(localStorage.getItem('habit_flow_users') || '{}');
                delete users[user.username];
                localStorage.setItem('habit_flow_users', JSON.stringify(users));
                localStorage.removeItem(STORAGE_KEYS.HABITS);
                localStorage.removeItem(STORAGE_KEYS.COMPLETIONS);
                setModalConfig(prev => ({ ...prev, isOpen: false }));
                handleLogout();
            }
        });
    };

    // --- Persistence Effects ---
    useEffect(() => {
        if (user && habits.length > 0) {
            localStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(habits));
        }
    }, [habits, STORAGE_KEYS, user]);

    useEffect(() => {
        if (user) {
            localStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(completions));
            setShowSaveFeedback(true);
            const timer = setTimeout(() => setShowSaveFeedback(false), 1500);
            return () => clearTimeout(timer);
        }
    }, [completions, STORAGE_KEYS, user]);

    // --- Date Helpers ---
    const daysInMonth = useMemo(() => {
        return new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    }, [currentDate]);

    const monthName = currentDate.toLocaleString('default', { month: 'long' });
    const yearNum = currentDate.getFullYear();

    const formatDateKey = (year, month, day) => {
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    };

    const weeksOfMonth = useMemo(() => {
        const weeks = [];
        let currentWeek = [];
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(yearNum, currentDate.getMonth(), day);
            currentWeek.push(day);
            if (date.getDay() === 6 || day === daysInMonth) {
                weeks.push(currentWeek);
                currentWeek = [];
            }
        }
        return weeks;
    }, [daysInMonth, currentDate, yearNum]);

    // --- Logic Functions ---
    const toggleHabit = (day, habitId) => {
        const key = `${formatDateKey(yearNum, currentDate.getMonth(), day)}:${habitId}`;
        setCompletions(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const getDayCompletionRate = (day) => {
        const dateStr = formatDateKey(yearNum, currentDate.getMonth(), day);
        const completed = habits.filter(h => completions[`${dateStr}:${h.id}`]).length;
        return habits.length ? (completed / habits.length) * 100 : 0;
    };

    const calculateStreak = (habitId) => {
        let streak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        for (let i = 0; i < 365; i++) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            const k = `${formatDateKey(d.getFullYear(), d.getMonth(), d.getDate())}:${habitId}`;
            if (completions[k]) streak++;
            else { if (i === 0) continue; break; }
        }
        return streak;
    };

    const chartData = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => ({
        day: i + 1,
        completion: Math.round(getDayCompletionRate(i + 1))
    })), [completions, habits, daysInMonth, currentDate]);

    const habitComparisonData = useMemo(() => habits.map(h => {
        let count = 0;
        for (let i = 1; i <= daysInMonth; i++) {
            if (completions[`${formatDateKey(yearNum, currentDate.getMonth(), i)}:${h.id}`]) count++;
        }
        return {
            name: h.name,
            val: (count / daysInMonth) * 100,
            color: h.color
        };
    }).sort((a, b) => b.val - a.val), [habits, completions, daysInMonth, currentDate]);

    // --- Auth Render ---
    if (!user) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 font-sans transition-colors duration-300">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                    <div className="p-8 pb-0 text-center">
                        <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white shadow-lg">
                            <Target size={32} />
                        </div>
                        <h2 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">HabitFlow</h2>
                        <p className="text-slate-400 dark:text-slate-500 font-medium mt-1">Personalized Productivity</p>
                    </div>

                    <form onSubmit={handleAuth} className="p-8 space-y-4">
                        {authError && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-bold border border-red-100">{authError}</div>}

                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 ml-1">Username</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={18} />
                                <input
                                    type="text"
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800 dark:text-slate-100"
                                    placeholder="Your username"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 ml-1">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={18} />
                                <input
                                    type="password"
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800 dark:text-slate-100"
                                    placeholder="Your password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                        </div>

                        <button type="submit" className="w-full py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-lg hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 mt-4">
                            {authMode === 'login' ? 'Sign In' : 'Register Account'}
                            <ArrowRight size={18} />
                        </button>
                    </form>

                    <div className="px-8 pb-8 text-center">
                        <button
                            onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError(''); }}
                            className="text-xs font-bold text-slate-400 hover:text-emerald-600 uppercase tracking-widest transition-colors"
                        >
                            {authMode === 'login' ? "Don't have an account? Register" : "Already have an account? Login"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // --- Main Dashboard Render ---
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans pb-20 transition-colors duration-300">
            <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="bg-emerald-600 p-1.5 rounded-lg text-white"><Target size={20} /></div>
                    <h1 className="font-bold text-xl tracking-tight hidden sm:block">HabitFlow</h1>
                </div>

                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button onClick={() => setView('daily')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${view === 'daily' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Tracker</button>
                    <button onClick={() => setView('analysis')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${view === 'analysis' ? 'bg-white dark:bg-slate-700 shadow-sm text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Insights</button>
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden md:block text-right">
                        <p className="text-[9px] font-black uppercase text-slate-400">User</p>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{user.username}</p>
                    </div>
                    <button
                        onClick={() => setIsDark(!isDark)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
                        title={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
                    >
                        {isDark ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    <button onClick={() => setView('settings')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400"><Settings size={20} /></button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto p-4 md:p-6 mt-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <h2 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">{monthName} <span className="text-emerald-600 dark:text-emerald-500">{yearNum}</span></h2>
                    <div className="flex gap-2">
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"><ChevronLeft size={20} /></button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Current Month</button>
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"><ChevronRight size={20} /></button>
                    </div>
                </div>

                {view === 'daily' && (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-8">
                            {weeksOfMonth.map((week, idx) => {
                                const weekAvg = Math.round(week.reduce((acc, day) => acc + getDayCompletionRate(day), 0) / week.length);
                                return (
                                    <div key={idx} className="bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block mb-1">Week {idx + 1}</span>
                                        <span className="text-sm font-black text-slate-700 dark:text-slate-200">{weekAvg}%</span>
                                        <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                                            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${weekAvg}%` }}></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden text-slate-800 dark:text-slate-200">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800">
                                            <th className="sticky left-0 bg-slate-50/50 dark:bg-slate-950/50 z-10 p-5 text-left border-r border-slate-200 dark:border-slate-800 min-w-[200px] font-black uppercase text-[10px] text-slate-400 dark:text-slate-500 tracking-widest">Habit Mastery</th>
                                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
                                                <th key={day} className="p-2 min-w-[44px] text-[10px] font-black text-slate-400 dark:text-slate-500">{day}</th>
                                            ))}
                                            <th className="p-4 font-black uppercase text-[10px] text-slate-400 dark:text-slate-500">Rate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {habits.map(habit => {
                                            let doneCount = 0;
                                            for (let i = 1; i <= daysInMonth; i++) {
                                                if (completions[`${formatDateKey(yearNum, currentDate.getMonth(), i)}:${habit.id}`]) doneCount++;
                                            }
                                            const rate = Math.round((doneCount / daysInMonth) * 100);
                                            return (
                                                <tr key={habit.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                    <td className="sticky left-0 bg-white dark:bg-slate-900 z-10 p-5 border-b border-r border-slate-200 dark:border-slate-800">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-2 h-2 rounded-full" style={{ background: habit.color }}></div>
                                                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{habit.name}</span>
                                                                </div>
                                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-4">{habit.category?.toLowerCase()}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1 text-[10px] font-black text-orange-500 bg-orange-50 dark:bg-orange-950/30 px-2 py-1 rounded-full"><Flame size={10} fill="currentColor" /> {calculateStreak(habit.id)}</div>
                                                        </div>
                                                    </td>
                                                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                                                        const k = `${formatDateKey(yearNum, currentDate.getMonth(), day)}:${habit.id}`;
                                                        const isDone = completions[k];
                                                        return (
                                                            <td key={day} className="p-1 border-b border-slate-100 dark:border-slate-800 text-center">
                                                                <button onClick={() => toggleHabit(day, habit.id)} className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${isDone ? 'bg-emerald-500 text-white shadow-lg' : 'bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 hover:border-emerald-100 dark:hover:border-emerald-900 hover:bg-emerald-50/30'}`}>
                                                                    {isDone ? <Check size={18} strokeWidth={4} /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600"></div>}
                                                                </button>
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="p-4 border-b border-slate-200 dark:border-slate-800 text-center font-black text-xs text-slate-500 dark:text-slate-400">{rate}%</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}

                {view === 'analysis' && (
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
                            <h3 className="text-lg font-black text-slate-800 dark:text-white mb-8 flex items-center gap-2"><TrendingUp className="text-emerald-500" /> Monthly Consistency</h3>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs><linearGradient id="colorC" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.2} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient></defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#1e293b" : "#f1f5f9"} />
                                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: isDark ? '#64748b' : '#94a3b8' }} />
                                        <YAxis axisLine={false} tickLine={false} unit="%" tick={{ fontSize: 10, fill: isDark ? '#64748b' : '#94a3b8' }} />
                                        <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', color: isDark ? '#f1f5f9' : '#0f172a' }} />
                                        <Area type="monotone" dataKey="completion" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorC)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
                                <h3 className="font-black text-slate-800 dark:text-white mb-6">Habit Performance Ranking</h3>
                                <div className="h-[250px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={habitComparisonData} layout="vertical">
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: isDark ? '#cbd5e1' : '#334155' }} />
                                            <Bar dataKey="val" radius={[0, 4, 4, 0]} barSize={16}>
                                                {habitComparisonData.map((e, i) => <Cell key={i} fill={e.color} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
                                <h3 className="font-black text-slate-800 dark:text-white mb-6">Active Momentum</h3>
                                <div className="space-y-4">
                                    {habits.map(h => (
                                        <div key={h.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full" style={{ background: h.color }}></div>
                                                <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">{h.name}</span>
                                            </div>
                                            <div className="flex items-center gap-1 font-black text-lg text-slate-900 dark:text-white">
                                                {calculateStreak(h.id)} <Flame size={20} className="text-orange-500 fill-orange-500" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {view === 'settings' && (
                    <div className="max-w-2xl mx-auto space-y-6">
                        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
                            <div className="flex items-center justify-between mb-8">
                                <h3 className="text-xl font-black text-slate-800 dark:text-white">Account Management</h3>
                                <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white text-[10px] font-black uppercase rounded-xl hover:bg-slate-700 dark:hover:bg-slate-700 transition-all shadow-lg shadow-slate-200 dark:shadow-none"><LogOut size={14} /> Log Out</button>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <label className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 mb-2 block">New Habit</label>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <input
                                            type="text"
                                            placeholder="e.g. Meditate"
                                            className="md:col-span-2 px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-slate-800 dark:text-slate-100"
                                            value={newHabitName}
                                            onChange={(e) => setNewHabitName(e.target.value)}
                                        />
                                        <select
                                            className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-sm font-bold text-slate-600 dark:text-slate-400"
                                            value={newHabitCategory}
                                            onChange={(e) => setNewHabitCategory(e.target.value)}
                                        >
                                            {CATEGORIES.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button onClick={() => {
                                        if (!newHabitName) return;
                                        const n = {
                                            id: Date.now().toString(),
                                            name: newHabitName,
                                            category: newHabitCategory,
                                            color: '#' + Math.floor(Math.random() * 16777215).toString(16)
                                        };
                                        setHabits([...habits, n]);
                                        setNewHabitName('');
                                    }} className="w-full mt-3 py-3 bg-emerald-600 text-white font-black rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-100 dark:shadow-none flex items-center justify-center gap-2">
                                        <Plus size={18} /> Add Habit
                                    </button>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 mb-2 block">Habit List</label>
                                    {habits.map(h => (
                                        <div key={h.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-700 dark:text-slate-200">{h.name}</span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{h.category?.toLowerCase()}</span>
                                            </div>
                                            <button onClick={() => setHabits(habits.filter(hab => hab.id !== h.id))} className="text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="bg-red-50/50 dark:bg-red-950/20 p-8 rounded-3xl border border-red-100 dark:border-red-900/30 shadow-xl shadow-red-50/50 dark:shadow-none">
                            <h3 className="text-lg font-black text-red-800 dark:text-red-400 mb-4 flex items-center gap-2 uppercase tracking-tighter">
                                <Zap size={18} className="fill-red-500 text-red-500" /> Danger Zone
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button
                                    onClick={handleClearData}
                                    className="flex items-center justify-center gap-2 p-4 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-red-50 dark:hover:bg-red-950/40 transition-all shadow-sm"
                                >
                                    <RefreshCcw size={16} /> Clear Progress
                                </button>
                                <button
                                    onClick={handleDeleteAccount}
                                    className="flex items-center justify-center gap-2 p-4 bg-red-600 text-white text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-200 dark:shadow-none"
                                >
                                    <Trash2 size={16} /> Delete Account
                                </button>
                            </div>
                            <p className="mt-4 text-[9px] font-bold text-red-400 dark:text-red-500/60 uppercase text-center tracking-widest">
                                Warning: These actions are permanent and cannot be reversed.
                            </p>
                        </div>
                    </div>
                )}
            </main>

            {showSaveFeedback && (
                <div className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-2xl backdrop-blur-md z-50">
                    <Save size={12} className="text-emerald-400" /> Progress Synced to LocalDB
                </div>
            )}

            <footer className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-2 flex items-center justify-between text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest z-40">
                <div>Session ID: {user?.username}</div>
                <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>Status: Encrypted LocalDB Active</div>
            </footer>

            {/* Custom Confirmation Modal */}
            {modalConfig.isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-8 text-center">
                            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg ${modalConfig.type === 'critical' ? 'bg-red-600 text-white' : 'bg-orange-500 text-white'}`}>
                                <Zap size={32} fill="currentColor" />
                            </div>
                            <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">{modalConfig.title}</h3>
                            <p className="text-sm text-slate-400 dark:text-slate-500 font-medium leading-relaxed">{modalConfig.message}</p>
                        </div>
                        <div className="p-6 bg-slate-50 dark:bg-slate-950/50 flex flex-col gap-2">
                            <button
                                onClick={modalConfig.onConfirm}
                                className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg ${modalConfig.type === 'critical' ? 'bg-red-600 text-white hover:bg-red-700 shadow-red-100 dark:shadow-none' : 'bg-orange-500 text-white hover:bg-orange-600 shadow-orange-100 dark:shadow-none'}`}
                            >
                                Confirm Action
                            </button>
                            <button
                                onClick={() => setModalConfig({ ...modalConfig, isOpen: false })}
                                className="w-full py-4 text-slate-400 dark:text-slate-500 font-black text-xs uppercase tracking-widest hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;