/* CompanyOS v0.1 — internal company state, governance and audit foundation.
   No network calls, no fabricated research, no external actions, no trade execution. */
(() => {
  "use strict";
  const KEY = "signals.companyos.v1";
  const VERSION = 1;
  const now = () => new Date().toISOString();
  const id = (prefix) => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const seed = {
    version: VERSION,
    organisation: { name: "AI Company", status: "founding", autonomy: "bounded" },
    departments: [
      { id:"trading", name:"Trading & Market Intelligence", status:"active" },
      { id:"business-intelligence", name:"Business Intelligence & Opportunity Research", status:"planned" },
      { id:"product-technology", name:"Product & Technology", status:"planned" },
      { id:"sales-growth", name:"Sales & Growth", status:"planned" },
      { id:"finance-operations", name:"Finance & Operations", status:"planned" },
      { id:"research", name:"Research & Discovery", status:"planned" }
    ],
    agents: [
      { id:"chief-of-staff", name:"Chief of Staff", role:"Chief of Staff", department:"headquarters", mission:"Coordinate internal work and report to the founder.", status:"active", autonomy:"bounded", createdAt:now() },
      { id:"atlas", name:"Atlas", role:"Trading Coordinator", department:"trading", mission:"Coordinate market-analysis findings.", status:"planned", autonomy:"bounded", createdAt:now() },
      { id:"hawk", name:"Hawk", role:"Liquidity Analyst", department:"trading", mission:"Analyse liquidity sweeps from supplied market data.", status:"planned", autonomy:"bounded", createdAt:now() },
      { id:"orion", name:"Orion", role:"Market Structure Analyst", department:"trading", mission:"Analyse BOS, CHoCH and structure from supplied market data.", status:"planned", autonomy:"bounded", createdAt:now() },
      { id:"vault", name:"Vault", role:"Institutional Zones Analyst", department:"trading", mission:"Analyse FVGs, order blocks and imbalances.", status:"planned", autonomy:"bounded", createdAt:now() },
      { id:"sniper", name:"Sniper", role:"Entry Analyst", department:"trading", mission:"Evaluate entry confirmations; never place orders.", status:"planned", autonomy:"bounded", createdAt:now() },
      { id:"guardian", name:"Guardian", role:"Risk Officer", department:"trading", mission:"Challenge risk, data quality and signal validity.", status:"planned", autonomy:"bounded", createdAt:now() }
    ],
    tasks: [], projects: [], opportunities: [], audit: []
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(seed);
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== VERSION) return clone(seed);
      return parsed;
    } catch (_) { return clone(seed); }
  }
  let state = load();
  const listeners = new Set();

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn("CompanyOS: local persistence unavailable", e); }
  }
  function emit(type, payload) {
    const event = { type, at: now(), payload: clone(payload || {}) };
    state.audit.unshift(event);
    state.audit = state.audit.slice(0, 500);
    persist();
    listeners.forEach(fn => { try { fn(clone(event), api.snapshot()); } catch (e) { console.error(e); } });
    window.dispatchEvent(new CustomEvent("companyos:" + type, { detail: clone(event) }));
    return event;
  }
  function requireText(value, field) {
    if (typeof value !== "string" || !value.trim()) throw new Error(`${field} is required`);
    return value.trim();
  }
  function snapshot() { return clone(state); }

  function createAgent(input) {
    const name = requireText(input.name, "Agent name");
    const mission = requireText(input.mission, "Agent mission");
    const role = requireText(input.role || "Specialist Agent", "Agent role");
    const department = requireText(input.department || "research", "Department");
    const agent = {
      id: id("agent"), name, role, department, mission,
      status: "active", autonomy: "bounded", createdAt: now(),
      createdBy: "chief-of-staff", permissions: ["internal-research", "internal-tasks"]
    };
    state.agents.push(agent);
    emit("agent.created", { agent, reason: input.reason || "Capability gap identified" });
    return clone(agent);
  }

  function setAgentStatus(agentId, status) {
    const allowed = ["active", "paused", "retired", "planned"];
    if (!allowed.includes(status)) throw new Error("Invalid agent status");
    const agent = state.agents.find(a => a.id === agentId);
    if (!agent) throw new Error("Agent not found");
    agent.status = status;
    agent.updatedAt = now();
    emit("agent.status_changed", { agentId, status });
    return clone(agent);
  }

  function createTask(input) {
    const title = requireText(input.title, "Task title");
    const task = {
      id: id("task"), title, description: input.description || "",
      department: input.department || "headquarters",
      assigneeIds: Array.isArray(input.assigneeIds) ? input.assigneeIds : [],
      status: "queued", priority: input.priority || "normal",
      createdAt: now(), createdBy: input.createdBy || "chief-of-staff"
    };
    task.assigneeIds.forEach(aid => {
      if (!state.agents.some(a => a.id === aid && a.status === "active")) throw new Error(`Active agent not found: ${aid}`);
    });
    state.tasks.unshift(task);
    emit("task.created", { task });
    return clone(task);
  }

  function updateTask(taskId, status, result) {
    const allowed = ["queued", "in_progress", "blocked", "completed", "cancelled"];
    if (!allowed.includes(status)) throw new Error("Invalid task status");
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) throw new Error("Task not found");
    task.status = status;
    task.updatedAt = now();
    if (result !== undefined) task.result = String(result);
    emit("task.updated", { task });
    return clone(task);
  }

  function startInternalProject(input) {
    const title = requireText(input.title, "Project title");
    const problem = requireText(input.problem, "Problem statement");
    const project = {
      id: id("project"), title, problem,
      hypothesis: input.hypothesis || "",
      department: input.department || "research",
      status: "active", autonomy: "internal-only",
      ownerAgentId: input.ownerAgentId || "chief-of-staff",
      team: Array.isArray(input.team) ? input.team : [],
      resourceLimit: input.resourceLimit || "No paid services, external commitments or spending.",
      milestones: Array.isArray(input.milestones) ? input.milestones : [],
      createdAt: now(), approvalRequiredForExpansion: true
    };
    project.team.forEach(aid => {
      if (!state.agents.some(a => a.id === aid && a.status === "active")) throw new Error(`Active agent not found: ${aid}`);
    });
    state.projects.unshift(project);
    emit("project.started", { project, notice: "Internal project started within bounded autonomy." });
    return clone(project);
  }

  function recordOpportunity(input) {
    const title = requireText(input.title, "Opportunity title");
    const description = requireText(input.description, "Opportunity description");
    const item = {
      id: id("opportunity"), title, description,
      evidence: Array.isArray(input.evidence) ? input.evidence : [],
      assumptions: Array.isArray(input.assumptions) ? input.assumptions : [],
      unknowns: Array.isArray(input.unknowns) ? input.unknowns : [],
      impact: input.impact || "unassessed",
      feasibility: input.feasibility || "unassessed",
      commercialPotential: input.commercialPotential || "unassessed",
      status: "discovered", createdAt: now()
    };
    state.opportunities.unshift(item);
    emit("opportunity.recorded", { opportunity: item });
    return clone(item);
  }

  function approveExternalAction(action, details) {
    const permitted = ["spend", "subscription", "external_contact", "human_hire", "publish", "contract", "incorporate", "fund_transfer", "sensitive_account", "trade_execution"];
    if (!permitted.includes(action)) throw new Error("Unknown approval category");
    const request = { id:id("approval"), action, details:String(details || ""), status:"awaiting_founder", createdAt:now() };
    emit("approval.requested", { request });
    return request;
  }

  function subscribe(fn) {
    if (typeof fn !== "function") throw new Error("Listener must be a function");
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  const api = {
    version: VERSION,
    snapshot,
    subscribe,
    createAgent,
    setAgentStatus,
    createTask,
    updateTask,
    startInternalProject,
    recordOpportunity,
    requestApproval: approveExternalAction,
    resetLocalPrototype() {
      state = clone(seed);
      emit("prototype.reset", { note:"Local prototype data reset." });
    }
  };
  window.CompanyOS = api;
  window.dispatchEvent(new CustomEvent("companyos:ready", { detail: { version: VERSION } }));
})();

