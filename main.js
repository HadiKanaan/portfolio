/* =================================================================
   main.js — content injection, scroll reveals, nav, game launch
   ================================================================= */

/* ----- Data ---------------------------------------------------- */
const PROJECTS = [
  {
    icon: "🤖",
    name: "Maintainer's Copilot",
    role: "RAG chatbot · 2-day sprint",
    desc: "Authenticated assistant for open-source maintainers: classifies GitHub issues, runs RAG over docs and resolved issues, and keeps conversation memory.",
    stack: ["Azure OpenAI", "PostgreSQL + pgvector", "Redis (Memurai)", "Streamlit"],
  },
  {
    icon: "🛰️",
    name: "Drift Triage Co-Pilot",
    role: "MLOps · 2-person team",
    desc: "Model-drift triage system built around a LangGraph agent (4 nodes), Redis background workers, and a human-in-the-loop review dashboard.",
    stack: ["LangGraph", "Redis workers", "Streamlit", "HITL"],
  },
  {
    icon: "🏠",
    name: "Real Estate Agent",
    role: "Two-stage ML + LLM",
    desc: "A Gemini + RandomForest pipeline that reasons about listings then predicts price on the Ames Housing dataset.",
    metric: "R² = 0.90 · Ames Housing",
    stack: ["Gemini", "RandomForest", "scikit-learn"],
  },
  {
    icon: "💸",
    name: "Salary Predictor",
    role: "ML service",
    desc: "End-to-end salary estimator: trained RandomForest served via FastAPI, a Streamlit UI, Supabase storage, and a local Ollama model.",
    metric: "R² = 0.56",
    stack: ["RandomForest", "FastAPI", "Streamlit", "Supabase", "Ollama"],
  },
  {
    icon: "🧭",
    name: "Decision Intelligence Assistant",
    role: "RAG + fast ML classifier",
    desc: "RAG plus an ML classifier over 20k rows sampled from a 2.8M-conversation dataset — a fast path that beats AI-only latency by orders of magnitude.",
    metric: "83% accuracy · 2 ms vs 850 ms (AI-only)",
    stack: ["RAG", "scikit-learn", "Latency-tiered"],
  },
  {
    icon: "✈️",
    name: "Smart Travel Planner",
    role: "Full-stack AI app",
    desc: "Itinerary planner combining vector search, agentic orchestration, and ML over a modern React front end.",
    stack: ["FastAPI", "React/Vite/Tailwind", "pgvector", "LangChain/LangGraph", "scikit-learn"],
  },
  {
    icon: "📄",
    name: "Document Classifier (Infra-owned)",
    role: "Week-6 group project · DevOps/Infra",
    desc: "Owned the infrastructure for a ConvNeXt document classifier, deployed as a full self-hosted stack with secrets, object storage, and queues.",
    stack: ["ConvNeXt", "Docker Compose", "Vault", "MinIO", "Redis", "SFTP"],
  },
];

const SKILLS = [
  { icon: "💻", title: "Languages & Frameworks", chips: ["Python", "FastAPI", "Streamlit", "React / Vite / Tailwind", "Node.js"] },
  { icon: "🧠", title: "ML / AI", chips: ["scikit-learn", "PyTorch", "CNNs", "ResNet", "ConvNeXt", "RAG pipelines", "LangChain / LangGraph"] },
  { icon: "🔮", title: "LLM Tooling", chips: ["Ollama", "Gemma 3", "qwen2.5-coder:7b", "qwen3:8b", "Azure OpenAI", "Gemini"] },
  { icon: "🗄️", title: "Infra & Data", chips: ["Docker", "PostgreSQL + pgvector", "Redis", "Vault", "MinIO", "Supabase"] },
  { icon: "🛠️", title: "Dev Environment", chips: ["Windows 11 + WSL2 (Ubuntu)", "VS Code", "Git Bash", "uv"] },
];

const TIMELINE = [
  { when: "2026", what: "AI Engineering Trainee", where: "SE Factory, Beirut — completed the AI Engineering Bootcamp (ML/DL with JP; backend & LLM integration with Hasan). Capstone: Chronicle of the Eternal Conflict." },
  { when: "2026", what: "B.Sc. Computer Science (third year)", where: "Lebanese University — Faculty of Sciences, Fanar." },
  { when: "Fall 2025", what: "42 Beirut Piscine", where: "Intensive peer-to-peer coding selection program." },
  { when: "2023", what: "TECHlarious Fullstack Bootcamp", where: "Foundations in full-stack web development." },
  { when: "Age 12", what: "First game shipped", where: "Where the builder streak started — still going, now toward all kinds of technologies." },
];

/* ----- Render -------------------------------------------------- */
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

function renderProjects() {
  const grid = document.getElementById("project-grid");
  PROJECTS.forEach((p, i) => {
    const card = el("article", "project-card reveal");
    card.style.transitionDelay = (i % 3) * 60 + "ms";
    const metric = p.metric ? `<p class="project-metric">📊 ${p.metric}</p>` : "";
    card.innerHTML = `
      <div class="project-head">
        <span class="project-icon" aria-hidden="true">${p.icon}</span>
        <h3 class="project-name">${p.name}</h3>
      </div>
      <p class="project-role">${p.role}</p>
      <p class="project-desc">${p.desc}</p>
      ${metric}
      <ul class="project-stack">${p.stack.map((s) => `<li>${s}</li>`).join("")}</ul>`;
    grid.appendChild(card);
  });
}

function renderSkills() {
  const grid = document.getElementById("skills-grid");
  SKILLS.forEach((g, i) => {
    const card = el("div", "skill-group reveal");
    card.style.transitionDelay = (i % 3) * 60 + "ms";
    card.innerHTML = `
      <h3><span aria-hidden="true">${g.icon}</span> ${g.title}</h3>
      <div class="skill-chips">${g.chips.map((c) => `<span>${c}</span>`).join("")}</div>`;
    grid.appendChild(card);
  });
}

function renderTimeline() {
  const ol = document.getElementById("timeline");
  TIMELINE.forEach((t) => {
    const li = el("li", "reveal");
    li.innerHTML = `
      <div class="tl-when">${t.when}</div>
      <div class="tl-what">${t.what}</div>
      <div class="tl-where">${t.where}</div>`;
    ol.appendChild(li);
  });
}

/* ----- Scroll reveal ------------------------------------------- */
function setupReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((e) => e.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  els.forEach((e) => io.observe(e));
}

/* ----- Boot ---------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  renderProjects();
  renderSkills();
  renderTimeline();
  setupReveal();
  document.getElementById("year").textContent = "2026";

  // Wire up every "launch game" affordance (nav, hero hint, footer)
  ["launch-game", "hero-launch-game", "footer-launch-game"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", () => window.AdventureGame?.open());
  });
});
