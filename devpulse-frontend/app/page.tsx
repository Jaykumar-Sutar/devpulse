'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Toaster, toast } from 'sonner';

interface User {
  id: number;
  name: string;
  email?: string;
  role: string;
}

interface Project {
  id: number;
  title?: string;
  name?: string;
  description: string;
}

interface Task {
  id: number;
  title?: string;
  name?: string;
  task_name?: string;
  description?: string;
  status: string;
  project_id?: number;
  projectId?: number;
  assigned_to?: number;
  userId?: number;
  user_id?: number;
}

interface SelectOption {
  id: string;
  label: string;
}

function DropdownSelect({
  id,
  options,
  value,
  onChange,
  placeholder,
  accent = 'emerald',
}: {
  id?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  accent?: 'emerald' | 'indigo';
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((opt) => opt.id === value);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const focusBorder =
    accent === 'indigo'
      ? 'focus:border-indigo-500 hover:border-indigo-400/70'
      : 'focus:border-emerald-500 hover:border-emerald-400/70';

  const activeOptionClass =
    accent === 'indigo' ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white';

  return (
    <div ref={containerRef} className={`relative ${open ? 'z-[100]' : 'z-10'}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100 focus:outline-none ${focusBorder} flex items-center justify-between gap-2 cursor-pointer transition`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <span className="shrink-0 w-5 h-5 rounded-md bg-slate-800/90 border border-slate-600/80 flex items-center justify-center text-emerald-300">
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
            className={`w-3.5 h-3.5 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 z-[999] mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 shadow-2xl py-1"
        >
          <li>
            <button
              type="button"
              role="option"
              aria-selected={value === ''}
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              {placeholder}
            </button>
          </li>
          {options.map((option) => {
            const isSelected = option.id === value;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-xs cursor-pointer ${
                    isSelected ? activeOptionClass : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DashboardContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // RBAC Simulation State: 'admin' or 'developer'
  const [userRole, setUserRole] = useState<'admin' | 'developer'>('admin');

  // Form input states
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState('');

  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProjectId, setNewTaskProjectId] = useState('');
  const [newTaskAssignedTo, setNewTaskAssignedTo] = useState('');

  // Derive Filter States directly from URL Query Params
  const userParam = searchParams.get('user');
  const projectParam = searchParams.get('project');
  const selectedUserId = userParam ? Number(userParam) : null;
  const selectedProjectId = projectParam ? Number(projectParam) : null;

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://devpulse-5fvi.onrender.com';

  // Retrieve or generate a unique per-browser workspace ID & pass user role
  const getWorkspaceHeaders = () => {
    let workspaceId = localStorage.getItem('devpulse_workspace_id');
    if (!workspaceId) {
      workspaceId = crypto.randomUUID();
      localStorage.setItem('devpulse_workspace_id', workspaceId);
    }
    return {
      'Content-Type': 'application/json',
      'x-workspace-id': workspaceId,
      'x-user-role': userRole,
    };
  };

  // Helper to update URL query parameters cleanly
  const updateFilters = (newUserId: number | null, newProjectId: number | null) => {
    const params = new URLSearchParams(searchParams.toString());

    if (newUserId) {
      params.set('user', String(newUserId));
    } else {
      params.delete('user');
    }

    if (newProjectId) {
      params.set('project', String(newProjectId));
    } else {
      params.delete('project');
    }

    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  };

  const fetchData = useCallback(
    async (isInitialLoad = false) => {
      if (isInitialLoad) {
        setLoading(true);
        setLoadError(null);
        setSlowLoad(false);
      }

      const slowTimer = isInitialLoad
        ? setTimeout(() => {
            setSlowLoad(true);
          }, 3500)
        : null;

      try {
        const workspaceId =
          typeof window !== 'undefined'
            ? localStorage.getItem('devpulse_workspace_id') || 'default-workspace'
            : 'default-workspace';

        const headers = {
          'Content-Type': 'application/json',
          'x-workspace-id': workspaceId,
        };

        const [usersRes, projectsRes, tasksRes] = await Promise.all([
          fetch(`${API_URL}/api/users`, { headers }),
          fetch(`${API_URL}/api/projects`, { headers }),
          fetch(`${API_URL}/api/tasks`, { headers }),
        ]);

        if (!usersRes.ok || !projectsRes.ok || !tasksRes.ok) {
          throw new Error('Backend responded with an error while loading workspace data');
        }

        const [usersData, projectsData, tasksData] = await Promise.all([
          usersRes.json(),
          projectsRes.json(),
          tasksRes.json(),
        ]);

        setUsers(Array.isArray(usersData) ? usersData : []);
        setProjects(Array.isArray(projectsData) ? projectsData : []);
        setTasks(Array.isArray(tasksData) ? tasksData : []);
        setLoadError(null);
      } catch (err: unknown) {
        console.error('Error fetching data:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to sync workspace data';
        if (isInitialLoad) {
          setLoadError(message);
        } else {
          toast.error(message);
        }
      } finally {
        if (slowTimer) clearTimeout(slowTimer);
        setLoading(false);
        setSlowLoad(false);
      }
    },
    [API_URL]
  );

  useEffect(() => {
    fetchData(true);
  }, [fetchData]);

  // Create User Handler
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserRole.trim()) {
      toast.warning('Please enter both a name and a role');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: getWorkspaceHeaders(),
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          role: newUserRole.trim(),
        }),
      });
      if (res.ok) {
        toast.success(`Team member "${newUserName.trim()}" added`);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserRole('');
        fetchData(false);
      } else {
        toast.error('Could not add team member');
      }
    } catch (err) {
      console.error('Error creating user:', err);
      toast.error('Network error while adding user');
    }
  };

  // Create Project Handler
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) {
      toast.warning('Please enter a project title');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/projects`, {
        method: 'POST',
        headers: getWorkspaceHeaders(),
        body: JSON.stringify({
          title: newProjectTitle.trim(),
          description: newProjectDesc.trim(),
        }),
      });
      if (res.ok) {
        toast.success(`Project "${newProjectTitle.trim()}" created`);
        setNewProjectTitle('');
        setNewProjectDesc('');
        fetchData(false);
      } else {
        toast.error('Could not create project');
      }
    } catch (err) {
      console.error('Error creating project:', err);
      toast.error('Network error while creating project');
    }
  };

  // Create Task Handler
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      toast.warning('Please enter a task title');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/tasks`, {
        method: 'POST',
        headers: getWorkspaceHeaders(),
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          project_id: newTaskProjectId
            ? Number(newTaskProjectId)
            : selectedProjectId || projects[0]?.id || 1,
          assigned_to: newTaskAssignedTo
            ? Number(newTaskAssignedTo)
            : selectedUserId || users[0]?.id || 1,
          status: 'In Progress',
        }),
      });

      if (res.ok) {
        toast.success('New task added to workflow');
        setNewTaskTitle('');
        setNewTaskProjectId('');
        setNewTaskAssignedTo('');
        fetchData(false);
      } else {
        toast.error('Could not create task');
      }
    } catch (err) {
      console.error('Error creating task:', err);
      toast.error('Network error while creating task');
    }
  };

  // Update Task Status Handler
  const handleUpdateStatus = async (taskId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'Completed' ? 'In Progress' : 'Completed';
    try {
      const res = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: getWorkspaceHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        toast.success(`Task marked as ${nextStatus}`);
        fetchData(false);
      }
    } catch (err) {
      console.error('Error updating task status:', err);
      toast.error('Failed to update task status');
    }
  };

  // Delete Task Handler (Protected by RBAC)
  const handleDeleteTask = async (taskId: number) => {
    if (userRole !== 'admin') {
      toast.error('Access Denied: Admin privileges required to delete tasks.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: getWorkspaceHeaders(),
      });
      if (res.status === 403) {
        toast.error('Access Denied: Admin privileges required.');
        return;
      }
      if (res.ok) {
        toast.success('Task deleted');
        fetchData(false);
      }
    } catch (err) {
      console.error('Error deleting task:', err);
      toast.error('Failed to delete task');
    }
  };

  // Delete User Handler (Protected by RBAC)
  const handleDeleteUser = async (userId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (userRole !== 'admin') {
      toast.error('Access Denied: Admin privileges required to delete users.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/users/${userId}`, {
        method: 'DELETE',
        headers: getWorkspaceHeaders(),
      });
      if (res.status === 403) {
        toast.error('Access Denied: Admin privileges required.');
        return;
      }
      if (res.ok) {
        if (selectedUserId === userId) updateFilters(null, selectedProjectId);
        toast.success('Team member removed');
        fetchData(false);
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      toast.error('Failed to remove user');
    }
  };

  // Delete Project Handler (Protected by RBAC)
  const handleDeleteProject = async (projectId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (userRole !== 'admin') {
      toast.error('Access Denied: Admin privileges required to delete projects.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: getWorkspaceHeaders(),
      });
      if (res.status === 403) {
        toast.error('Access Denied: Admin privileges required.');
        return;
      }
      if (res.ok) {
        if (selectedProjectId === projectId) updateFilters(selectedUserId, null);
        toast.success('Project deleted');
        fetchData(false);
      }
    } catch (err) {
      console.error('Error deleting project:', err);
      toast.error('Failed to delete project');
    }
  };

  // Flexible Filter logic supporting multiple database key variations
  const filteredTasks = tasks.filter((task) => {
    const taskProjectId = task.project_id ?? task.projectId;
    const taskUserId = task.assigned_to ?? task.userId ?? task.user_id;

    if (selectedProjectId && taskProjectId !== selectedProjectId) return false;
    if (selectedUserId && taskUserId !== selectedUserId) return false;
    return true;
  });

  // Strict Filter for projects associated with the selected user's tasks
  const filteredProjects = projects.filter((project) => {
    if (!selectedUserId) return true;
    const hasAssignedTask = tasks.some((task) => {
      const taskProjectId = task.project_id ?? task.projectId;
      const taskUserId = task.assigned_to ?? task.userId ?? task.user_id;
      return taskProjectId === project.id && taskUserId === selectedUserId;
    });
    return hasAssignedTask;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-indigo-400 font-medium text-lg gap-3 px-4 text-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(99,102,241,0.8)]"></div>
        <p>Loading DevPulse Enterprise Workspace...</p>
        {slowLoad && (
          <p className="text-xs text-slate-400 max-w-md font-normal">
            Backend service may be waking up from idle on Render—this can take a few moments on first load.
          </p>
        )}
      </div>
    );
  }

  if (loadError && users.length === 0 && projects.length === 0 && tasks.length === 0) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 gap-4 px-4 text-center">
        <p className="text-rose-400 font-semibold text-base">Unable to load DevPulse workspace</p>
        <p className="text-xs text-slate-400 max-w-md">{loadError}</p>
        <button
          type="button"
          onClick={() => fetchData(true)}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white pb-20 relative overflow-hidden">
      <Toaster theme="dark" position="bottom-right" richColors />

      {/* Background Neon Ambient Glows */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px] pointer-events-none animate-pulse"></div>
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-emerald-600/20 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-10 left-1/3 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Enterprise Navbar */}
      <nav className="border-b border-indigo-500/20 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50 px-8 py-4 flex justify-between items-center shadow-[0_4px_30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-emerald-400 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.6)] text-xl font-black">
            ⚡
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              DevPulse{' '}
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full font-semibold shadow-[0_0_10px_rgba(99,102,241,0.3)]">
                v1.0 Enterprise
              </span>
            </h1>
            <p className="text-xs text-slate-400">Engineering Analytics &amp; Task Manager</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* RBAC Role Simulator Toggle */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-400 font-medium">Role:</span>
            <button
              type="button"
              onClick={() => {
                const nextRole = userRole === 'admin' ? 'developer' : 'admin';
                setUserRole(nextRole);
                toast.info(`Switched role to ${nextRole.toUpperCase()}`);
              }}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer shadow-sm ${
                userRole === 'admin'
                  ? 'bg-indigo-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.6)]'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {userRole === 'admin' ? '🛡️ Admin' : '💻 Developer'}
            </button>
          </div>

          {(selectedProjectId || selectedUserId) && (
            <button
              type="button"
              onClick={() => updateFilters(null, null)}
              className="text-xs bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 px-3 py-1.5 rounded-full font-medium transition cursor-pointer shadow-[0_0_10px_rgba(99,102,241,0.2)]"
            >
              Reset Filters ✕
            </button>
          )}
          <div className="hidden sm:flex items-center gap-2 bg-slate-900/80 border border-emerald-500/30 px-3 py-1.5 rounded-full text-xs text-emerald-400 font-medium shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,1)]"></span>
            Private Workspace Active
          </div>
        </div>
      </nav>

      {/* Main Dashboard Content */}
      <div className="max-w-7xl mx-auto px-6 pt-10 relative z-10">
        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-indigo-500/30 p-5 rounded-2xl backdrop-blur flex items-center justify-between shadow-[0_0_25px_rgba(99,102,241,0.1)]">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Users</p>
              <p className="text-2xl font-extrabold text-indigo-400 mt-1">{users.length}</p>
            </div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl text-xl border border-indigo-500/20">👤</div>
          </div>

          <div className="bg-slate-900/60 border border-amber-500/30 p-5 rounded-2xl backdrop-blur flex items-center justify-between shadow-[0_0_25px_rgba(245,158,11,0.1)]">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Projects</p>
              <p className="text-2xl font-extrabold text-amber-400 mt-1">{projects.length}</p>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl text-xl border border-amber-500/20">📁</div>
          </div>

          <div className="bg-slate-900/60 border border-emerald-500/30 p-5 rounded-2xl backdrop-blur flex items-center justify-between shadow-[0_0_25px_rgba(16,185,129,0.1)]">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Tasks</p>
              <p className="text-2xl font-extrabold text-emerald-400 mt-1">{tasks.length}</p>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl text-xl border border-emerald-500/20">📝</div>
          </div>
        </div>

        {/* Top Creation Forms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* 1. Add User Form */}
          <div className="bg-slate-900/80 border border-indigo-500/30 p-6 rounded-2xl shadow-[0_0_30px_rgba(99,102,241,0.15)] backdrop-blur flex flex-col justify-between">
            <h2 className="text-sm font-semibold text-indigo-400 mb-3 flex items-center gap-2">
              <span>👤</span> Add New Team Member
            </h2>
            <form onSubmit={handleCreateUser} className="flex flex-col gap-2.5">
              <input
                type="text"
                name="userName"
                id="userName"
                autoComplete="name"
                placeholder="Name (e.g., Alex)"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
              />
              <input
                type="email"
                name="userEmail"
                id="userEmail"
                autoComplete="email"
                placeholder="Email (e.g., alex@landmark.com)"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
              />
              <input
                type="text"
                name="userRole"
                id="userRole"
                autoComplete="organization-title"
                placeholder="Role (e.g., Backend Lead)"
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded-xl font-semibold text-xs transition shadow-[0_0_15px_rgba(99,102,241,0.5)] cursor-pointer mt-1"
              >
                Add User
              </button>
            </form>
          </div>

          {/* 2. Add Project Form */}
          <div className="bg-slate-900/80 border border-amber-500/30 p-6 rounded-2xl shadow-[0_0_30px_rgba(245,158,11,0.15)] backdrop-blur flex flex-col justify-between">
            <h2 className="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-2">
              <span>📁</span> Add New Project
            </h2>
            <form onSubmit={handleCreateProject} className="flex flex-col gap-2.5">
              <input
                type="text"
                name="projectTitle"
                id="projectTitle"
                autoComplete="off"
                placeholder="Project Title"
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-xs"
              />
              <textarea
                name="projectDescription"
                id="projectDescription"
                autoComplete="off"
                placeholder="Short Description"
                rows={2}
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-xs resize-none"
              />
              <button
                type="submit"
                className="bg-amber-600 hover:bg-amber-500 py-2.5 rounded-xl font-semibold text-xs transition shadow-[0_0_15px_rgba(245,158,11,0.5)] cursor-pointer mt-1"
              >
                Add Project
              </button>
            </form>
          </div>

          {/* 3. Create Task Form */}
          <div className="relative z-30 bg-slate-900/80 border border-emerald-500/30 p-6 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.15)] backdrop-blur flex flex-col justify-between">
            <h2 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
              <span>✨</span> Create New Task
            </h2>
            <form onSubmit={handleCreateTask} className="flex flex-col gap-2.5">
              <input
                type="text"
                name="taskTitle"
                id="taskTitle"
                autoComplete="off"
                placeholder="What needs to be done?"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <DropdownSelect
                  id="taskProject"
                  options={projects.map((p) => ({
                    id: String(p.id),
                    label: p.title || p.name || '',
                  }))}
                  value={newTaskProjectId}
                  onChange={setNewTaskProjectId}
                  placeholder="Select Project"
                  accent="emerald"
                />
                <DropdownSelect
                  id="taskAssignee"
                  options={users.map((u) => ({
                    id: String(u.id),
                    label: u.name,
                  }))}
                  value={newTaskAssignedTo}
                  onChange={setNewTaskAssignedTo}
                  placeholder="Assign To"
                  accent="emerald"
                />
              </div>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-xl font-semibold text-xs transition shadow-[0_0_15px_rgba(16,185,129,0.5)] cursor-pointer mt-1"
              >
                Add Task
              </button>
            </form>
          </div>
        </div>

        {/* 3-Column Enterprise Data Grid Layout */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Users Column */}
          <div className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl shadow-xl backdrop-blur">
            <h3 className="text-base font-bold mb-4 text-indigo-400 flex items-center justify-between border-b border-slate-800/60 pb-3">
              <span className="flex items-center gap-2">👤 Team Members</span>
              <span className="text-[10px] text-slate-500 font-normal">(Click to filter)</span>
            </h3>
            {users.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No users yet. Add a team member above!</p>
            ) : (
              <div className="space-y-3">
                {users.map((user) => {
                  const isSelected = selectedUserId === user.id;
                  return (
                    <div
                      key={user.id}
                      onClick={() => updateFilters(isSelected ? null : user.id, selectedProjectId)}
                      className={`p-4 rounded-xl transition cursor-pointer border flex justify-between items-start ${
                        isSelected
                          ? 'bg-indigo-950/80 border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.4)]'
                          : 'bg-slate-950/70 border-slate-800/70 hover:border-indigo-500/40 hover:shadow-[0_0_15px_rgba(99,102,241,0.15)]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-slate-200 text-sm flex items-center gap-2">
                          {user.name}
                          {isSelected && <span className="text-[10px] text-indigo-400 font-bold">Active ✓</span>}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{user.email || 'No email provided'}</p>
                        <p className="text-xs text-indigo-300/80 mt-0.5 font-medium">{user.role}</p>
                      </div>
                      {userRole === 'admin' ? (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteUser(user.id, e)}
                          className="text-xs text-rose-400 hover:text-rose-300 p-1 transition cursor-pointer font-medium"
                          title="Delete User"
                        >
                          ✕
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600" title="Admin privileges required to delete">
                          🔒
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Projects Column */}
          <div className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl shadow-xl backdrop-blur">
            <h3 className="text-base font-bold mb-4 text-amber-400 flex items-center justify-between border-b border-slate-800/60 pb-3">
              <span className="flex items-center gap-2">📁 Projects</span>
              <span className="text-[10px] text-slate-500 font-normal">(Click to filter)</span>
            </h3>
            {filteredProjects.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No projects found.</p>
            ) : (
              <div className="space-y-3">
                {filteredProjects.map((project) => {
                  const isSelected = selectedProjectId === project.id;
                  return (
                    <div
                      key={project.id}
                      onClick={() => updateFilters(selectedUserId, isSelected ? null : project.id)}
                      className={`p-4 rounded-xl transition cursor-pointer border flex justify-between items-start ${
                        isSelected
                          ? 'bg-amber-950/80 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                          : 'bg-slate-950/70 border-slate-800/70 hover:border-amber-500/40 hover:shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-slate-200 text-sm flex items-center gap-2">
                          {project.title || project.name}
                          {isSelected && <span className="text-[10px] text-amber-400 font-bold">Active ✓</span>}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{project.description}</p>
                      </div>
                      {userRole === 'admin' ? (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteProject(project.id, e)}
                          className="text-xs text-rose-400 hover:text-rose-300 p-1 transition cursor-pointer font-medium"
                          title="Delete Project"
                        >
                          ✕
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600" title="Admin privileges required to delete">
                          🔒
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tasks Column */}
          <div className="bg-slate-900/50 border border-slate-800/80 p-6 rounded-2xl shadow-xl backdrop-blur">
            <h3 className="text-base font-bold mb-4 text-emerald-400 flex items-center gap-2 border-b border-slate-800/60 pb-3">
              <span>📝</span> Tasks &amp; Workflow
            </h3>
            {filteredTasks.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No tasks found for this filter.</p>
            ) : (
              <div className="space-y-3">
                {filteredTasks.map((task, index) => {
                  const assignedProject = projects.find(
                    (p) => p.id === (task.project_id ?? task.projectId)
                  );
                  const assignedUser = users.find(
                    (u) => u.id === (task.assigned_to ?? task.userId ?? task.user_id)
                  );
                  const isCompleted = task.status === 'Completed';

                  return (
                    <div
                      key={task.id || index}
                      className="p-4 bg-slate-950/70 border border-slate-800/70 rounded-xl hover:border-emerald-500/40 hover:shadow-[0_0_15px_rgba(16,185,129,0.15)] transition shadow-sm flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <p className="font-semibold text-slate-200 text-sm">
                            {task.title || task.task_name || task.name || 'Untitled Task'}
                          </p>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              isCompleted
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {task.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Project: {assignedProject?.title || assignedProject?.name || 'General'}
                        </p>
                        <p className="text-xs text-slate-400">
                          Assignee: {assignedUser?.name || 'Unassigned'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(task.id, task.status)}
                          className="text-xs text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
                        >
                          {isCompleted ? 'Reopen Task' : 'Mark Completed'}
                        </button>
                        {userRole === 'admin' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                          >
                            Delete
                          </button>
                        ) : (
                          <span className="text-xs text-slate-600" title="Admin privileges required to delete">
                            🔒
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-indigo-400 text-sm">
          Loading workspace...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}