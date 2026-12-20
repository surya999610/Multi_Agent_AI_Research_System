(() => {
  "use strict";

  // Same origin when the page is served by server.py.
  // If you open index.html from another host, set this to e.g. "http://127.0.0.1:8000".
  const API_BASE = "";

  const STAGES = [
    { id: "search", name: "Search agent", hint: "Finds recent, reliable sources" },
    { id: "read",   name: "Reader agent", hint: "Scrapes the most relevant page" },
    { id: "write",  name: "Writer",       hint: "Drafts the report" },
    { id: "review", name: "Critic",       hint: "Reviews the draft" },
  ];

  const SUGGESTIONS = [
    "Solid-state batteries",
    "How UPI changed payments in India",
    "Large language models in healthcare",
  ];

  const TAB_LABELS = { report: "Report", feedback: "Critic feedback", notes: "Research notes" };

  // ---------- Markdown (small, safe renderer) ----------
  // <markdown>
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Expects text that is already escaped with esc().
  function inline(s) {
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]*[^\s<).,;:!?])/g,
      '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    return s;
  }

  function mdToHtml(src) {
    const lines = String(src).replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let i = 0;

    const blank = (l) => /^\s*$/.test(l);
    const isFence = (l) => /^\s*```/.test(l);
    const isHeading = (l) => /^#{1,6}\s+\S/.test(l);
    const isHr = (l) => /^\s*([-*_])(\s*\1){2,}\s*$/.test(l);
    const isQuote = (l) => /^\s*>/.test(l);
    const isUl = (l) => /^\s*[-*+]\s+\S/.test(l);
    const isOl = (l) => /^\s*\d+[.)]\s+\S/.test(l);
    const isTableStart = (a, b) =>
      a !== undefined && b !== undefined && a.includes("|") &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(b);
    const startsBlock = (l, next) =>
      isFence(l) || isHeading(l) || isHr(l) || isQuote(l) || isUl(l) || isOl(l) || isTableStart(l, next);
    const tableRow = (l) =>
      l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

    while (i < lines.length) {
      const line = lines[i];

      if (blank(line)) { i++; continue; }

      if (isFence(line)) {
        i++;
        const buf = [];
        while (i < lines.length && !isFence(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
        continue;
      }

      if (isHeading(line)) {
        const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
        const level = Math.min(m[1].length + 1, 6); // page already has an h1
        out.push(`<h${level}>${inline(esc(m[2]))}</h${level}>`);
        i++;
        continue;
      }

      if (isHr(line)) { out.push("<hr>"); i++; continue; }

      if (isQuote(line)) {
        const buf = [];
        while (i < lines.length && isQuote(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
        out.push(`<blockquote>${mdToHtml(buf.join("\n"))}</blockquote>`);
        continue;
      }

      if (isUl(line) || isOl(line)) {
        const ordered = isOl(line);
        const test = ordered ? isOl : isUl;
        const marker = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
        const items = [];
        while (i < lines.length && test(lines[i])) { items.push(lines[i].replace(marker, "")); i++; }
        const tag = ordered ? "ol" : "ul";
        out.push(`<${tag}>${items.map((t) => `<li>${inline(esc(t))}</li>`).join("")}</${tag}>`);
        continue;
      }

      if (isTableStart(line, lines[i + 1])) {
        const head = tableRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && !blank(lines[i]) && lines[i].includes("|")) { rows.push(tableRow(lines[i])); i++; }
        const th = head.map((c) => `<th>${inline(esc(c))}</th>`).join("");
        const tb = rows.map((r) => `<tr>${r.map((c) => `<td>${inline(esc(c))}</td>`).join("")}</tr>`).join("");
        out.push(`<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`);
        continue;
      }

      const buf = [line];
      i++;
      while (i < lines.length && !blank(lines[i]) && !startsBlock(lines[i], lines[i + 1])) { buf.push(lines[i]); i++; }
      out.push(`<p>${inline(esc(buf.join(" ")))}</p>`);
    }
    return out.join("\n");
  }
  // </markdown>

  // ---------- Elements ----------
  const $ = (sel) => document.querySelector(sel);
  const form = $("#research-form");
  const topicInput = $("#topic");
  const runBtn = $("#run-btn");
  const formError = $("#form-error");
  const statusEl = $("#status");
  const rail = $("#rail");
  const tabEls = Array.from(document.querySelectorAll(".tab"));
  const copyBtn = $("#copy-btn");
  const downloadBtn = $("#download-btn");
  const alertSlot = $("#alert-slot");
  const emptyPanel = $("#panel-empty");
  const emptyTitle = $("#empty-title");
  const emptyText = $("#empty-text");
  const chipsEl = $("#chips");
  const panels = {
    report: $("#panel-report"),
    feedback: $("#panel-feedback"),
    notes: $("#panel-notes"),
  };

  const EMPTY_DEFAULT = {
    title: "Start with a topic",
    text: "Progress appears on the left as each agent works. The finished report, the critic's review and the raw research notes appear here.",
  };

  // ---------- State ----------
  const state = {
    running: false,
    failed: false,
    controller: null,
    topic: "",
    runStartedAt: 0,
    stageStartedAt: {},
    runningStage: null,
    timer: null,
    activeTab: null,
    data: { search: "", scraped: "", report: "", feedback: "" },
  };

  const seconds = (ms) => Math.max(0, Math.round(ms / 1000));
  const stageById = (id) => STAGES.find((s) => s.id === id);

  // ---------- Status and rail ----------
  function setStatus(text, mode) {
    statusEl.textContent = text;
    statusEl.dataset.state = mode;
  }

  function buildRail() {
    rail.textContent = "";
    STAGES.forEach((s, i) => {
      const li = document.createElement("li");
      li.className = "stage";
      li.dataset.stage = s.id;
      li.dataset.state = "waiting";

      const node = document.createElement("span");
      node.className = "node";
      node.setAttribute("aria-hidden", "true");
      node.textContent = String(i + 1);

      const body = document.createElement("div");
      body.className = "stage-body";
      const name = document.createElement("span");
      name.className = "stage-name";
      name.textContent = s.name;
      const note = document.createElement("span");
      note.className = "stage-note";
      note.textContent = s.hint;
      body.append(name, note);

      li.append(node, body);
      rail.appendChild(li);
    });
  }

  function setStage(id, stageState) {
    const li = rail.querySelector(`[data-stage="${id}"]`);
    if (!li) return;
    const idx = STAGES.findIndex((s) => s.id === id);
    const node = li.querySelector(".node");
    const note = li.querySelector(".stage-note");
    li.dataset.state = stageState;

    if (stageState === "running") {
      state.stageStartedAt[id] = performance.now();
      state.runningStage = id;
      node.textContent = String(idx + 1);
      note.textContent = "Working · 0s";
      setStatus(`Working: ${stageById(id).name}`, "running");
    } else if (stageState === "done") {
      node.textContent = "\u2713";
      note.textContent = `Done in ${seconds(performance.now() - state.stageStartedAt[id])}s`;
      if (state.runningStage === id) state.runningStage = null;
    } else if (stageState === "error") {
      node.textContent = "!";
      note.textContent = "Failed";
      if (state.runningStage === id) state.runningStage = null;
    } else {
      node.textContent = String(idx + 1);
      note.textContent = stageById(id).hint;
      if (state.runningStage === id) state.runningStage = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.timer = setInterval(() => {
      const id = state.runningStage;
      if (!id) return;
      const note = rail.querySelector(`[data-stage="${id}"] .stage-note`);
      if (note) note.textContent = `Working \u00b7 ${seconds(performance.now() - state.stageStartedAt[id])}s`;
    }, 500);
  }

  function stopTimer() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
  }

  // ---------- Tabs and panels ----------
  function rawFor(tab) {
    if (tab === "report") return state.data.report;
    if (tab === "feedback") return state.data.feedback;
    if (tab === "notes") {
      const parts = [];
      if (state.data.search) parts.push(`## Search results\n\n${state.data.search}`);
      if (state.data.scraped) parts.push(`## Scraped page\n\n${state.data.scraped}`);
      return parts.join("\n\n");
    }
    return "";
  }

  function showTab(name) {
    state.activeTab = name;
    emptyPanel.hidden = name !== null;
    Object.entries(panels).forEach(([key, el]) => { el.hidden = key !== name; });
    tabEls.forEach((t) => {
      const selected = t.dataset.tab === name;
      t.setAttribute("aria-selected", selected ? "true" : "false");
      t.tabIndex = selected ? 0 : -1;
      if (selected) delete t.dataset.new;
    });
    const hasContent = name !== null && rawFor(name).length > 0;
    copyBtn.disabled = !hasContent;
    downloadBtn.disabled = !hasContent;
  }

  function enableTab(name, markNew) {
    const tab = tabEls.find((t) => t.dataset.tab === name);
    if (!tab) return;
    tab.disabled = false;
    if (markNew && state.activeTab !== name) tab.dataset.new = "true";
  }

  function renderNotes() {
    const wrap = panels.notes;
    wrap.textContent = "";
    [["Search results", state.data.search], ["Scraped page", state.data.scraped]].forEach(([title, text]) => {
      if (!text) return;
      const h = document.createElement("h3");
      h.textContent = title;
      const pre = document.createElement("pre");
      pre.className = "raw";
      pre.textContent = text;
      wrap.append(h, pre);
    });
  }

  function setEmpty(title, text, showChips) {
    emptyTitle.textContent = title;
    emptyText.textContent = text;
    chipsEl.hidden = !showChips;
  }

  // ---------- Errors ----------
  function clearAlert() { alertSlot.textContent = ""; }

  function showAlert(message) {
    clearAlert();
    const box = document.createElement("div");
    box.className = "alert";
    box.setAttribute("role", "alert");

    const text = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = "The research stopped before it finished";
    const p = document.createElement("p");
    p.textContent = message;
    text.append(strong, p);

    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => { if (!state.running) runResearch(state.topic); });

    box.append(text, retry);
    alertSlot.appendChild(box);
  }

  function handleFailure(message) {
    state.failed = true;
    if (state.runningStage) setStage(state.runningStage, "error");
    setStatus("Failed", "error");
    showAlert(message);
    if (state.activeTab === null) {
      setEmpty("No report yet", "Fix the problem above, then run the research again.", true);
    }
  }

  async function errorFromResponse(res) {
    if (res.status === 422) return "Enter a topic between 3 and 200 characters.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") return body.detail;
    } catch (_) { /* fall through */ }
    return `The server returned an error (${res.status}).`;
  }

  // ---------- Stream handling ----------
  async function readStream(res, onEvent) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) onEvent(JSON.parse(line));
      }
    }
    const rest = buf.trim();
    if (rest) onEvent(JSON.parse(rest));
  }

  function handleEvent(ev) {
    if (ev.type === "stage") {
      if (ev.status === "running") { setStage(ev.stage, "running"); return; }
      if (ev.status === "done") {
        setStage(ev.stage, "done");
        applyOutput(ev.stage, ev.output || "");
      }
      return;
    }
    if (ev.type === "error") {
      handleFailure(ev.message || "Something went wrong while running the agents.");
      return;
    }
    if (ev.type === "done") {
      setStatus(`Complete \u00b7 ${seconds(performance.now() - state.runStartedAt)}s`, "done");
    }
  }

  function applyOutput(stage, output) {
    if (stage === "search") {
      state.data.search = output;
      renderNotes(); enableTab("notes", false); showTab("notes");
    } else if (stage === "read") {
      state.data.scraped = output;
      renderNotes(); enableTab("notes", false);
      if (state.activeTab === "notes") showTab("notes");
    } else if (stage === "write") {
      state.data.report = output;
      panels.report.innerHTML = mdToHtml(output);
      enableTab("report", false); showTab("report");
    } else if (stage === "review") {
      state.data.feedback = output;
      panels.feedback.innerHTML = mdToHtml(output);
      enableTab("feedback", true);
    }
  }

  // ---------- Run lifecycle ----------
  function resetRun(topic) {
    state.topic = topic;
    state.failed = false;
    state.runningStage = null;
    state.stageStartedAt = {};
    state.runStartedAt = performance.now();
    state.data = { search: "", scraped: "", report: "", feedback: "" };
    clearAlert();
    buildRail();
    Object.values(panels).forEach((p) => { p.textContent = ""; });
    tabEls.forEach((t) => { t.disabled = true; delete t.dataset.new; });
    showTab(null);
    setEmpty(`Researching \u201c${topic}\u201d`, "Results appear here as each agent finishes. This usually takes a minute or two.", false);
    setStatus("Starting\u2026", "running");
  }

  function setRunButton(running) {
    runBtn.textContent = running ? "Stop" : "Start research";
    runBtn.dataset.mode = running ? "stop" : "start";
  }

  async function runResearch(topic) {
    resetRun(topic);
    state.running = true;
    setRunButton(true);
    state.controller = new AbortController();
    startTimer();
    let finished = false;

    try {
      const res = await fetch(`${API_BASE}/api/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
        signal: state.controller.signal,
      });
      if (!res.ok) throw new Error(await errorFromResponse(res));

      await readStream(res, (ev) => {
        if (ev.type === "done") finished = true;
        handleEvent(ev);
      });

      if (!finished && !state.failed) {
        throw new Error("The connection closed before the pipeline finished.");
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        if (state.runningStage) setStage(state.runningStage, "waiting");
        setStatus("Stopped", "idle");
        if (state.activeTab === null) {
          setEmpty("Research stopped", "Run it again whenever you are ready.", true);
        }
      } else if (!state.failed) {
        const offline = err instanceof TypeError;
        handleFailure(offline
          ? "Can't reach the server. Start it with: uvicorn server:app --reload"
          : err.message);
      }
    } finally {
      state.running = false;
      state.controller = null;
      setRunButton(false);
      stopTimer();
    }
  }

  // ---------- Events ----------
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.running) {
      if (state.controller) state.controller.abort();
      return;
    }
    const topic = topicInput.value.trim();
    if (topic.length < 3) {
      formError.textContent = "Enter a topic of at least 3 characters.";
      formError.hidden = false;
      topicInput.focus();
      return;
    }
    formError.hidden = true;
    runResearch(topic);
  });

  tabEls.forEach((tab) => {
    tab.addEventListener("click", () => { if (!tab.disabled) showTab(tab.dataset.tab); });
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const enabled = tabEls.filter((t) => !t.disabled);
      const at = enabled.indexOf(tab);
      if (at < 0) return;
      const next = enabled[(at + (e.key === "ArrowRight" ? 1 : enabled.length - 1)) % enabled.length];
      next.focus();
      showTab(next.dataset.tab);
      e.preventDefault();
    });
  });

  copyBtn.addEventListener("click", async () => {
    const raw = rawFor(state.activeTab);
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
      copyBtn.textContent = "Copied";
    } catch (_) {
      copyBtn.textContent = "Copy failed";
    }
    setTimeout(() => { copyBtn.textContent = "Copy"; }, 1500);
  });

  downloadBtn.addEventListener("click", () => {
    const raw = rawFor(state.activeTab);
    if (!raw) return;
    const slug = state.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "research";
    const blob = new Blob([raw], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-${state.activeTab}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  SUGGESTIONS.forEach((text) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = text;
    chip.addEventListener("click", () => { topicInput.value = text; topicInput.focus(); });
    chipsEl.appendChild(chip);
  });

  // ---------- Init ----------
  buildRail();
  showTab(null);
  setEmpty(EMPTY_DEFAULT.title, EMPTY_DEFAULT.text, true);
  setStatus("Ready", "idle");
})();