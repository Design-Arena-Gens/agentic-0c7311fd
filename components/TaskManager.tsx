"use client";
import { useEffect, useMemo, useState } from "react";

type Task = { id: string; title: string; done: boolean };

export default function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("jarvis.tasks");
    if (saved) setTasks(JSON.parse(saved));
  }, []);
  useEffect(() => {
    localStorage.setItem("jarvis.tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    function onAdd(e: any) {
      if (!e.detail?.title) return;
      addTask(e.detail.title);
    }
    function onList() {
      // no-op; UI already shows
    }
    window.addEventListener("jarvis:addTask", onAdd as any);
    window.addEventListener("jarvis:listTasks", onList as any);
    return () => {
      window.removeEventListener("jarvis:addTask", onAdd as any);
      window.removeEventListener("jarvis:listTasks", onList as any);
    };
  }, []);

  function addTask(title: string) {
    if (!title.trim()) return;
    setTasks(prev => [{ id: crypto.randomUUID(), title: title.trim(), done: false }, ...prev]);
    setInput("");
  }

  const stats = useMemo(() => ({ total: tasks.length, done: tasks.filter(t => t.done).length }), [tasks]);

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <div className="hstack">
        <input className="input" placeholder="Add a task" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key==='Enter' && addTask(input)} />
        <button className="button" onClick={() => addTask(input)}>Add</button>
      </div>
      <div className="badge">{stats.done} / {stats.total} completed</div>
      <div className="card vstack" style={{ gap: 8 }}>
        {tasks.map(t => (
          <div key={t.id} className="hstack" style={{ justifyContent: "space-between" }}>
            <label className="hstack" style={{ gap: 8 }}>
              <input type="checkbox" checked={t.done} onChange={() => setTasks(prev => prev.map(p => p.id===t.id? { ...p, done: !p.done }: p))} />
              <span style={{ textDecoration: t.done? 'line-through':'none' }}>{t.title}</span>
            </label>
            <button className="button secondary" onClick={() => setTasks(prev => prev.filter(p => p.id !== t.id))}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
