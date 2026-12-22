/* Interactive CV/Portfolio — loads YAML configs and renders all sections. */

const ICONS = {
  "menu": "M4 7h16M4 12h16M4 17h16",
  "close": "M6 6l12 12M18 6L6 18",
  "chevron-down": "M6 9l6 6 6-6",
  "search": "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  "external": "M14 4h6v6M20 4l-9 9M19 14v6H4V5h6",
  "plus": "M12 5v14M5 12h14",
  "minus": "M5 12h14",
  "mail": "M3 6h18v12H3zM3 7l9 6 9-6",
  "users": "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 4.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-5-6.7",
  "code": "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  "cpu": "M6 6h12v12H6zM9 9h6v6H9zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4",
  "layers": "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
  "chart": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "filter": "M3 5h18l-7 8v6l-4 2v-8L3 5z",
};

const phone = matchMedia("(max-width: 45rem)").matches;
const state = { theme: localStorage.getItem("al-theme") || "light", skills: new Set(), domain: null, open: new Set() };
let projects, skillById, domainById;

/* ── Utilities ───────────────────────────────────────────────── */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function esc(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}

async function loadYaml(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return jsyaml.load(await res.text());
}

const toggle = (set, item) => set.delete(item) || set.add(item);

/* First and last year of a list of projects; "present" runs to the latest year in the data. */
function span(list) {
  const years = list.flatMap((p) => p.years);
  const live = list.some((p) => p.live);
  const from = Math.min(...years);
  const to = live ? projects.lastYear : Math.max(...years);
  return { from, to, label: live ? `${from} — present` : from === to ? from : `${from} — ${to}` };
}

const column = ({ from, to }) => `grid-column: ${from - projects.firstYear + 1} / ${to - projects.firstYear + 2}`;

/* ── AirLab markup ───────────────────────────────────────────── */

