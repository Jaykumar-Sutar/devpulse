"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Role = "Admin" | "Developer";

interface Project {
  id: string;
  name: string;
}

interface Member {
  id: string;
  name: string;
}

interface Task {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  assigneeId: string;
  assigneeName: string;
  completed: boolean;
}

interface DropdownOption {
  value: string;
  label: string;
}

interface PortalDropdownProps {
  label: string;
  placeholder: string;
  value: string;
  options: DropdownOption[];
  onChange: (nextValue: string) => void;
}

function PortalDropdown({
  label,
  placeholder,
  value,
  options,
  onChange,
}: PortalDropdownProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 220 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 200),
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();

    const handleScrollOrResize = () => setOpen(false);
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  const selectedLabel =
    options.find((opt) => opt.value === value)?.label ?? placeholder;

  return (
    <div className="relative flex-1 min-w-[180px]">
      <span className="sr-only">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => {
          updatePosition();
          setOpen((prev) => !prev);
        }}
        className="flex w-full items-center justify-between rounded-xl border border-emerald-500/40 bg-[#0b1220] px-4 py-2.5 text-left text-sm text-slate-100 transition hover:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      >
        <span className={value ? "text-slate-100" : "text-slate-400"}>
          {selectedLabel}
        </span>
        <span className="ml-2 text-xs text-slate-400">{open ? "▲" : "▼"}</span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
            }}
            className="fixed z-[9999] max-h-60 overflow-y-auto rounded-xl border border-slate-700 bg-[#0f172a] py-1 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="block w-full px-4 py-2 text-left text-sm text-slate-400 hover:bg-slate-800"
            >
              {placeholder}
            </button>
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`block w-full px-4 py-2 text-left text-sm transition ${
                  option.value === value
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-slate-100 hover:bg-slate-800"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

const INITIAL_PROJECTS: Project[] = [
  { id: "p1", name: "API Gateway v2" },
  { id: "p2", name: "Auth Service" },
  { id: "p3", name: "Billing Ledger" },
];

const INITIAL_MEMBERS: Member[] = [
  { id: "m1", name: "Jaykumar Sutar" },
  { id: "m2", name: "Sneha Deshmukh" },
  { id: "m3", name: "Rohan Joshi" },
];

const INITIAL_TASKS: Task[] = [
  {
    id: "t1",
    title: "Add x-workspace-id middleware check",
    projectId: "p1",
    projectName: "API Gateway v2",
    assigneeId: "m1",
    assigneeName: "Jaykumar Sutar",
    completed: true,
  },
  {
    id: "t2",
    title: "Verify BEGIN/COMMIT/ROLLBACK on task create",
    projectId: "p3",
    projectName: "Billing Ledger",
    assigneeId: "m3",
    assigneeName: "Rohan Joshi",
    completed: false,
  },
];

export default function DevPulsePage() {
  const API_BASE =
    process.env.NEXT_PUBLIC_API_URL ?? "https://devpulse-api.onrender.com";

  const [role, setRole] = useState<Role>("Admin");
  const [workspaceId] = useState("ws-demo-01");
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sync assignee filter with URL query string
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initialAssignee = params.get("assignee") ?? "";
    if (initialAssignee) {
      setAssigneeFilter(initialAssignee);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (assigneeFilter) {
      url.searchParams.set("assignee", assigneeFilter);
    } else {
      url.searchParams.delete("assignee");
    }
    window.history.replaceState({}, "", url.toString());
  }, [assigneeFilter]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId || !assigneeId) {
      setStatusMessage("Enter a title, project, and assignee first.");
      return;
    }

    const project = INITIAL_PROJECTS.find((p) => p.id === projectId);
    const member = INITIAL_MEMBERS.find((m) => m.id === assigneeId);
    if (!project || !member) return;

    const newTask: Task = {
      id: `t-${Date.now()}`,
      title: title.trim(),
      projectId: project.id,
      projectName: project.name,
      assigneeId: member.id,
      assigneeName: member.name,
      completed: false,
    };

    setTasks((prev) => [newTask, ...prev]);
    setTitle("");
    setStatusMessage(`Task created in workspace ${workspaceId}.`);

    // Optional live backend sync (safe no-op if offline during demo)
    try {
      await fetch(`${API_BASE}/api/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-workspace-id": workspaceId,
          "x-role": role,
        },
        body: JSON.stringify({
          title: newTask.title,
          projectId: newTask.projectId,
          assigneeId: newTask.assigneeId,
        }),
      });
    } catch {
      // Keep optimistic state during cold-start/demo recording
    }
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    if (role !== "Admin") {
      setStatusMessage("403 Forbidden: Developer role cannot delete tasks.");
      return;
    }
    setTasks((prev) => prev.filter((task) => task.id !== id));
    setStatusMessage("Task deleted by Admin.");
  };

  const visibleTasks = assigneeFilter
    ? tasks.filter((t) => t.assigneeId === assigneeFilter)
    : tasks;

  return (
    <main className="min-h-screen bg-[#060b14] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0c1424] p-5">
          <div>
            <h1 className="text-xl font-semibold text-white">DevPulse</h1>
            <p className="text-xs text-slate-400">
              Workspace: <span className="font-mono text-emerald-400">{workspaceId}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["Admin", "Developer"] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setStatusMessage(`Switched active role to ${r}.`);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  role === r
                    ? "bg-emerald-500 text-slate-950"
                    : "border border-slate-700 bg-slate-900 text-slate-300"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </header>

        {/* Note: no overflow-hidden on this card so portals never clip */}
        <section className="rounded-2xl border border-emerald-500/25 bg-[#0c1424] p-5 shadow-lg">
          <form onSubmit={handleAddTask} className="space-y-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add URL query sync for task filters"
              className="w-full rounded-xl border border-slate-700 bg-[#080f1d] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />

            <div className="flex flex-wrap gap-3">
              <PortalDropdown
                label="Select Project"
                placeholder="Select Project"
                value={projectId}
                options={INITIAL_PROJECTS.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
                onChange={setProjectId}
              />

              <PortalDropdown
                label="Assign To"
                placeholder="Assign To"
                value={assigneeId}
                options={INITIAL_MEMBERS.map((m) => ({
                  value: m.id,
                  label: m.name,
                }))}
                onChange={setAssigneeId}
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Add Task
            </button>
          </form>

          {statusMessage && (
            <p className="mt-3 text-xs text-emerald-300">{statusMessage}</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0c1424] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-emerald-400">
              Tasks &amp; Workflow
            </h2>
            <div className="w-56">
              <PortalDropdown
                label="Filter by Assignee"
                placeholder="All Assignees"
                value={assigneeFilter}
                options={INITIAL_MEMBERS.map((m) => ({
                  value: m.id,
                  label: m.name,
                }))}
                onChange={setAssigneeFilter}
              />
            </div>
          </div>

          {/* Bounded scroll only on the task list */}
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {visibleTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No tasks found for this filter.
              </p>
            ) : (
              visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080f1d] px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id)}
                    className="flex-1 text-left"
                  >
                    <p
                      className={`text-sm font-medium ${
                        task.completed
                          ? "text-slate-400 line-through"
                          : "text-white"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-400">
                      {task.projectName} · {task.assigneeName}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}