// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Theme toggle (same storage key as the main site, so the choice carries over)
const rootEl = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("fm-theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

if (savedTheme) {
  rootEl.setAttribute("data-theme", savedTheme);
} else if (prefersDark) {
  rootEl.setAttribute("data-theme", "dark");
}

themeToggle.addEventListener("click", () => {
  const nextTheme = rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
  rootEl.setAttribute("data-theme", nextTheme);
  localStorage.setItem("fm-theme", nextTheme);
});

// Lightbox (wired once; triggers are attached after the project loads)
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");

function closeLightbox() {
  lightbox.hidden = true;
  lightboxImg.src = "";
  document.body.style.overflow = "";
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
});

function wireLightboxTriggers(scope) {
  scope.querySelectorAll(".lightbox-trigger").forEach((img) => {
    img.addEventListener("click", () => {
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = img.alt;
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
    });
  });
}

// Share button — copies a direct link back to this same project
function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  // Fallback for non-secure contexts / older embedded browsers.
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("execCommand copy failed"));
    } catch (err) {
      reject(err);
    }
  });
}

function wireShareButtons(scope) {
  scope.querySelectorAll(".share-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const slug = btn.getAttribute("data-slug");
      if (!slug) return;
      const url = new URL(`project.html?id=${slug}`, window.location.href).href;
      const label = btn.querySelector(".share-btn-label");
      const resetLabel = (text, delay) => {
        setTimeout(() => {
          btn.classList.remove("copied");
          if (label) label.textContent = text;
        }, delay);
      };
      copyTextToClipboard(url)
        .then(() => {
          btn.classList.add("copied");
          if (label) label.textContent = "Copied!";
          resetLabel("Share", 1800);
        })
        .catch(() => {
          if (label) label.textContent = "Copy failed";
          resetLabel("Share", 2200);
        });
    });
  });
}

// Pull the requested project straight out of index.html (single source of
// truth stays index.html — this page just extracts and displays one card).
async function loadProject() {
  const container = document.getElementById("projectDetail");
  const RENAMED = { "harmony-reach-eye-twin": "eyetwin-triage" }; // old shared links
  const requested = new URLSearchParams(window.location.search).get("id");
  const slug = RENAMED[requested] || requested;

  if (!slug) {
    container.innerHTML = `<p class="error-note">No project specified. <a href="index.html#work">Browse all projects on the full portfolio &rarr;</a></p>`;
    return;
  }

  let doc;
  try {
    const res = await fetch("index.html");
    if (!res.ok) throw new Error("fetch failed");
    const html = await res.text();
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch (err) {
    container.innerHTML = `<p class="error-note">Couldn't load this case study on its own right now. <a href="index.html#${slug}">View it on the full portfolio instead &rarr;</a></p>`;
    return;
  }

  const source = doc.getElementById(slug);
  if (!source || !(source.classList.contains("project") || source.classList.contains("spotlight"))) {
    container.innerHTML = `<p class="error-note">Couldn't find that project. <a href="index.html#work">Browse all projects on the full portfolio &rarr;</a></p>`;
    return;
  }

  const clone = source.cloneNode(true);

  // Show immediately — no scroll-triggered reveal needed on a detail page.
  clone.classList.add("in-view");
  clone.querySelectorAll(".reveal").forEach((el) => el.classList.add("in-view"));

  container.innerHTML = "";
  container.appendChild(clone);

  wireLightboxTriggers(clone);
  wireShareButtons(clone);

  // Dynamically inserted <video autoplay> elements don't always start on
  // their own — nudge them explicitly.
  clone.querySelectorAll("video").forEach((video) => {
    video.play().catch(() => {});
  });

  // Page title/description for the browser tab (link-preview cards from
  // chat apps will still show the generic title above, since they read the
  // static head before any JS runs).
  const heading = clone.querySelector("h3, .spotlight-title");
  if (heading) {
    document.title = `${heading.textContent.trim()} — Fahim Murshed`;
  }
  const tagline = clone.querySelector(".project-role, .spotlight-tagline, p");
  if (tagline) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", tagline.textContent.trim().slice(0, 300));
  }
}

loadProject();