const icon = (name, cls = "", size = "1em") =>
  `<svg class="al-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

const buttonIcon = (html, side = "start") => `<span class="al-button__icon al-button__icon--${side}">${html}</span>`;
const buttonLabel = (label) => `<span class="al-button__label">${esc(label)}</span>`;

const button = (style, attrs, content) =>
  `<button type="button" class="al-button ${style.replace(/\S+/g, "al-button--$&")}" ${attrs}>${content}</button>`;

const heading = (level, size, label) =>
  `<h${level} class="al-heading al-heading--${size} al-heading--semibold">${esc(label)}</h${level}>`;

const text = (tag, variant, content, cls = "") =>
  `<${tag} class="al-text al-text--${variant} ${cls}">${esc(content)}</${tag}>`;

const image = (src) => `<img src="${esc(src)}" alt="">`;

const contactLinks = (contact, size) =>
  contact
    .map((c) => {
      const mail = c.href.startsWith("mailto:");
      return `<a class="al-button al-button--${size} ${mail ? "al-button--solid al-button--accent" : "al-button--outline al-button--brand"}"
        href="${esc(c.href)}" ${mail ? "" : 'target="_blank" rel="noopener"'}>${mail ? buttonIcon(icon("mail")) : ""}${buttonLabel(c.label)}</a>`;
    })
    .join("");

/* ── Rendering (once, from the YAML data) ────────────────────── */

function renderProfile(p) {
  const footer = `${p.name} — ${p.role}`;
  const initials = p.name.split(" ").map((word) => word[0]).join("");
  document.title = footer;
  $("#footer-text").textContent = footer;
  $("#source").href = p.source;
  $("#brand").innerHTML = `<span class="pf-brand">
    <span class="al-avatar al-avatar--sm al-avatar--square al-avatar--brand" aria-hidden="true"><span class="al-avatar__initials">${esc(initials)}</span></span>
    <span class="al-heading al-heading--h5 al-heading--semibold">${esc(p.name)}</span></span>`;
  $("#hero").innerHTML = `
    <div class="pf-stack">
      ${text("p", "overline", p.location)}
      <h1 class="al-heading al-heading--display al-heading--regular">${esc(p.name)}</h1>
      ${text("p", "lead", p.role)}
    </div>
    <div class="pf-stack">
      ${text("p", "body", p.tagline)}
      <div class="pf-actions">${contactLinks(p.contact, "md")}</div>
    </div>`;
  $("#contact-email").textContent = p.contact.find((c) => c.href.startsWith("mailto:")).value;
  $("#contact-actions").innerHTML = contactLinks(p.contact, phone ? "md" : "lg");
}

function renderTimeline() {
  const years = Array.from({ length: projects.lastYear - projects.firstYear + 1 }, (_, i) => projects.firstYear + i);
  $("#root").style.setProperty("--years", years.length);
  $("#timeline").innerHTML = `
    <div class="pf-lines" aria-hidden="true">${"<span></span>".repeat(years.length)}</div>
    <div class="pf-row pf-years">${years.map((y) => `<span>${y}</span>`).join("")}</div>
    ${projects
      .map((p, i) => {
        const range = span([p]);
        const left = range.from - projects.firstYear >= projects.lastYear - range.to;
        const name = left
          ? { from: projects.firstYear, to: range.from - 1 }
          : { from: range.to + 1, to: projects.lastYear };
        return `<a class="pf-row" href="#project-${i}" data-jump="${i}" title="${esc(p.period)}">
          <span class="pf-name ${left ? "pf-name--left" : ""}" style="${column(name)}">${esc(p.title)}</span>
          <span class="pf-track" style="--s: ${range.from - projects.firstYear}; --n: ${range.to - range.from + 1}">
            <span class="pf-bar ${p.live ? "pf-bar--live" : ""}" style="${column(range)}; animation-delay: ${(projects.length - 1 - i) * 0.06}s"></span></span></a>`;
      })
      .join("")}`;
}

function renderTech(categories) {
  $("#category").innerHTML += categories.map((c) => `<option>${esc(c.name)}</option>`).join("");
  if (phone) $("#category").selectedIndex = 2;
  $("#tech-list").innerHTML = categories
    .map(
      (c) => `<div class="pf-cat" data-category="${esc(c.name)}">
        ${heading(3, "h6", c.name)}
        <div class="pf-skills">${c.skills
          .map((s) =>
            button("solid neutral sm", `data-skill="${esc(s.id)}"`,
              buttonIcon(`<span class="pf-mark">${s.icon ? image(s.icon) : icon(s.glyph, "", 14)}</span>`) + buttonLabel(s.name))
          )
          .join("")}</div>
      </div>`
    )
    .join("");
}

function renderDomains(domains) {
  const all = { id: "", name: "All domains", blurb: "Show every engagement, newest first." };
  $("#domain-list").innerHTML = [...domains, all]
    .map((d) => {
      const list = projects.filter((p) => !d.id || p.domain.includes(d.id));
      if (!list.length) return "";
      const range = span(list);
      return `<button type="button" class="al-card al-card--pad-md al-card--interactive" data-domain="${esc(d.id)}">
        <div class="al-card__content"><div class="al-card__body"><div class="pf-stack">
          <div class="pf-span" aria-hidden="true"><span style="${column(range)}"></span></div>
          ${heading(3, "h5", d.name)}
          ${text("p", "body-sm", d.blurb, "al-text--muted")}
          <div class="pf-meta">
            ${text("span", "caption", range.label)}
            ${text("span", "caption", `${list.length} project${list.length > 1 ? "s" : ""}`)}
          </div>
        </div></div></div>
      </button>`;
    })
    .join("");
}

function renderProjects() {
  const list = (title, items) => `<div class="pf-stack">${text("h5", "label", title)}
    <ul class="al-list al-list--bullet al-list--sea al-list--sm al-list--gap-sm" role="list">${items
      .map((item) => `<li class="al-list__item"><span class="al-list__marker" aria-hidden="true"></span><span class="al-list__content">${esc(item)}</span></li>`)
      .join("")}</ul></div>`;

  const article = (p) => {
    const i = projects.indexOf(p);
    const facts = { Domain: p.domain.map((id) => domainById.get(id).name).join(", "), Client: p.client, Location: p.location, Team: p.team_size };
    return `<article id="project-${i}" class="pf-job">
      ${text("p", "label", p.period, "pf-when")}
      <div class="pf-title">
        ${heading(4, p.live ? "h3" : "h4", p.title)}
        <button type="button" class="al-button al-button--ghost al-button--brand al-button--md al-icon-button" data-project="${i}"></button>
        <dl class="al-dlist al-dlist--inline al-dlist--sm">${Object.entries(facts)
          .map(([term, value]) => `<div class="al-dlist__item"><dt class="al-dlist__term">${term}</dt><dd class="al-dlist__desc">${esc(value)}</dd></div>`)
          .join("")}</dl>
      </div>
      <div class="pf-tech pf-stack">${text("h5", "label", "Stack")}
        <div>${p.tech.map((id, n) => `<span data-tech="${esc(id)}">${esc(skillById.get(id).name)}${n < p.tech.length - 1 ? "," : ""}</span>`).join("")}</div>
      </div>
      <div class="pf-body">${list("Deliverables", p.deliverables)}${list("Responsibilities", p.responsibilities)}</div>
    </article>`;
  };

  $("#project-list").innerHTML = [["Ongoing", true], ["Completed", false]]
    .map(([title, live]) => text("h3", "overline", title, "pf-group") + projects.filter((p) => p.live === live).map(article).join(""))
    .join("");
}

function renderEducation({ education, certificates }) {
  $("#education-list").innerHTML = education
    .map(
      (e) => `<div class="pf-stack">
        ${text("span", "label", e.period, "al-text--sea")}
        ${heading(3, "h5", e.degree)}
        ${text("p", "body-sm", e.school)}
        ${text("p", "body-sm", e.details, "al-text--muted")}
      </div>`
    )
    .join("");
  $("#certificates-list").innerHTML = certificates
    .map((c) => {
      const tag = c.url ? "a" : "div";
      return `<${tag} class="al-card al-card--default al-card--pad-md ${c.url ? "al-card--interactive" : ""}"
        ${c.url ? `href="${esc(c.url)}" target="_blank" rel="noopener"` : ""}>
        <div class="al-card__content"><div class="al-card__body"><div class="pf-cert">
          <span class="pf-mark">${image(c.logo)}</span>
          <div class="pf-stack">${heading(3, "h6", c.name)}${text("span", "caption", `${c.issuer} · ${c.year}`)}</div>
          ${c.url ? icon("external", "", 16) : ""}
        </div></div></div>
      </${tag}>`;
    })
    .join("");
}

/* ── State → page ────────────────────────────────────────────── */

const matches = (p) => (!state.domain || p.domain.includes(state.domain)) && [...state.skills].every((id) => p.tech.includes(id));

function setTheme(el, theme) {
  theme ? (el.dataset.alTheme = theme) : delete el.dataset.alTheme;
}

function update() {
  const dark = state.theme === "dark";
  const shown = projects.filter(matches);
  const category = $("#category");

  setTheme($("#root"), state.theme);
  setTheme($("#footer"), state.theme);
  $("#footer").classList.toggle("al-footer--dark", dark);
  $("#footer").classList.toggle("al-footer--light", !dark);
  $$("[role=switch]").forEach((el) => (el.checked = dark));
  $$(".pf-band").forEach((el) => {
    setTheme(el, dark ? "" : "sand");
    el.classList.toggle("al-section--subtle", dark);
    el.classList.toggle("al-section--sand", !dark);
  });

  $$(".pf-cat").forEach((el) => {
    el.dataset.single = category.selectedIndex > 0;
    el.dataset.shown = !category.selectedIndex || el.dataset.category === category.value;
  });
  $$("#tech-list [data-skill]").forEach((el) => {
    const on = state.skills.has(el.dataset.skill);
    el.setAttribute("aria-pressed", on);
    el.classList.toggle("al-button--brand", on);
    el.classList.toggle("al-button--neutral", !on);
  });
  $$("#domain-list [data-domain]").forEach((el) => {
    const on = el.dataset.domain === (state.domain || "");
    el.setAttribute("aria-pressed", on);
    el.classList.toggle("al-card--emphasis", on);
    el.classList.toggle("al-card--default", !on);
    setTheme(el, on && (dark ? "sand" : "dark"));
  });

  projects.forEach((p, i) => {
    const on = shown.includes(p), open = state.open.has(p);
    const article = $(`#project-${i}`), control = article.querySelector("[data-project]");
    $(`[data-jump="${i}"]`).classList.toggle("pf-row--off", !on);
    article.hidden = !on;
    article.dataset.open = open;
    article.querySelectorAll(".pf-tech, .pf-body").forEach((el) => (el.hidden = !open));
    control.innerHTML = buttonIcon(icon(open ? "minus" : "plus"));
    control.title = control.ariaLabel = open ? "Hide details" : "Show details";
    control.setAttribute("aria-expanded", open);
  });
  $$("[data-tech]").forEach((el) => el.classList.toggle("pf-hit", state.skills.has(el.dataset.tech)));
  const [ongoing, completed] = $$(".pf-group");
  ongoing.hidden = !shown.some((p) => p.live);
  completed.hidden = shown.every((p) => p.live);

  const allOpen = state.open.size === projects.length;
  $("#toggle-all").innerHTML = buttonLabel(allOpen ? "Collapse all" : "Expand all") + buttonIcon(icon(allOpen ? "minus" : "plus"), "end");

  const filter = (attr, { id, name }) =>
    button("outline brand sm", `data-${attr}="${esc(id)}" aria-label="Remove filter: ${esc(name)}"`, buttonLabel(name) + buttonIcon(icon("close"), "end"));
  $("#filters").hidden = !state.domain && !state.skills.size;
  $("#filters").innerHTML =
    text("span", "label", `${shown.length} of ${projects.length} projects`) +
    (state.domain ? filter("domain", domainById.get(state.domain)) : "") +
    [...state.skills].map((id) => filter("skill", skillById.get(id))).join("") +
    button("ghost neutral sm", "data-clear", buttonLabel("Clear all"));
  $("#no-results").hidden = shown.length > 0;
}

