// 1. Dynamic Footer Year
document.getElementById("year").textContent = new Date().getFullYear();

// 2. Theme Toggle (Light / Dark with localStorage + OS Preference fallback)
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
  const currentTheme = rootEl.getAttribute("data-theme");
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  rootEl.setAttribute("data-theme", nextTheme);
  localStorage.setItem("fm-theme", nextTheme);
});

// 3. Mobile Navigation Drawer
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

// 4. Scroll Progress Bar & Active Section Spy
const scrollProgress = document.getElementById("scrollProgress");
const sections = document.querySelectorAll("main section[id]");
const navItems = document.querySelectorAll(".nav-links a");

window.addEventListener("scroll", () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgress.style.width = `${progress}%`;

  let currentSectionId = "";
  sections.forEach((sec) => {
    const top = sec.offsetTop - 140;
    if (scrollTop >= top) {
      currentSectionId = sec.getAttribute("id");
    }
  });

  navItems.forEach((link) => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === `#${currentSectionId}`
    );
  });
}, { passive: true });

// 5. Interactive Project Category Filter
const filterBtns = document.querySelectorAll(".filter-btn");
const projects = document.querySelectorAll("#projectGrid .project");

// Counts are derived from each card's data-category rather than hardcoded,
// so the filter badges can't drift out of sync as projects are added/edited.
filterBtns.forEach((btn) => {
  const filter = btn.getAttribute("data-filter");
  const countEl = btn.querySelector(".filter-count");
  if (!countEl) return;
  const count = filter === "all"
    ? projects.length
    : Array.from(projects).filter((card) =>
        (card.getAttribute("data-category") || "").split(" ").includes(filter)
      ).length;
  countEl.textContent = count;
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const filter = btn.getAttribute("data-filter");
    projects.forEach((card) => {
      if (filter === "all") {
        card.classList.remove("hidden-card");
      } else {
        const categories = (card.getAttribute("data-category") || "").split(" ");
        card.classList.toggle("hidden-card", !categories.includes(filter));
      }
    });
  });
});

// 6. Full-Resolution Image Lightbox Modal
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");

document.querySelectorAll(".lightbox-trigger").forEach((img) => {
  img.addEventListener("click", () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = img.alt;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  });
});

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

// 7. IntersectionObserver Reveal Animation
const revealEls = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
revealEls.forEach((el) => observer.observe(el));

// 8. Per-Project Share Links (copies a direct link to that project's standalone page)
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

document.querySelectorAll(".share-btn").forEach((btn) => {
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