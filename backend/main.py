from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import database

app = FastAPI(title="Beacon Student Productivity Hub API")

# Enable CORS for the local React/Vite development server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For dev simplicity, allow all. In production, restrict.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- PYDANTIC SCHEMAS ---

class TaskCreate(BaseModel):
    title: str
    category: Optional[str] = "General"

class TaskUpdate(BaseModel):
    completed: bool

class LogCreate(BaseModel):
    duration_seconds: int
    notes: Optional[str] = ""
    task_id: Optional[str] = None

# --- API ENDPOINTS ---

@app.get("/api/tasks")
def read_tasks():
    try:
        return database.get_tasks()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/tasks")
def add_task(task: TaskCreate):
    if not task.title.strip():
        raise HTTPException(status_code=400, detail="Task title cannot be empty.")
    try:
        return database.create_task(title=task.title, category=task.category)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/tasks/{task_id}")
def update_task_status(task_id: str, payload: TaskUpdate):
    try:
        updated = database.update_task(task_id, completed=payload.completed)
        if not updated:
            raise HTTPException(status_code=404, detail="Task not found.")
        return updated
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/tasks/{task_id}")
def remove_task(task_id: str):
    try:
        success = database.delete_task(task_id)
        if not success:
            raise HTTPException(status_code=404, detail="Task not found.")
        return {"status": "success", "message": f"Task {task_id} deleted."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/logs")
def read_logs():
    try:
        return database.get_logs()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/logs")
def add_log(log: LogCreate):
    if log.duration_seconds <= 0:
        raise HTTPException(status_code=400, detail="Duration must be positive.")
    try:
        return database.create_log(
            duration_seconds=log.duration_seconds,
            notes=log.notes,
            task_id=log.task_id
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stats")
def read_stats():
    try:
        return database.get_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