/* ── Events (delegated) ──────────────────────────────────────── */

function clearFilters() {
  state.skills.clear();
  state.domain = null;
}

function toggleMenu(open) {
  $("#menu").hidden = !open;
  $("#menu-toggle").setAttribute("aria-expanded", open);
}

function initEvents() {
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a, button");
    if (!el) return;
    const { skill, domain, project, jump, clear } = el.dataset;
    if (el.id === "menu-toggle") toggleMenu($("#menu").hidden);
    else if (el.closest("#menu")) toggleMenu(false);
    else if (el.id === "toggle-all") state.open = new Set(state.open.size === projects.length ? [] : projects);
    else if (skill) toggle(state.skills, skill);
    else if (domain != null) state.domain = domain === state.domain ? null : domain;
    else if (project) toggle(state.open, projects[project]);
    else if (clear != null) clearFilters();
    else if (jump) {
      state.open.add(projects[jump]);
      if (!matches(projects[jump])) clearFilters();
    } else return;
    update();
  });

  document.addEventListener("change", (e) => {
    if (e.target.role === "switch") {
      state.theme = e.target.checked ? "dark" : "light";
      localStorage.setItem("al-theme", state.theme);
    }
    update();
  });
}

/* Drag the timeline with a mouse where it scrolls; touch scrolls natively. */
function initSlide() {
  const el = $("#slide");
  const wide = () => el.scrollWidth > el.clientWidth;
  const block = (e) => { e.preventDefault(); e.stopPropagation(); };

  el.addEventListener("dragstart", (e) => wide() && e.preventDefault());
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button || !wide()) return;
    const from = el.scrollLeft, drag = new AbortController(), { signal } = drag;
    let moved = false;
    const end = () => {
      drag.abort();
      if (!moved) return;
      addEventListener("click", block, true);
      setTimeout(() => removeEventListener("click", block, true));
    };
    addEventListener("pointermove", (m) => {
      if (!m.buttons) return end();
      moved ||= Math.abs(m.clientX - e.clientX) > 4;
      if (moved) el.scrollLeft = from - (m.clientX - e.clientX);
    }, { signal });
    addEventListener("pointerup", end, { signal });
    addEventListener("pointercancel", end, { signal });
  });
}

