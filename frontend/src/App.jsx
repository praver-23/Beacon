import React, { useState, useEffect, useRef } from "react";
import { 
  CheckCircle2, 
  Circle, 
  Trash2, 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Flame, 
  Clock, 
  CheckSquare, 
  Sparkles, 
  Calendar, 
  Activity, 
  TrendingUp, 
  ChevronRight,
  Sun,
  BookOpen,
  Coffee,
  Heart,
  Menu,
  X,
  Info,
  User,
  Award,
  Settings,
  Check
} from "lucide-react";
import confetti from "canvas-confetti";

// API Base URL
const API_BASE = "http://localhost:8000/api";

export default function App() {
  // --- STATE ---
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total_focus_seconds: 0,
    total_tasks: 0,
    completed_tasks: 0,
    completion_rate: 0,
    current_streak: 0,
    longest_streak: 0,
    heatmap: []
  });
  
  const [apiOnline, setApiOnline] = useState(false);
  
  // Navigation State
  // Possible tabs: "workspace", "timer", "progress", "profile", "about"
  const [activeTab, setActiveTab] = useState("workspace");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem("beacon_sidebar_collapsed") === "true";
  });

  useEffect(() => {
    localStorage.setItem("beacon_sidebar_collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);
  
  // Task input state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskCategory, setNewTaskCategory] = useState("Study");
  const [customCategory, setCustomCategory] = useState("");
  
  // Profile settings state
  const [profileName, setProfileName] = useState(() => {
    return localStorage.getItem("beacon_profile_name") || "John Doe";
  });
  const [profileMajor, setProfileMajor] = useState(() => {
    return localStorage.getItem("beacon_profile_major") || "Educational Technology";
  });
  const [profileTargetHours, setProfileTargetHours] = useState(() => {
    return parseInt(localStorage.getItem("beacon_profile_target_hours") || "4", 10);
  });
  
  // Save profile state to localStorage
  useEffect(() => {
    localStorage.setItem("beacon_profile_name", profileName);
  }, [profileName]);

  useEffect(() => {
    localStorage.setItem("beacon_profile_major", profileMajor);
  }, [profileMajor]);

  useEffect(() => {
    localStorage.setItem("beacon_profile_target_hours", String(profileTargetHours));
  }, [profileTargetHours]);

  // Stopwatch state
  const [timerTime, setTimerTime] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [laps, setLaps] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [timerNotes, setTimerNotes] = useState("");
  
  // UI States
  const [heatmapCellDetails, setHeatmapCellDetails] = useState(null);
  const [coachMessage, setCoachMessage] = useState("");
  
  // References
  const timerIntervalRef = useRef(null);

  // --- LOCAL FALLBACK LOGIC ---
  const loadLocalData = () => {
    const localTasks = JSON.parse(localStorage.getItem("beacon_tasks") || "[]");
    const localLogs = JSON.parse(localStorage.getItem("beacon_logs") || "[]");
    setTasks(localTasks);
    setLogs(localLogs);
    calculateLocalStats(localTasks, localLogs);
  };

  const saveLocalTasks = (newTasks) => {
    localStorage.setItem("beacon_tasks", JSON.stringify(newTasks));
    calculateLocalStats(newTasks, logs);
  };

  const saveLocalLogs = (newLogs) => {
    localStorage.setItem("beacon_logs", JSON.stringify(newLogs));
    calculateLocalStats(tasks, newLogs);
  };

  const calculateLocalStats = (taskList, logList) => {
    const total_focus_seconds = logList.reduce((acc, log) => acc + log.duration_seconds, 0);
    const total_tasks = taskList.length;
    const completed_tasks = taskList.filter(t => t.completed).length;
    const completion_rate = total_tasks > 0 ? Math.round((completed_tasks / total_tasks) * 100) : 0;
    
    // Heatmap calculation
    const activityCounts = {};
    const addActivity = (dateStr) => {
      if (!dateStr) return;
      const datePart = dateStr.split("T")[0];
      activityCounts[datePart] = (activityCounts[datePart] || 0) + 1;
    };
    
    taskList.forEach(t => addActivity(t.created_at));
    logList.forEach(l => addActivity(l.created_at));
    
    const heatmap = Object.entries(activityCounts).map(([date, count]) => ({ date, count }));
    
    // Streak calculations
    const streakDays = Object.keys(activityCounts).sort();
    let current_streak = 0;
    let longest_streak = 0;
    
    if (streakDays.length > 0) {
      const todayStr = new Date().toISOString().split("T")[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      
      const dates = streakDays.map(d => new Date(d));
      
      let tempStreak = 1;
      longest_streak = 1;
      
      for (let i = 1; i < dates.length; i++) {
        const diffTime = Math.abs(dates[i] - dates[i-1]);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak += 1;
        } else if (diffDays > 1) {
          longest_streak = Math.max(longest_streak, tempStreak);
          tempStreak = 1;
        }
      }
      longest_streak = Math.max(longest_streak, tempStreak);
      
      const lastActiveStr = streakDays[streakDays.length - 1];
      if (lastActiveStr === todayStr || lastActiveStr === yesterdayStr) {
        current_streak = 1;
        let idx = streakDays.length - 1;
        while (idx > 0) {
          const d1 = new Date(streakDays[idx]);
          const d2 = new Date(streakDays[idx - 1]);
          const diffDays = Math.ceil(Math.abs(d1 - d2) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) {
            current_streak += 1;
            idx--;
          } else if (diffDays === 0) {
            idx--;
          } else {
            break;
          }
        }
      } else {
        current_streak = 0;
      }
    }
    
    setStats({
      total_focus_seconds,
      total_tasks,
      completed_tasks,
      completion_rate,
      current_streak,
      longest_streak,
      heatmap
    });
  };

  // --- API INTEGRATION ---
  const checkApiHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`);
      if (res.ok) {
        setApiOnline(true);
        fetchBackendData();
      } else {
        setApiOnline(false);
        loadLocalData();
      }
    } catch {
      setApiOnline(false);
      loadLocalData();
    }
  };

  const fetchBackendData = async () => {
    try {
      const [tasksRes, logsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/tasks`),
        fetch(`${API_BASE}/logs`),
        fetch(`${API_BASE}/stats`)
      ]);
      if (tasksRes.ok && logsRes.ok && statsRes.ok) {
        const tasksData = await tasksRes.json();
        const logsData = await logsRes.json();
        const statsData = await statsRes.json();
        setTasks(tasksData);
        setLogs(logsData);
        setStats(statsData);
      }
    } catch (err) {
      console.warn("Backend fetch failed. Falling back to local data.", err);
      setApiOnline(false);
      loadLocalData();
    }
  };

  useEffect(() => {
    checkApiHealth();
    const interval = setInterval(checkApiHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  // --- TASK ACTIONS ---
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const taskTitle = newTaskTitle.trim();
    // Use custom tag if filled, else standard button tag selection
    const taskCat = customCategory.trim() ? customCategory.trim() : newTaskCategory;
    
    setNewTaskTitle("");
    setCustomCategory("");

    if (apiOnline) {
      try {
        const res = await fetch(`${API_BASE}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: taskTitle, category: taskCat })
        });
        if (res.ok) {
          fetchBackendData();
          triggerConfetti(0.1);
        }
      } catch {
        createLocalTask(taskTitle, taskCat);
      }
    } else {
      createLocalTask(taskTitle, taskCat);
    }
  };

  const createLocalTask = (title, category) => {
    const newTask = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      completed: false,
      category,
      created_at: new Date().toISOString()
    };
    const updated = [newTask, ...tasks];
    setTasks(updated);
    saveLocalTasks(updated);
    triggerConfetti(0.1);
  };

  const handleToggleTask = async (id, completed) => {
    if (apiOnline) {
      try {
        const res = await fetch(`${API_BASE}/tasks/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: !completed })
        });
        if (res.ok) {
          fetchBackendData();
          if (!completed) triggerConfetti(0.35);
        }
      } catch {
        toggleLocalTask(id);
      }
    } else {
      toggleLocalTask(id);
    }
  };

  const toggleLocalTask = (id) => {
    const updated = tasks.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        if (nextState) triggerConfetti(0.35);
        return { ...t, completed: nextState };
      }
      return t;
    });
    setTasks(updated);
    saveLocalTasks(updated);
  };

  const handleDeleteTask = async (id) => {
    if (apiOnline) {
      try {
        const res = await fetch(`${API_BASE}/tasks/${id}`, {
          method: "DELETE"
        });
        if (res.ok) {
          fetchBackendData();
        }
      } catch {
        deleteLocalTask(id);
      }
    } else {
      deleteLocalTask(id);
    }
  };

  const deleteLocalTask = (id) => {
    const updated = tasks.filter(t => t.id !== id);
    setTasks(updated);
    saveLocalTasks(updated);
  };

  // --- STOPWATCH ACTIONS ---
  useEffect(() => {
    if (timerActive) {
      timerIntervalRef.current = setInterval(() => {
        setTimerTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerActive]);

  const handleStartStop = () => {
    setTimerActive(!timerActive);
  };

  const handleReset = () => {
    setTimerActive(false);
    setTimerTime(0);
    setLaps([]);
  };

  const handleLap = () => {
    if (timerTime === 0) return;
    const newLap = {
      index: laps.length + 1,
      timestamp: timerTime,
      relative: laps.length === 0 ? timerTime : timerTime - laps[laps.length - 1].timestamp
    };
    setLaps([newLap, ...laps]);
  };

  const handleSaveLog = async () => {
    if (timerTime < 5) {
      alert("Please focus for at least 5 seconds before logging focus time!");
      return;
    }
    
    const duration = timerTime;
    const notes = timerNotes.trim();
    const task_id = selectedTaskId || null;
    
    // Clear timer
    setTimerActive(false);
    setTimerTime(0);
    setLaps([]);
    setTimerNotes("");
    setSelectedTaskId("");

    if (apiOnline) {
      try {
        const res = await fetch(`${API_BASE}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ duration_seconds: duration, notes, task_id })
        });
        if (res.ok) {
          fetchBackendData();
          triggerStreakCelebration();
        }
      } catch {
        saveLocalLog(duration, notes, task_id);
      }
    } else {
      saveLocalLog(duration, notes, task_id);
    }
  };

  const saveLocalLog = (duration, notes, task_id) => {
    const newLog = {
      id: Math.random().toString(36).substr(2, 9),
      task_id,
      duration_seconds: duration,
      notes,
      created_at: new Date().toISOString()
    };
    const updated = [newLog, ...logs];
    setLogs(updated);
    saveLocalLogs(updated);
    triggerStreakCelebration();
  };

  // --- SNOWY ADVICE ENGINE ---
  useEffect(() => {
    const generateAdvice = () => {
      const { completion_rate, current_streak, total_focus_seconds, total_tasks } = stats;
      const focusMinutes = Math.round(total_focus_seconds / 60);

      if (total_tasks === 0) {
        setCoachMessage(
          `Welcome to Beacon, ${profileName}! Ready to study? Add your first milestone task in your Workspace tab to get started. ❄️`
        );
      } else if (current_streak > 0 && completion_rate >= 80) {
        setCoachMessage(
          `Sensational effort, ${profileName}! You've kept your streak active for ${current_streak} days and completed ${completion_rate}% of your tasks. Snowy is proud! 🦉❄️`
        );
      } else if (current_streak > 0) {
        setCoachMessage(
          `Keep the fire burning in the snow! You've logged focus for ${current_streak} days straight. Remember: small daily milestones add up to massive results. 💡`
        );
      } else if (focusMinutes > 30) {
        setCoachMessage(
          `Fantastic block, ${profileName}! You've logged ${focusMinutes} minutes of deep focus. Take a warm drink and rest your eyes! ☕`
        );
      } else if (completion_rate === 0) {
        setCoachMessage(
          "Take it slow. Zero tasks completed is completely fine! Rest is a core requirement of sustainable productivity. Pick one small 5-minute task to ease back in. ☀️"
        );
      } else {
        setCoachMessage(
          "Step by step, progress is built. Snowy suggests breaking big goals down into smaller, bite-sized tasks. 🌟"
        );
      }
    };
    generateAdvice();
  }, [stats, profileName]);

  // --- CELEBRATION ANIMATIONS ---
  const triggerConfetti = (scalar) => {
    confetti({
      particleCount: Math.floor(60 * scalar),
      spread: 60,
      origin: { y: 0.8 },
      colors: ["#099197", "#ebd3a2", "#a5c8d1"]
    });
  };

  const triggerStreakCelebration = () => {
    const duration = 1.5 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#099197", "#ebd3a2"]
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#099197", "#ebd3a2"]
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  // --- UTILS ---
  const formatTime = (totalSecs) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return [
      hrs > 0 ? String(hrs).padStart(2, "0") : null,
      String(mins).padStart(2, "0"),
      String(secs).padStart(2, "0")
    ].filter(Boolean).join(":");
  };

  // --- GITHUB FULL YEAR HEATMAP ---
  const getFullYearHeatmapGrid = () => {
    const grid = [];
    const today = new Date();
    
    // We go back 52 weeks (364 days) plus padding to align the first week to Sunday
    const startDate = new Date();
    startDate.setDate(today.getDate() - 364);
    const startDay = startDate.getDay();
    startDate.setDate(startDate.getDate() - startDay); // Shift back to Sunday

    const datePtr = new Date(startDate);
    while (datePtr <= today) {
      const dateStr = datePtr.toISOString().split("T")[0];
      const match = stats.heatmap.find(h => h.date === dateStr);
      grid.push({
        date: dateStr,
        dayOfWeek: datePtr.getDay(),
        month: datePtr.getMonth(),
        count: match ? match.count : 0
      });
      datePtr.setDate(datePtr.getDate() + 1);
    }
    return grid;
  };

  const fullYearHeatmapGrid = getFullYearHeatmapGrid();
  
  // Group fullYearHeatmapGrid into weeks
  const fullYearColumns = [];
  let currentFullWeek = [];
  
  fullYearHeatmapGrid.forEach((cell, idx) => {
    currentFullWeek.push(cell);
    if (cell.dayOfWeek === 6 || idx === fullYearHeatmapGrid.length - 1) {
      if (idx < 7 && currentFullWeek.length < 7) {
        const padding = Array(7 - currentFullWeek.length).fill(null);
        currentFullWeek = [...padding, ...currentFullWeek];
      }
      fullYearColumns.push(currentFullWeek);
      currentFullWeek = [];
    }
  });

  // Extract Month Labels aligned above columns
  const getMonthLabels = () => {
    const labels = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let lastMonth = -1;
    
    fullYearColumns.forEach((week, weekIdx) => {
      // Find the first valid day in the week
      const firstValidDay = week.find(day => day !== null);
      if (firstValidDay) {
        const currentMonth = firstValidDay.month;
        if (currentMonth !== lastMonth) {
          labels.push({ weekIdx, label: monthNames[currentMonth] });
          lastMonth = currentMonth;
        }
      }
    });
    return labels;
  };

  const monthLabels = getMonthLabels();

  const getCellColor = (count) => {
    if (count === 0) return "bg-slate-100 border-slate-200";
    if (count <= 1) return "bg-primary/20 border-primary/20 text-primary";
    if (count <= 3) return "bg-primary/45 border-primary/30 text-white";
    if (count <= 5) return "bg-primary/70 border-primary/50 text-white";
    return "bg-primary border-primary text-white";
  };

  // Total activity counts in the past year
  const totalYearActivity = stats.heatmap.reduce((acc, curr) => {
    // Check if within past 365 days
    const today = new Date();
    const cutoff = new Date();
    cutoff.setDate(today.getDate() - 365);
    const cellDate = new Date(curr.date);
    if (cellDate >= cutoff && cellDate <= today) {
      return acc + curr.count;
    }
    return acc;
  }, 0);

  // --- DYNAMIC GAMIFIED BADGES ---
  const badgesList = [
    {
      id: "early_bird",
      name: "Early Bird",
      desc: "Complete a milestone task before 9:00 AM",
      icon: Sun,
      color: "text-amber-500 bg-amber-50 border-amber-200",
      check: () => {
        return tasks.some(t => {
          if (!t.completed) return false;
          // Parse created_at hour
          try {
            const date = new Date(t.created_at);
            // Translate to local hour, check if < 9
            const hour = date.getHours();
            return hour < 9;
          } catch {
            return false;
          }
        });
      }
    },
    {
      id: "deep_focus",
      name: "Deep Focus Master",
      desc: "Log a stopwatch focus session longer than 45 minutes",
      icon: Clock,
      color: "text-sky-500 bg-sky-50 border-sky-200",
      check: () => {
        return logs.some(l => l.duration_seconds >= 2700);
      }
    },
    {
      id: "streak_pioneer",
      name: "Streak Pioneer",
      desc: "Achieve a consistent study streak of 3 or more days",
      icon: Flame,
      color: "text-orange-500 bg-orange-50 border-orange-200",
      check: () => stats.longest_streak >= 3
    },
    {
      id: "consistent_scholar",
      name: "Consistent Scholar",
      desc: "Complete at least 5 study milestones",
      icon: CheckSquare,
      color: "text-emerald-500 bg-emerald-50 border-emerald-200",
      check: () => stats.completed_tasks >= 5
    },
    {
      id: "productivity_sage",
      name: "Productivity Sage",
      desc: "Log a cumulative total of 5 focus hours",
      icon: Award,
      color: "text-purple-500 bg-purple-50 border-purple-200",
      check: () => stats.total_focus_seconds >= 18000 // 5 hours * 3600 secs
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row relative">
      
      {/* MOBILE HEADER BAR */}
      <div className="md:hidden flex items-center justify-between bg-white border-b border-surface/30 h-16 px-6 fixed top-0 left-0 right-0 z-40">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Beacon Logo" className="w-8 h-8 object-contain rounded-md" />
          <span className="font-display text-lg font-bold text-txt">Beacon</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 bg-accent/20 text-txt px-2.5 py-1 rounded-full text-2xs font-bold border border-accent/40">
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            <span>{stats.current_streak}d</span>
          </div>
          
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-txt hover:text-primary p-1 rounded-md"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* MOBILE OVERLAY BACKDROP */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
        />
      )}

      {/* LEFT SIDEBAR NAVIGATION DRAWER */}
      <aside className={`fixed top-0 bottom-0 left-0 w-64 bg-white border-r border-surface/30 flex flex-col p-6 z-50 transition-transform duration-300 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      } ${sidebarCollapsed ? "md:-translate-x-full" : "md:translate-x-0"}`}>
        {/* Branding & Logo */}
        <div className="flex items-center gap-3 mb-8">
          <img src="/logo.png" alt="Beacon Logo" className="w-10 h-10 object-contain rounded-lg shadow-sm" />
          <div>
            <h1 className="font-display text-xl font-bold text-txt leading-none">Beacon</h1>
            <span className="text-[10px] text-surface font-extrabold tracking-widest uppercase block mt-1">Student Hub</span>
          </div>
          {/* Collapse sidebar button */}
          <button
            onClick={() => setSidebarCollapsed(true)}
            className="text-txt/55 hover:text-primary hover:bg-slate-100 p-1.5 rounded-lg transition-fluid hidden md:block ml-auto shrink-0 animate-pulse-subtle"
            title="Collapse Sidebar"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Streak Indicator Widget */}
        <div className="bg-accent/15 border border-accent/40 rounded-xl p-4 flex items-center justify-between mb-8 select-none">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-accent/30 flex items-center justify-center">
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
            </div>
            <div>
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-txt/50 block">Focus Streak</span>
              <span className="font-display text-sm font-bold text-txt">{stats.current_streak} Days Active</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs List */}
        <nav className="flex-grow space-y-1.5">
          <button
            onClick={() => {
              setActiveTab("workspace");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-xs font-bold tracking-wide transition-fluid border ${
              activeTab === "workspace"
                ? "bg-primary text-white border-primary shadow-sm"
                : "text-txt/70 hover:text-txt hover:bg-slate-50 border-transparent"
            }`}
          >
            <Calendar className="w-4.5 h-4.5 shrink-0" />
            <span>Workspace</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("timer");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-xs font-bold tracking-wide transition-fluid border ${
              activeTab === "timer"
                ? "bg-primary text-white border-primary shadow-sm"
                : "text-txt/70 hover:text-txt hover:bg-slate-50 border-transparent"
            }`}
          >
            <Clock className="w-4.5 h-4.5 shrink-0" />
            <span>Focus Timer</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("progress");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-xs font-bold tracking-wide transition-fluid border ${
              activeTab === "progress"
                ? "bg-primary text-white border-primary shadow-sm"
                : "text-txt/70 hover:text-txt hover:bg-slate-50 border-transparent"
            }`}
          >
            <TrendingUp className="w-4.5 h-4.5 shrink-0" />
            <span>Daily Progress</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("about");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-xs font-bold tracking-wide transition-fluid border ${
              activeTab === "about"
                ? "bg-primary text-white border-primary shadow-sm"
                : "text-txt/70 hover:text-txt hover:bg-slate-50 border-transparent"
            }`}
          >
            <Info className="w-4.5 h-4.5 shrink-0" />
            <span>About Beacon</span>
          </button>
        </nav>

        {/* Profile Button at the bottom near footer/badge */}
        <div className="pt-4 border-t border-slate-100 mb-4">
          <button
            onClick={() => {
              setActiveTab("profile");
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-xs font-bold tracking-wide transition-fluid border ${
              activeTab === "profile"
                ? "bg-primary text-white border-primary shadow-sm"
                : "text-txt/70 hover:text-txt hover:bg-slate-50 border-transparent"
            }`}
          >
            <User className="w-4.5 h-4.5 shrink-0" />
            <span>My Profile</span>
          </button>
        </div>

        {/* Database Sync Status Badge at bottom */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${apiOnline ? "bg-emerald-500" : "bg-amber-400"} animate-pulse`} />
            <span className="text-[10px] font-bold text-txt/55">
              {apiOnline ? "Synced" : "Local Mode"}
            </span>
          </div>
          <span className="text-[9px] font-bold text-txt/30">v1.3.0</span>
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT PANEL */}
      <main className={`flex-grow min-h-screen flex flex-col pt-16 md:pt-0 transition-fluid ${
        sidebarCollapsed ? "md:pl-0" : "md:pl-64"
      }`}>
        {/* Floating Sidebar Expand Button (visible in desktop only when collapsed) */}
        {sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="fixed top-6 left-6 z-40 bg-white border border-slate-200 hover:bg-slate-50 text-txt p-2.5 rounded-xl transition-fluid hidden md:flex items-center justify-center shadow-sm active:scale-95 animate-pulse-subtle"
            title="Expand Sidebar"
          >
            <Menu className="w-4.5 h-4.5" />
          </button>
        )}

        <div className="flex-grow w-full max-w-4xl mx-auto px-6 py-10 z-10 relative">
          
          {/* PROFILE QUICK ACCESS BUTTON (TOP RIGHT) */}
          <div className="absolute top-10 right-6 hidden md:block">
            <button
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border bg-white shadow-2xs hover:bg-slate-50 transition-fluid text-[11px] font-bold text-txt active:scale-95 ${
                activeTab === "profile" ? "border-primary text-primary" : "border-slate-200"
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-xs">
                🎓
              </div>
              <span>{profileName}</span>
            </button>
          </div>
          
          {/* TAB 1: WORKSPACE */}
          {activeTab === "workspace" && (
            <div className="space-y-8 animate-fade-in-up">
              
              {/* Header Title block */}
              <div className="pb-4 border-b border-slate-200">
                <span className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full text-[9px] uppercase tracking-widest font-bold mb-3">
                  <Sparkles className="w-3 h-3" />
                  <span>Student Organizer</span>
                </span>
                <h2 className="text-3xl font-extrabold text-txt">Workspace</h2>
                <p className="text-xs text-txt/60 font-semibold mt-1">Manage and track your milestones and daily course tasks.</p>
              </div>

              {/* Snowy Advice card */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-accent/30 border border-accent/60 flex items-center justify-center text-txt text-xl shrink-0">
                    🦉
                  </div>
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-primary font-extrabold block mb-0.5">SNOWY INSIGHT</span>
                    <p className="text-xs font-semibold text-txt/80 italic leading-relaxed">
                      "{coachMessage}"
                    </p>
                  </div>
                </div>
              </div>

              {/* Workspace Task Board */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner">
                  
                  {/* Dynamic Date Header directly on top of Daily Tasks */}
                  <div className="mb-4 pb-2 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between">
                    <div>
                      <span className="text-2xs font-extrabold uppercase tracking-widest text-primary/80 block">Current Workspace Date</span>
                      <h3 className="text-sm font-bold text-txt">
                        {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </h3>
                    </div>
                    <span className="text-3xs font-extrabold uppercase tracking-wider text-txt/45 mt-1 sm:mt-0">
                      Daily Milestones
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-txt">My Objectives</span>
                    <span className="text-3xs font-extrabold bg-slate-100 text-txt/60 px-3 py-1 rounded-full border border-slate-200">
                      {tasks.filter(t => !t.completed).length} Pending
                    </span>
                  </div>

                  {/* Add Task input */}
                  <form onSubmit={handleAddTask} className="flex flex-col gap-3.5 mb-6">
                    <div className="flex gap-2">
                      <input
                        id="task-title-input"
                        type="text"
                        placeholder="What needs doing next? (e.g. Write Essay Introduction)"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        className="flex-grow bg-slate-50 border border-slate-200 focus:border-primary/50 focus:ring-1 focus:ring-primary/30 rounded-full px-5 py-3 text-xs text-txt outline-none transition-fluid placeholder:text-txt/45 font-medium"
                      />
                      <button 
                        type="submit"
                        className="w-11 h-11 bg-primary hover:bg-primary text-white rounded-full flex items-center justify-center transition-fluid shrink-0 shadow-md border border-primary active:scale-95"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2.5 items-center">
                      <span className="text-[9px] uppercase font-bold text-txt/40 tracking-wider">Tag:</span>
                      {["Study", "Project", "Writing", "Reading", "General"].map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setNewTaskCategory(cat);
                            setCustomCategory(""); // Clear custom input when category pill is selected
                          }}
                          className={`px-3 py-1 rounded-full text-3xs font-extrabold tracking-wider border transition-fluid uppercase ${
                            newTaskCategory === cat && !customCategory
                              ? "bg-primary text-white border-primary" 
                              : "bg-white text-txt/55 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}

                      {/* Custom Category Tag Input */}
                      <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                        <span className="text-[9px] uppercase font-bold text-txt/40 tracking-wider">Or</span>
                        <input
                          type="text"
                          placeholder="Enter custom tag..."
                          value={customCategory}
                          onChange={(e) => {
                            setCustomCategory(e.target.value);
                          }}
                          className="bg-white border border-slate-200 focus:border-primary/50 rounded-full px-3 py-1.5 text-3xs outline-none max-w-[140px] font-bold text-txt placeholder:text-txt/30"
                        />
                      </div>
                    </div>
                  </form>

                  {/* Task List */}
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {tasks.length === 0 ? (
                      <div className="text-center py-16 bg-slate-50 rounded-bezel-inner border border-dashed border-slate-200">
                        <BookOpen className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                        <p className="text-xs font-semibold text-txt/45">Workspace is empty. Add a task to initialize!</p>
                      </div>
                    ) : (
                      tasks.map(task => (
                        <div 
                          key={task.id}
                          className={`flex items-center justify-between p-3.5 rounded-bezel-inner border transition-fluid ${
                            task.completed 
                              ? "bg-slate-100/50 border-slate-200/60" 
                              : "bg-white border-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <button
                              onClick={() => handleToggleTask(task.id, task.completed)}
                              className="text-txt/40 hover:text-primary transition-fluid shrink-0"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="w-5.5 h-5.5 text-primary" />
                              ) : (
                                <Circle className="w-5.5 h-5.5 text-slate-300" />
                              )}
                            </button>
                            <div className="min-w-0">
                              <span className={`text-xs md:text-sm font-semibold block truncate ${
                                task.completed ? "line-through text-txt/40 font-medium" : "text-txt"
                              }`}>
                                {task.title}
                              </span>
                              <span className="inline-block mt-1 text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-slate-100 text-txt/50 border border-slate-200">
                                {task.category}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-slate-300 hover:text-red-500 p-1.5 rounded-full hover:bg-red-50 transition-fluid shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: FOCUS TIMER */}
          {activeTab === "timer" && (
            <div className="space-y-8 animate-fade-in-up">
              
              {/* Header Title block */}
              <div className="pb-4 border-b border-slate-200">
                <span className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full text-[9px] uppercase tracking-widest font-bold mb-3">
                  <Clock className="w-3 h-3" />
                  <span>Time tracker</span>
                </span>
                <h2 className="text-3xl font-extrabold text-txt">Focus Timer</h2>
                <p className="text-xs text-txt/60 font-semibold mt-1">Slick stopwatch to record deep focus study hours and track flow states.</p>
              </div>

              {/* Main Stopwatch view */}
              <div className="double-bezel-outer max-w-xl mx-auto">
                <div className="double-bezel-inner flex flex-col items-center py-8">
                  
                  {/* Digital Clock Display */}
                  <div className="w-full text-center relative py-6 mb-6">
                    <div className="font-display text-5xl md:text-6xl font-extrabold text-txt tracking-widest bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 inline-block shadow-inner select-none">
                      {formatTime(timerTime)}
                    </div>
                  </div>

                  {/* Stopwatch controls */}
                  <div className="flex items-center gap-4 mb-8">
                    <button
                      onClick={handleReset}
                      className="w-11 h-11 rounded-full bg-white hover:bg-slate-50 text-txt/60 border border-slate-255 flex items-center justify-center transition-fluid active:scale-95 shadow-sm"
                      title="Reset"
                    >
                      <RotateCcw className="w-4.5 h-4.5" />
                    </button>

                    <button
                      onClick={handleStartStop}
                      className={`w-15 h-15 rounded-full flex items-center justify-center transition-fluid active:scale-95 shadow-md ${
                        timerActive 
                          ? "bg-amber-500 text-white hover:bg-amber-500" 
                          : "bg-primary text-white hover:bg-primary"
                      }`}
                    >
                      {timerActive ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white translate-x-0.5" />}
                    </button>

                    <button
                      onClick={handleLap}
                      disabled={!timerActive}
                      className="w-11 h-11 rounded-full bg-white hover:bg-slate-50 text-txt/60 border border-slate-255 flex items-center justify-center transition-fluid active:scale-95 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Lap Split"
                    >
                      <Activity className="w-4.5 h-4.5" />
                    </button>
                  </div>

                  {/* Session logging configurations */}
                  <div className="w-full space-y-4 border-t border-slate-100 pt-6">
                    <div>
                      <label className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-1.5">Link Session to Goal (Optional)</label>
                      <select
                        value={selectedTaskId}
                        onChange={(e) => setSelectedTaskId(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-full px-4 py-2.5 text-xs text-txt outline-none focus:border-primary/50 transition-fluid font-semibold"
                      >
                        <option value="">-- No linked goal --</option>
                        {tasks.filter(t => !t.completed).map(t => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-1.5">Focus Memo</label>
                      <input
                        type="text"
                        placeholder="What are you studying? (e.g. Read Chapter 4)"
                        value={timerNotes}
                        onChange={(e) => setTimerNotes(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-full px-4 py-2.5 text-xs text-txt outline-none focus:border-primary/50 transition-fluid font-semibold"
                      />
                    </div>

                    <button
                      onClick={handleSaveLog}
                      disabled={timerTime < 5}
                      className="w-full bg-primary hover:bg-primary disabled:bg-slate-200 disabled:text-txt/30 disabled:border-slate-200 disabled:cursor-not-allowed text-white font-bold text-xs py-3.5 px-4 rounded-full uppercase tracking-wider transition-fluid shadow-sm border border-primary active:scale-98 mt-2"
                    >
                      Log Focus Time
                    </button>
                  </div>

                  {/* Laps Record block */}
                  {laps.length > 0 && (
                    <div className="w-full mt-6 border-t border-slate-100 pt-5">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest text-txt/40 block mb-2">Split Intervals</span>
                      <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                        {laps.map(lap => (
                          <div key={lap.index} className="flex justify-between items-center text-2xs bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <span className="font-semibold text-txt/55">Lap {lap.index}</span>
                            <span className="font-bold text-txt">{formatTime(lap.relative)} <span className="text-txt/40 font-semibold">(+{formatTime(lap.timestamp)})</span></span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>

            </div>
          )}

          {/* TAB 3: DAILY PROGRESS */}
          {activeTab === "progress" && (
            <div className="space-y-8 animate-fade-in-up">
              
              {/* Header Title block */}
              <div className="pb-4 border-b border-slate-200">
                <span className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full text-[9px] uppercase tracking-widest font-bold mb-3">
                  <TrendingUp className="w-3 h-3" />
                  <span>Performance</span>
                </span>
                <h2 className="text-3xl font-extrabold text-txt">Daily Progress</h2>
                <p className="text-xs text-txt/60 font-semibold mt-1">Insight metrics detailing study focus streaks and task completion ratios.</p>
              </div>

              {/* Aggregated stats cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                
                {/* Total Focus */}
                <div className="double-bezel-outer">
                  <div className="double-bezel-inner flex items-center gap-4.5">
                    <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-primary shrink-0">
                      <Clock className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-txt/40 block">Focus Hours</span>
                      <span className="text-xl font-display font-bold text-txt">{formatTime(stats.total_focus_seconds)}</span>
                    </div>
                  </div>
                </div>

                {/* Completion rate */}
                <div className="double-bezel-outer">
                  <div className="double-bezel-inner flex items-center gap-4.5">
                    <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-primary shrink-0">
                      <CheckSquare className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-txt/40 block">Milestones Done</span>
                      <span className="text-xl font-display font-bold text-txt">{stats.completion_rate}%</span>
                    </div>
                  </div>
                </div>

                {/* Streak record */}
                <div className="double-bezel-outer">
                  <div className="double-bezel-inner flex items-center gap-4.5">
                    <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-primary shrink-0">
                      <Flame className="w-5.5 h-5.5 text-orange-500 fill-orange-500" />
                    </div>
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-txt/40 block">Longest Streak</span>
                      <span className="text-xl font-display font-bold text-txt">{stats.longest_streak} Days</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* GitHub Reference style full-year heatmap */}
              <div className="double-bezel-outer">
                <div className="double-bezel-inner">
                  
                  {/* Contribution count title details */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-txt">
                        {totalYearActivity} contributions in the last year
                      </h3>
                      <p className="text-[10px] text-txt/40 font-bold block mt-0.5 uppercase tracking-wider">
                        Including task logging and deep focus stopwatch sessions
                      </p>
                    </div>
                    
                    <div className="text-3xs font-bold bg-slate-100 text-txt/55 px-2.5 py-1 rounded-md border border-slate-200 cursor-pointer hover:bg-slate-200 select-none">
                      Contribution settings
                    </div>
                  </div>

                  {/* 53-week Heatmap Grid container */}
                  <div className="bg-[#FFFFFF] border border-slate-150 rounded-xl p-4.5">
                    <div className="overflow-x-auto pb-3 -mx-2 px-2">
                      <div className="min-w-max">
                        
                        {/* Month Headers aligned above columns */}
                        <div className="relative h-6 text-txt/50 font-bold text-[9px] select-none flex mb-1">
                          {/* Width placeholder matching day indicators column (24px) */}
                          <div className="w-7 shrink-0" />
                          
                          {/* Relative wrapper for weeks months mapping */}
                          <div className="flex gap-[3.5px] relative w-full">
                            {fullYearColumns.map((week, idx) => {
                              const matchingLabel = monthLabels.find(label => label.weekIdx === idx);
                              return (
                                <div key={idx} className="w-[13px] shrink-0 text-left relative">
                                  {matchingLabel && (
                                    <span className="absolute left-0 bottom-0.5 truncate whitespace-nowrap block w-[40px] text-[8px] font-bold text-txt/40 uppercase tracking-wider">
                                      {matchingLabel.label}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Grid Matrix Row */}
                        <div className="flex gap-[3.5px]">
                          {/* Day-of-week labels on the left (Sun, Mon, Tue, Wed, Thu, Fri, Sat) */}
                          {/* GitHub layout shows: Mon, Wed, Fri */}
                          <div className="flex flex-col justify-between text-[8px] font-bold text-txt/30 pr-2 py-0.5 text-right select-none w-5 shrink-0 h-[113.5px]">
                            <span className="h-[13px] flex items-center justify-end" /> {/* Sun */}
                            <span className="h-[13px] flex items-center justify-end">Mon</span>
                            <span className="h-[13px] flex items-center justify-end" /> {/* Tue */}
                            <span className="h-[13px] flex items-center justify-end">Wed</span>
                            <span className="h-[13px] flex items-center justify-end" /> {/* Thu */}
                            <span className="h-[13px] flex items-center justify-end">Fri</span>
                            <span className="h-[13px] flex items-center justify-end" /> {/* Sat */}
                          </div>

                          {/* Column list mapping weeks */}
                          {fullYearColumns.map((week, wIdx) => (
                            <div key={wIdx} className="flex flex-col gap-[3.5px]">
                              {week.map((cell, cIdx) => {
                                if (!cell) {
                                  return <div key={`empty-${cIdx}`} className="w-[13px] h-[13px] rounded-[2px] bg-transparent" />;
                                }
                                return (
                                  <button
                                    key={cell.date}
                                    onClick={() => handleCellClick(cell)}
                                    className={`w-[13px] h-[13px] rounded-[2px] border transition-all ${getCellColor(cell.count)}`}
                                    title={`${cell.date}: ${cell.count} activities`}
                                  />
                                );
                              })}
                            </div>
                          ))}
                        </div>

                      </div>
                    </div>

                    {/* Bottom Legend details */}
                    <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[9px] font-bold text-txt/40 border-t border-slate-100 pt-3">
                      <span className="hover:text-primary transition-fluid cursor-pointer">
                        Learn how we count contributions
                      </span>
                      
                      <div className="flex items-center gap-1.5 select-none">
                        <span>Less</span>
                        <div className="w-[11px] h-[11px] rounded-[2px] bg-slate-100 border border-slate-200" />
                        <div className="w-[11px] h-[11px] rounded-[2px] bg-primary/20 border border-primary/20" />
                        <div className="w-[11px] h-[11px] rounded-[2px] bg-primary/45 border border-primary/30" />
                        <div className="w-[11px] h-[11px] rounded-[2px] bg-primary/70 border border-primary/50" />
                        <div className="w-[11px] h-[11px] rounded-[2px] bg-primary border border-primary" />
                        <span>More</span>
                      </div>
                    </div>
                  </div>

                  {/* Heatmap details card drawer */}
                  {heatmapCellDetails ? (
                    <div className="mt-8 bg-slate-50 border border-slate-200 p-5 rounded-xl relative animate-fade-in-up">
                      <button 
                        onClick={() => setHeatmapCellDetails(null)}
                        className="absolute top-4 right-4 text-3xs font-extrabold uppercase tracking-widest text-txt/40 hover:text-primary hover:bg-slate-200/50 px-3 py-1 rounded-full border border-slate-250 transition-fluid"
                      >
                        Close
                      </button>
                      
                      <div className="mb-5">
                        <span className="text-[9px] uppercase font-extrabold tracking-widest text-primary block">LOGS DETAIL</span>
                        <h3 className="text-base font-bold text-txt mt-0.5">
                          {new Date(heatmapCellDetails.date).toLocaleDateString(undefined, {
                            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                          })}
                        </h3>
                        <span className="text-[10px] font-bold text-txt/45 block mt-0.5">
                          Activity Logs: {heatmapCellDetails.count}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        
                        <div>
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-2.5">Tasks Created</span>
                          {heatmapCellDetails.tasks.length === 0 ? (
                            <p className="text-xs italic text-txt/40">No goals added on this day.</p>
                          ) : (
                            <div className="space-y-1.5">
                              {heatmapCellDetails.tasks.map(t => (
                                <div key={t.id} className="bg-white p-2.5 rounded-lg border border-slate-200 text-2xs flex items-center gap-2">
                                  <CheckSquare className={`w-3.5 h-3.5 shrink-0 ${t.completed ? "text-primary" : "text-slate-300"}`} />
                                  <span className={`font-semibold truncate ${t.completed ? "line-through text-txt/40 font-medium" : "text-txt"}`}>
                                    {t.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-2.5">Focus Intervals Logged</span>
                          {heatmapCellDetails.logs.length === 0 ? (
                            <p className="text-xs italic text-txt/40">No stopwatch sessions saved.</p>
                          ) : (
                            <div className="space-y-1.5">
                              {heatmapCellDetails.logs.map(l => (
                                <div key={l.id} className="bg-white p-2.5 rounded-lg border border-slate-200 text-2xs flex justify-between items-center">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span className="font-semibold text-txt truncate">
                                      {l.notes || "Timer Session"}
                                    </span>
                                  </div>
                                  <span className="font-extrabold text-primary shrink-0 ml-2">{formatTime(l.duration_seconds)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                      </div>

                    </div>
                  ) : (
                    <div className="mt-6 text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <p className="text-2xs font-semibold text-txt/45">Click on any active cell in the heatmap grid above to inspect stats.</p>
                    </div>
                  )}

                </div>
              </div>

            </div>
          )}

          {/* TAB 4: MY PROFILE SECTION */}
          {activeTab === "profile" && (
            <div className="space-y-8 animate-fade-in-up">
              
              {/* Header Title block */}
              <div className="pb-4 border-b border-slate-200">
                <span className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 text-primary px-3 py-1 rounded-full text-[9px] uppercase tracking-widest font-bold mb-3">
                  <User className="w-3 h-3" />
                  <span>Customization</span>
                </span>
                <h2 className="text-3xl font-extrabold text-txt">My Profile</h2>
                <p className="text-xs text-txt/60 font-semibold mt-1">Configure your student record, view unlocked milestone awards, and change target focus hours.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                
                {/* Profile Settings Left panel (col-span-5) */}
                <div className="md:col-span-5 double-bezel-outer">
                  <div className="double-bezel-inner">
                    <div className="flex flex-col items-center pb-6 border-b border-slate-100">
                      {/* User Avatar emoji display */}
                      <div className="w-18 h-18 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-4xl mb-3 shadow-inner select-none animate-float-medium">
                        🎓
                      </div>
                      <h3 className="text-base font-bold text-txt">{profileName}</h3>
                      <span className="text-3xs font-extrabold uppercase tracking-widest text-txt/45 mt-0.5">{profileMajor}</span>
                    </div>

                    {/* Edit Profile fields */}
                    <div className="space-y-4 mt-5">
                      <div>
                        <label className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-1">Student Name</label>
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-full px-4 py-2 text-xs font-bold text-txt outline-none focus:border-primary/50 transition-fluid"
                          placeholder="Enter display name..."
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-1">Study Major / Field</label>
                        <input
                          type="text"
                          value={profileMajor}
                          onChange={(e) => setProfileMajor(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-full px-4 py-2 text-xs font-bold text-txt outline-none focus:border-primary/50 transition-fluid"
                          placeholder="Enter your field of study..."
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-extrabold uppercase tracking-widest text-txt/45 block mb-1">Daily Study Target</label>
                        <select
                          value={profileTargetHours}
                          onChange={(e) => setProfileTargetHours(parseInt(e.target.value, 10))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-full px-4 py-2.5 text-xs font-bold text-txt outline-none focus:border-primary/50 transition-fluid"
                        >
                          <option value="2">2 Hours / Day</option>
                          <option value="4">4 Hours / Day</option>
                          <option value="6">6 Hours / Day</option>
                          <option value="8">8 Hours / Day</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Profile Achievements Right panel (col-span-7) */}
                <div className="md:col-span-7 double-bezel-outer">
                  <div className="double-bezel-inner">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                      <Award className="w-5 h-5 text-primary" />
                      <h3 className="text-sm font-bold text-txt">Milestone Awards</h3>
                    </div>

                    <p className="text-[10px] text-txt/60 font-semibold mb-5 leading-relaxed">
                      Unlock productivity badges automatically based on your Workspace activity logs. Snowy tracks these records in real-time.
                    </p>

                    {/* Badge mapping list */}
                    <div className="space-y-3.5">
                      {badgesList.map(badge => {
                        const unlocked = badge.check();
                        const Icon = badge.icon;
                        
                        return (
                          <div 
                            key={badge.id}
                            className={`flex items-center justify-between p-3.5 rounded-bezel-inner border transition-fluid ${
                              unlocked 
                                ? "bg-white border-slate-250 shadow-sm" 
                                : "bg-slate-50/50 border-slate-150 opacity-60"
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${
                                unlocked ? badge.color : "text-slate-350 bg-slate-100 border-slate-200"
                              }`}>
                                <Icon className="w-5.5 h-5.5" />
                              </div>
                              <div className="min-w-0">
                                <span className={`text-xs font-bold block truncate ${
                                  unlocked ? "text-txt" : "text-txt/50"
                                }`}>
                                  {badge.name}
                                </span>
                                <span className="text-[10px] text-txt/55 font-medium leading-tight block mt-0.5 truncate">
                                  {badge.desc}
                                </span>
                              </div>
                            </div>

                            {/* Unlock checkbox label */}
                            <div className="shrink-0 ml-2">
                              {unlocked ? (
                                <div className="w-5.5 h-5.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-inner shadow-emerald-600/10">
                                  <Check className="w-3.5 h-3.5 stroke-[3.5]" />
                                </div>
                              ) : (
                                <div className="w-5.5 h-5.5 rounded-full border border-slate-200 bg-white flex items-center justify-center">
                                  <span className="text-[9px] font-bold text-slate-350 select-none">🔒</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 5: ABOUT */}
          {activeTab === "about" && (
            <div className="max-w-2xl mx-auto space-y-8 animate-fade-in-up py-4">
              
              <div className="text-center">
                <span className="inline-flex items-center gap-1 bg-accent/25 border border-accent/40 text-txt px-3.5 py-1 rounded-full text-[9px] uppercase tracking-widest font-extrabold mb-3 select-none">
                  <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 stroke-none" />
                  <span>Student Wellness</span>
                </span>
                <h2 className="text-3xl font-extrabold text-txt">About Beacon</h2>
                <p className="text-xs text-txt/60 font-semibold mt-1.5 leading-relaxed">
                  Beacon is structured to align with your daily workload without creating clutter. It provides encouragement based on your task outputs and logs progress to help you stay motivated.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                
                <div className="double-bezel-outer">
                  <div className="double-bezel-inner h-full flex flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-primary mb-3">
                      <Sun className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-xs text-txt mb-1">Encouragement</h3>
                    <p className="text-[10px] text-txt/65 font-medium leading-relaxed">
                      Snowy updates motivational logs based on task metrics, celebrating both focus blocks and self-care.
                    </p>
                  </div>
                </div>

                <div className="double-bezel-outer">
                  <div className="double-bezel-inner h-full flex flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-primary mb-3">
                      <Coffee className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-xs text-txt mb-1">Flow Tracker</h3>
                    <p className="text-[10px] text-txt/65 font-medium leading-relaxed">
                      Clean stopwatch widget logs study splits and registers them inside your database logs list.
                    </p>
                  </div>
                </div>

                <div className="double-bezel-outer">
                  <div className="double-bezel-inner h-full flex flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-primary mb-3">
                      <Flame className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-xs text-txt mb-1">Effort Heatmap</h3>
                    <p className="text-[10px] text-txt/65 font-medium leading-relaxed">
                      A visual representation of consistent progress that lets you look back at past daily achievements.
                    </p>
                  </div>
                </div>

              </div>

              <div className="bg-white p-6 rounded-2xl border border-surface/30">
                <h3 className="text-sm font-bold text-txt mb-2">Integration Setup</h3>
                <p className="text-2xs text-txt/65 mb-4 font-semibold leading-relaxed">
                  Beacon stores data locally in SQLite. To activate cloud backups and sync datasets to Supabase, configure your environment variables:
                </p>
                <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 font-mono text-[10px] text-txt/80 space-y-1.5">
                  <p className="text-txt/40"># Rename backend/.env.template to backend/.env and specify:</p>
                  <p><span className="text-primary font-bold">SUPABASE_URL</span>=https://your-app-id.supabase.co</p>
                  <p><span className="text-primary font-bold">SUPABASE_KEY</span>=your-anon-key-string</p>
                </div>
              </div>
              
            </div>
          )}

        </div>

        {/* FOOTER */}
        <footer className="w-full max-w-4xl mx-auto px-6 py-6 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[9px] font-extrabold text-txt/40 tracking-wider mt-auto select-none">
          <span>&copy; {new Date().getFullYear()} BEACON HUB. ALL RIGHTS RESERVED.</span>
          <div className="flex items-center gap-1.5 bg-white border border-surface/20 px-3.5 py-1 rounded-full shadow-2xs text-[9px] text-txt/55">
            <span>DESIGNED WITH</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 stroke-none" />
            <span>FOR STUDENT WELL-BEING</span>
          </div>
        </footer>
      </main>

    </div>
  );
}
