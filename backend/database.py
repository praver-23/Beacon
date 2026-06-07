import os
import sqlite3
import uuid
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load local environment variables
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

use_supabase = False
supabase_client = None

if SUPABASE_URL and SUPABASE_KEY:
    try:
        from supabase import create_client, Client
        supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
        use_supabase = True
        print("Successfully connected to Supabase.")
    except Exception as e:
        print(f"Failed to connect to Supabase: {e}. Falling back to SQLite.")
else:
    print("Supabase credentials not found. Using local SQLite database.")

DB_FILE = "beacon.db"

def init_sqlite_db():
    """Initializes local SQLite database and tables if not using Supabase."""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    # Create tasks table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        completed INTEGER DEFAULT 0,
        category TEXT,
        created_at TEXT NOT NULL
    )
    """)
    # Create logs table (focus timer logs)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS logs (
        id TEXT PRIMARY KEY,
        task_id TEXT,
        duration_seconds INTEGER NOT NULL,
        notes TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE SET NULL
    )
    """)
    conn.commit()
    conn.close()

if not use_supabase:
    init_sqlite_db()

# --- DATABASE INTERFACE FUNCTIONS ---

def get_tasks():
    if use_supabase:
        try:
            response = supabase_client.table("tasks").select("*").order("created_at", desc=True).execute()
            return response.data
        except Exception as e:
            print(f"Supabase get_tasks error: {e}. Falling back to SQLite.")
    
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks ORDER BY created_at DESC")
    tasks = [dict(row) for row in cursor.fetchall()]
    # Convert integer completed to boolean
    for t in tasks:
        t["completed"] = bool(t["completed"])
    conn.close()
    return tasks

def create_task(title: str, category: str = "General"):
    task_id = str(uuid.uuid4())
    created_at = datetime.utcnow().isoformat()
    
    if use_supabase:
        try:
            data = {"id": task_id, "title": title, "completed": False, "category": category, "created_at": created_at}
            response = supabase_client.table("tasks").insert(data).execute()
            return response.data[0]
        except Exception as e:
            print(f"Supabase create_task error: {e}. Falling back to SQLite.")
            
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO tasks (id, title, completed, category, created_at) VALUES (?, ?, ?, ?, ?)",
        (task_id, title, 0, category, created_at)
    )
    conn.commit()
    conn.close()
    return {"id": task_id, "title": title, "completed": False, "category": category, "created_at": created_at}

def update_task(task_id: str, completed: bool):
    if use_supabase:
        try:
            response = supabase_client.table("tasks").update({"completed": completed}).eq("id", task_id).execute()
            if response.data:
                return response.data[0]
        except Exception as e:
            print(f"Supabase update_task error: {e}. Falling back to SQLite.")
            
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("UPDATE tasks SET completed = ? WHERE id = ?", (1 if completed else 0, task_id))
    conn.commit()
    # Fetch updated
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        t = dict(row)
        t["completed"] = bool(t["completed"])
        return t
    return None

def delete_task(task_id: str):
    if use_supabase:
        try:
            response = supabase_client.table("tasks").delete().eq("id", task_id).execute()
            return True
        except Exception as e:
            print(f"Supabase delete_task error: {e}. Falling back to SQLite.")
            
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    conn.commit()
    conn.close()
    return True

def create_log(duration_seconds: int, notes: str = "", task_id: str = None):
    log_id = str(uuid.uuid4())
    created_at = datetime.utcnow().isoformat()
    
    if use_supabase:
        try:
            data = {
                "id": log_id,
                "task_id": task_id,
                "duration_seconds": duration_seconds,
                "notes": notes,
                "created_at": created_at
            }
            response = supabase_client.table("logs").insert(data).execute()
            return response.data[0]
        except Exception as e:
            print(f"Supabase create_log error: {e}. Falling back to SQLite.")
            
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO logs (id, task_id, duration_seconds, notes, created_at) VALUES (?, ?, ?, ?, ?)",
        (log_id, task_id, duration_seconds, notes, created_at)
    )
    conn.commit()
    conn.close()
    return {
        "id": log_id,
        "task_id": task_id,
        "duration_seconds": duration_seconds,
        "notes": notes,
        "created_at": created_at
    }

def get_logs():
    if use_supabase:
        try:
            response = supabase_client.table("logs").select("*").order("created_at", desc=True).execute()
            return response.data
        except Exception as e:
            print(f"Supabase get_logs error: {e}. Falling back to SQLite.")
            
    # SQLite Fallback
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM logs ORDER BY created_at DESC")
    logs = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return logs

def get_stats():
    """Calculates user statistics: heatmap, completion rates, streaks, and focus times."""
    tasks = get_tasks()
    logs = get_logs()
    
    # 1. Total Focus Time
    total_focus_seconds = sum(log["duration_seconds"] for log in logs)
    
    # 2. Completion Rate
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t["completed"])
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0
    
    # 3. Heatmap Data (Activity count per date)
    # Count task creation, task completion, and focus log creation events by local/UTC date
    activity_dates = {}
    
    def add_activity(date_str):
        if not date_str:
            return
        # Parse date part (YYYY-MM-DD)
        date_part = date_str.split("T")[0]
        activity_dates[date_part] = activity_dates.get(date_part, 0) + 1

    for t in tasks:
        # Count creation date
        add_activity(t["created_at"])
    
    for l in logs:
        # Count log date
        add_activity(l["created_at"])
        
    # Format for heatmap: [{"date": "YYYY-MM-DD", "count": X}]
    heatmap = [{"date": k, "count": v} for k, v in activity_dates.items()]
    
    # 4. Streak calculation (consecutive days of activity)
    streak_days = sorted(list(activity_dates.keys()))
    current_streak = 0
    longest_streak = 0
    
    if streak_days:
        # Get local/UTC today and yesterday
        today = datetime.utcnow().date()
        yesterday = today - timedelta(days=1)
        
        # Parse dates to date objects
        dates = sorted([datetime.strptime(d, "%Y-%m-%d").date() for d in streak_days])
        
        # Calculate streaks
        temp_streak = 1
        longest_streak = 1
        for i in range(1, len(dates)):
            diff = dates[i] - dates[i-1]
            if diff == timedelta(days=1):
                temp_streak += 1
            elif diff > timedelta(days=1):
                longest_streak = max(longest_streak, temp_streak)
                temp_streak = 1
        longest_streak = max(longest_streak, temp_streak)
        
        # Current streak check
        # If the last activity date is today or yesterday, streak is active
        last_active_date = dates[-1]
        if last_active_date == today or last_active_date == yesterday:
            # Recompute current active streak starting from the end
            current_streak = 1
            idx = len(dates) - 1
            while idx > 0:
                diff = dates[idx] - dates[idx-1]
                if diff == timedelta(days=1):
                    current_streak += 1
                    idx -= 1
                elif diff == timedelta(days=0):
                    idx -= 1
                else:
                    break
        else:
            current_streak = 0
            
    return {
        "total_focus_seconds": total_focus_seconds,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "completion_rate": round(completion_rate, 1),
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "heatmap": heatmap
    }