/* ── Bootstrap ───────────────────────────────────────────────── */

async function init() {
  setTheme($("#root"), state.theme);
  const [profile, tech, { domains }, education, portfolio] = await Promise.all(
    ["profile", "tech", "domains", "education", "projects"].map((name) => loadYaml(`data/${name}.yaml`))
  );

  projects = portfolio.projects;
  projects.forEach((p) => {
    p.domain = [].concat(p.domain);
    p.live = /present/.test(p.period);
    p.years = String(p.period).match(/\d{4}/g).map(Number);
  });
  const years = projects.flatMap((p) => p.years);
  projects.firstYear = Math.min(...years);
  projects.lastYear = Math.max(...years);
  skillById = new Map(tech.categories.flatMap((c) => c.skills).map((s) => [s.id, s]));
  domainById = new Map(domains.map((d) => [d.id, d]));
  state.open = new Set(phone ? projects.slice(0, 1) : projects.filter((p) => p.live));

  $("#menu-toggle").innerHTML = buttonIcon(icon("menu"));
  $(".pf-menu").insertAdjacentHTML("afterbegin", [...$$(".al-navbar__link")].map((a) => `<a href="${a.hash}">${a.textContent}</a>`).join(""));
  $("#category-field").insertAdjacentHTML("beforeend", icon("chevron-down", "al-select__chevron"));
  $("#no-results").innerHTML = `<div class="al-empty-state__icon" aria-hidden="true">${icon("search")}</div>
    <h3 class="al-heading al-heading--h4 al-heading--semibold al-heading--balance al-empty-state__title">No projects match the current filters</h3>
    <div class="al-empty-state__actions">${button("outline brand md", "data-clear", buttonLabel("Clear all"))}</div>`;

  renderProfile(profile);
  renderTimeline();
  renderTech(tech.categories);
  renderDomains(domains);
  renderProjects();
  renderEducation(education);
  initEvents();
  initSlide();
  update();
}

init().catch((err) => {
  $("#project-list").innerHTML =
    `<p>Failed to load site data: ${esc(err.message)}.<br>
     If you opened index.html directly, serve it instead: <code>python3 -m http.server</code></p>`;
  console.error(err);
});
