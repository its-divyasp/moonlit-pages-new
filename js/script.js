/**
 * ==============================================================================
 * MOONLIT PAGES — Core JavaScript Engine
 * Features: Pure Vanilla JS, LocalStorage persistence, Client-side Auth,
 *           Editorial Blog Management, Real-time search, Word counter, Reading mode
 * ==============================================================================
 */

// --- 1. DATA LAYER — storage starts EMPTY ---
// Blogs appear ONLY when an author creates them via create-blog.html.
// There are no pre-seeded demo stories and no demo accounts.

// --- 2. LOCAL STORAGE INITIALIZATION & CONTROLLERS ---
const MOONLIT_DEMO_POST_IDS = [
  "story-1", "story-2", "story-3", "story-4",
  "story-5", "story-6", "story-7", "story-8"
];
const MOONLIT_DEMO_EMAILS = ["elena@moonlitpages.com"];

function initMoonlitStorage() {
  // One-time cleanup: remove demo stories/accounts that older versions seeded,
  // so only author-created blogs can ever appear.
  if (!localStorage.getItem("moonlit_demo_purged")) {
    const existingStories = getStoredStories();
    if (existingStories.length > 0) {
      const withoutDemo = existingStories.filter(
        s => !MOONLIT_DEMO_POST_IDS.includes(s.id)
      );
      if (withoutDemo.length !== existingStories.length) {
        saveStories(withoutDemo);
      }
    }

    const existingUsers = getStoredUsers();
    if (existingUsers.length > 0) {
      const withoutDemoUsers = existingUsers.filter(
        u => !MOONLIT_DEMO_EMAILS.includes((u.email || "").toLowerCase())
      );
      if (withoutDemoUsers.length !== existingUsers.length) {
        saveUsers(withoutDemoUsers);
      }
    }

    // A previously signed-in demo session is no longer valid.
    const current = getCurrentUser();
    if (current && MOONLIT_DEMO_EMAILS.includes((current.email || "").toLowerCase())) {
      localStorage.removeItem("moonlit_current_user");
    }

    localStorage.setItem("moonlit_demo_purged", "1");
  }

  // Fresh browsers start with zero stories and zero users.
  if (!localStorage.getItem("moonlit_posts")) {
    localStorage.setItem("moonlit_posts", "[]");
  }
  if (!localStorage.getItem("moonlit_users")) {
    localStorage.setItem("moonlit_users", "[]");
  }
}

function getStoredStories() {
  const data = localStorage.getItem("moonlit_posts");
  return data ? JSON.parse(data) : [];
}

function saveStories(stories) {
  localStorage.setItem("moonlit_posts", JSON.stringify(stories));
}

function getStoredUsers() {
  const data = localStorage.getItem("moonlit_users");
  return data ? JSON.parse(data) : [];
}

function saveUsers(users) {
  localStorage.setItem("moonlit_users", JSON.stringify(users));
}

function getCurrentUser() {
  const user = localStorage.getItem("moonlit_current_user");
  return user ? JSON.parse(user) : null;
}

function setCurrentUser(user) {
  localStorage.setItem("moonlit_current_user", JSON.stringify(user));
}

// Accounts come in two flavours: readers (browse only) and authors (can write).
// Older accounts created before roles existed are treated as authors.
function getUserRole(user) {
  if (!user) return null;
  return user.role === "reader" ? "reader" : "author";
}

function canUserWrite(user) {
  return Boolean(user) && getUserRole(user) === "author";
}

function logoutUser() {
  localStorage.removeItem("moonlit_current_user");
  showMoonlitToast("Signed out into the night sky. Safe travels!", "info");
  setTimeout(() => {
    window.location.href = "login.html";
  }, 650);
}

// --- 3. TOAST NOTIFICATION SYSTEM ---
function showMoonlitToast(message, type = "info") {
  let container = document.getElementById("moonlit-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "moonlit-toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "moonlit-toast";
  
  const icon = type === "success" ? "✨" : type === "error" ? "🕯️" : "🌙";
  toast.innerHTML = `<span class="toast-moon-icon">${icon}</span><span>${escapeHTML(message)}</span>`;
  
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.remove();
    }, 350);
  }, 3400);
}

// --- 4. NAVIGATION BAR ENGINE ---
function navKeyFromHref(href) {
  const h = String(href || "").toLowerCase();
  if (h.includes("create-blog.html")) return "write";
  if (h.includes("dashboard.html")) return "dashboard";
  if (h.includes("#explore-stories")) return "explore";
  if (h.includes("#categories-section")) return "categories";
  if (h.includes("#latest-section")) return "latest";
  if (/(^|\/)index\.html$/.test(h) || h === "/" || h === "" || h === "./") return "home";
  return null;
}

function currentNavKey() {
  const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (page === "" || page === "index.html") return "home";
  if (page === "create-blog.html") return "write";
  if (page === "dashboard.html") return "dashboard";
  if (page === "blog.html") return "explore";
  return null;
}

// Moves the gold underline to the nav item that matches the section in view.
// On the home page the underline follows the page as the reader scrolls.
function initHomeScrollSpy() {
  const navLinksEl = document.getElementById("nav-links");
  if (!navLinksEl) return;

  const candidates = [
    { key: "home", el: document.getElementById("hero-section") },
    { key: "explore", el: document.getElementById("explore-stories") },
    { key: "categories", el: document.getElementById("categories-section") },
    { key: "latest", el: document.getElementById("latest-section") }
  ];
  const links = Array.from(navLinksEl.querySelectorAll(".nav-link"));
  const sections = candidates.filter(item =>
    item.el && links.some(link => navKeyFromHref(link.getAttribute("href")) === item.key)
  );
  if (sections.length === 0) return;

  let activeKey = null;

  function paint(key) {
    if (key === activeKey) return;
    activeKey = key;
    links.forEach(link => {
      link.classList.toggle("active", navKeyFromHref(link.getAttribute("href")) === key);
    });
  }

  function update() {
    const navbar = document.getElementById("main-navbar");
    const offset = (navbar ? navbar.offsetHeight : 78) + 90;
    let next = sections[0].key;
    sections.forEach(item => {
      if (item.el.offsetHeight === 0) return; // hidden section: skip it
      if (item.el.getBoundingClientRect().top <= offset) next = item.key;
    });
    if (window.scrollY < 40) next = sections[0].key;
    paint(next);
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}

// Moves the gold underline to the nav item that matches the open page.
function syncNavActiveState() {
  const navLinksEl = document.getElementById("nav-links");
  if (!navLinksEl) return;
  const want = currentNavKey();
  navLinksEl.querySelectorAll(".nav-link").forEach(link => {
    const key = navKeyFromHref(link.getAttribute("href"));
    link.classList.toggle("active", want !== null && key === want);
  });
}

function initNavbar() {
  const navbar = document.getElementById("main-navbar");
  const navActions = document.getElementById("nav-actions");
  const mobileToggle = document.getElementById("nav-toggle");
  const navLinks = document.getElementById("nav-links");
  const currentUser = getCurrentUser();

  syncNavActiveState();
  initHomeScrollSpy();

  // Sticky scroll class
  if (navbar) {
    window.addEventListener("scroll", () => {
      if (window.scrollY > 40) {
        navbar.classList.add("scrolled");
      } else {
        navbar.classList.remove("scrolled");
      }
    });
  }

  // Mobile menu toggle
  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }

  // Update dynamic nav actions based on session
  if (navActions) {
    if (currentUser) {
      const isAuthor = canUserWrite(currentUser);
      const badgeInner = `
          <span class="nav-user-avatar">${currentUser.name.charAt(0).toUpperCase()}</span>
          <span>${escapeHTML(currentUser.name)}</span>
          <span class="nav-user-role">${isAuthor ? "Author" : "Reader"}</span>
      `;
      navActions.innerHTML = isAuthor
        ? `<a href="dashboard.html" class="nav-user-badge" title="Go to Dashboard">${badgeInner}</a>
        <button id="nav-logout-btn" class="btn btn-ghost btn-sm" title="Log out">Logout</button>`
        : `<span class="nav-user-badge" title="Signed in as a reader">${badgeInner}</span>
        <button id="nav-logout-btn" class="btn btn-ghost btn-sm" title="Log out">Logout</button>`;

      const logoutBtn = document.getElementById("nav-logout-btn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
          e.preventDefault();
          logoutUser();
        });
      }
    } else {
      navActions.innerHTML = `
        <a href="login.html" class="btn btn-ghost btn-sm">Sign In</a>
        <a href="register.html" class="btn btn-outline btn-sm">Join</a>
      `;
    }
  }
}

// Helper: Escape HTML string to avoid XSS
function escapeHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Helper: Sanitize rich-text HTML from the story editor (defense-in-depth XSS guard).
// Whitelists tags, strips event handlers, javascript:/data: URLs, and style attributes.
function sanitizeStoryHTML(html) {
  const ALLOWED = new Set([
    "P", "BR", "H1", "H2", "H3", "STRONG", "B", "EM", "I", "U", "S",
    "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "HR", "A", "IMG", "DIV", "SPAN"
  ]);
  const template = document.createElement("template");
  template.innerHTML = String(html || "");

  (function clean(node) {
    Array.from(node.children).forEach(child => {
      if (!ALLOWED.has(child.tagName)) {
        const text = document.createTextNode(child.textContent || "");
        child.replaceWith(text);
        return;
      }
      Array.from(child.attributes).forEach(attr => {
        const name = attr.name.toLowerCase();
        const value = (attr.value || "").trim();
        const isSafeLink = child.tagName === "A" && name === "href" &&
          /^(https?:|mailto:|\.\.?\/|#|\/{1})/i.test(value) && !/^javascript:/i.test(value);
        const isSafeImage = child.tagName === "IMG" && name === "src" &&
          /^(https?:|\.\.?\/|\/{1})/i.test(value) && !/^javascript:/i.test(value);
        if (!(isSafeLink || isSafeImage)) {
          child.removeAttribute(attr.name);
        }
      });
      if (child.tagName === "A") child.setAttribute("rel", "noopener noreferrer");
      clean(child);
    });
  })(template.content);

  return template.innerHTML;
}

// Helper: Plain-text projection of rich content (for search, excerpts, counting).
function htmlToPlainText(html) {
  const template = document.createElement("template");
  template.innerHTML = String(html || "");
  return (template.content.textContent || "").replace(/\s+/g, " ").trim();
}

// Helper: Calculate Reading Time
function calculateReadingTime(text) {
  const words = (text || "").trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 150));
  return `${minutes} min read`;
}

// --- 4b. TWINKLING STAR FIELD — EVERY PAGE, EVERY SECTION ---
// Any section can opt in by adding the class `stars-host`. A `.stars-field`
// layer is injected automatically and paints stars behind the content.

function makeStarField(count, config = {}) {
  const field = document.createElement("div");
  field.className = "stars-field";
  field.setAttribute("aria-hidden", "true");

  const {
    minSize = 1,
    maxSize = 3.2,
    minDuration = 2.6,
    maxDuration = 6,
    goldChance = 0.18
  } = config;

  const frag = document.createDocumentFragment();
  const colors = ["#FFF9F0", "#FFF9F0", "#FFF9F0", "#D8C8E6", "#C9B58A"];

  for (let i = 0; 1; i++) {
    const size = minSize + Math.random() * (maxSize - minSize);
    const star = document.createElement("span");
    star.style.left = `${(Math.random() * 100).toFixed(2)}%`;
    star.style.top = `${(Math.random() * 100).toFixed(2)}%`;
    star.style.width = `${size.toFixed(2)}px`;
    star.style.height = star.style.width;
    star.style.animationDuration = `${(minDuration + Math.random() * (maxDuration - minDuration)).toFixed(2)}s`;
    star.style.animationDelay = `${(Math.random() * 4).toFixed(2)}s`;
    if (Math.random() < goldChance) {
      star.style.background = "#C9B58A";
      star.style.boxShadow = "0 0 6px 1px rgba(201, 181, 138, 0.8)";
    } else {
      star.style.background = colors[Math.floor(Math.random() * colors.length)];
    }
    frag.appendChild(star);
    if (i + 1 >= count) break;
  }

  field.appendChild(frag);
  return field;
}

// Densities tuned per atmosphere: big sky sections get more stars.
function initStarFields() {
  const density = 0.00008; // stars per px² — a 1400×900 section gets ~100

  document.querySelectorAll(".stars-host").forEach(section => {
    if (section.querySelector(".stars-field")) return; // never double-seed

    let count;
    if (section.dataset.stars) {
      count = parseInt(section.dataset.stars, 10);
    } else {
      const area = section.offsetWidth * section.offsetHeight;
      count = Math.min(260, Math.max(35, Math.round(area * density)));
    }

    section.appendChild(makeStarField(count));
  });
}

// --- 5. PASSWORD TOGGLE UTILITY ---
function setupPasswordToggles() {
  const toggleButtons = document.querySelectorAll(".toggle-pwd-btn");
  toggleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (input) {
        if (input.type === "password") {
          input.type = "text";
          btn.textContent = "🙈 Hide";
        } else {
          input.type = "password";
          btn.textContent = "👁 Show";
        }
      }
    });
  });
}

// --- 6. HOME PAGE ENGINE (`index.html`) ---
function initHomePage() {
  const featuredContainer = document.getElementById("featured-story-slot");
  const exploreContainer = document.getElementById("explore-stories-grid");
  const latestContainer = document.getElementById("latest-stories-list");
  const searchInput = document.getElementById("home-search-input");
  const categoryPills = document.querySelectorAll(".cat-pill");
  const categoryTiles = document.querySelectorAll(".category-tile");

  if (!exploreContainer) return; // Not on home page

  let currentCategory = "All";
  let currentSearch = "";

  function renderHomeStories() {
    const allStories = getStoredStories().filter(s => s.status === "Published");

    // Filter by category and search query
    const filtered = allStories.filter(story => {
      const matchesCat = (currentCategory === "All") || 
        (story.category.toLowerCase() === currentCategory.toLowerCase());
      
      const q = currentSearch.toLowerCase().trim();
      const matchesSearch = !q || 
        story.title.toLowerCase().includes(q) ||
        story.description.toLowerCase().includes(q) ||
        story.category.toLowerCase().includes(q) ||
        story.author.toLowerCase().includes(q);

      return matchesCat && matchesSearch;
    });

    // 1. Featured Story Slot — hidden entirely when no published stories exist
    const featuredSection = document.getElementById("featured-section");
    const hasPublished = allStories.length > 0;
    if (featuredSection) {
      featuredSection.style.display = hasPublished ? "block" : "none";
    }

    if (featuredContainer) {
      if (currentCategory === "All" && !currentSearch && filtered.length > 0) {
        const feat = filtered[0];
        featuredContainer.innerHTML = `
          <div class="featured-story-card">
            <div class="featured-image-wrap">
              <img src="${feat.coverImage || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=900&auto=format&fit=crop'}" alt="${escapeHTML(feat.title)}" class="featured-image">
              <div class="featured-image-overlay"></div>
            </div>
            <div class="featured-content">
              <span class="featured-category-badge">🌙 Featured • ${escapeHTML(feat.category)}</span>
              <h2 class="featured-story-title">${escapeHTML(feat.title)}</h2>
              <p class="featured-story-excerpt">${escapeHTML(feat.description)}</p>
              <div class="featured-meta-row">
                <div class="featured-author-meta">
                  <div class="featured-author-avatar">${feat.author.charAt(0).toUpperCase()}</div>
                  <div>
                    <strong style="color: var(--ivory);">${escapeHTML(feat.author)}</strong>
                    <div style="font-size: 0.78rem;">${feat.date} • ${feat.readTime || calculateReadingTime(feat.content)}</div>
                  </div>
                </div>
                <a href="blog.html?id=${feat.id}" class="btn btn-primary btn-sm">Read Story →</a>
              </div>
            </div>
          </div>
        `;
        featuredContainer.style.display = "block";
      } else {
        featuredContainer.style.display = "none";
      }
    }

    // 2. Explore Stories Grid
    if (filtered.length === 0) {
      const trulyEmpty = allStories.length === 0;
      exploreContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-moon-icon">🌙</div>
          ${trulyEmpty
            ? `<h3>No stories yet</h3>
               <p>The archive is empty for now. Blogs will appear here the moment an author creates and publishes one.</p>
               <a href="create-blog.html" class="btn btn-primary btn-sm">✒ Write the First Story</a>`
            : `<h3>No stories found under the moon</h3>
               <p>The night sky is vast. Try searching for another keyword or select "All Stories" to explore.</p>
               <button class="btn btn-outline btn-sm" id="reset-home-filter-btn">Reset Exploration</button>`}
        </div>
      `;
      const resetBtn = document.getElementById("reset-home-filter-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          currentCategory = "All";
          currentSearch = "";
          if (searchInput) searchInput.value = "";
          categoryPills.forEach(p => p.classList.toggle("active", p.getAttribute("data-cat") === "All"));
          renderHomeStories();
        });
      }
    } else {
      // Display stories in the explore grid (skip featured if on All with no search)
      const listToDisplay = (currentCategory === "All" && !currentSearch && filtered.length > 1)
        ? filtered.slice(1)
        : filtered;

      exploreContainer.innerHTML = listToDisplay.map(story => `
        <article class="story-card" id="card-${story.id}">
          <div class="story-card-thumb">
            <img src="${story.coverImage || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=900&auto=format&fit=crop'}" alt="${escapeHTML(story.title)}" loading="lazy">
            <div class="story-card-overlay"></div>
            <span class="story-card-category">${escapeHTML(story.category)}</span>
          </div>
          <div class="story-card-body">
            <span class="story-card-date">${story.date} • ${story.readTime || calculateReadingTime(story.content)}</span>
            <h3 class="story-card-title">${escapeHTML(story.title)}</h3>
            <p class="story-card-excerpt">${escapeHTML(story.description)}</p>
            <div class="story-card-footer">
              <div class="story-card-author">
                <span class="story-author-dot">${story.author.charAt(0).toUpperCase()}</span>
                <span>${escapeHTML(story.author)}</span>
              </div>
              <a href="blog.html?id=${story.id}" class="btn btn-outline btn-sm">Read Story →</a>
            </div>
          </div>
        </article>
      `).join("");
    }

    // 3. Latest Stories Minimal List — hidden when there is nothing to list
    if (latestContainer) {
      const latestSection = document.getElementById("latest-section");
      const recentStories = allStories.slice(0, 5);
      if (latestSection) {
        latestSection.style.display = recentStories.length > 0 ? "block" : "none";
      }
      latestContainer.innerHTML = recentStories.map(story => `
        <div class="latest-item">
          <div class="latest-info">
            <div class="latest-meta">
              <span class="latest-category-tag">${escapeHTML(story.category)}</span>
              <span>•</span>
              <span>${story.date}</span>
              <span>•</span>
              <span>${story.readTime || calculateReadingTime(story.content)}</span>
            </div>
            <h4 class="latest-title">${escapeHTML(story.title)}</h4>
            <p class="latest-desc">${escapeHTML(story.description)}</p>
          </div>
          <a href="blog.html?id=${story.id}" class="btn btn-outline btn-sm">Read →</a>
        </div>
      `).join("");
    }
  }

  // Category pills click handler
  categoryPills.forEach(pill => {
    pill.addEventListener("click", () => {
      categoryPills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      currentCategory = pill.getAttribute("data-cat") || "All";
      renderHomeStories();
    });
  });

  // Category tiles click handler (clicking a tile filters and scrolls to stories)
  categoryTiles.forEach(tile => {
    tile.addEventListener("click", () => {
      const selected = tile.getAttribute("data-category");
      if (selected) {
        currentCategory = selected;
        categoryPills.forEach(p => {
          p.classList.toggle("active", p.getAttribute("data-cat") === selected);
        });
        renderHomeStories();
        const exploreSection = document.getElementById("explore-stories");
        if (exploreSection) {
          exploreSection.scrollIntoView({ behavior: "smooth" });
        }
      }
    });
  });

  // Search input handler
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      currentSearch = e.target.value;
      renderHomeStories();
    });
  }

  // Initial render
  renderHomeStories();
}

// --- 6b. WRITING PAGE ENGINE (`create-blog.html`) ---
function initWritingPage() {
  const form = document.getElementById("moonlit-writing-form");
  if (!form) return;

  const titleInput = document.getElementById("story-title");
  const categorySelect = document.getElementById("story-category");
  const authorInput = document.getElementById("story-author");
  const descInput = document.getElementById("story-desc");
  const coverInput = document.getElementById("story-cover-image");
  const contentInput = document.getElementById("story-content");
  const wordCountEl = document.getElementById("writing-word-count");
  const saveDraftBtn = document.getElementById("btn-save-draft");
  const publishBtn = document.getElementById("btn-publish-story");
  const pageTitle = document.getElementById("writing-page-title");
  const pageSubtitle = document.getElementById("writing-page-subtitle");

  const currentUser = getCurrentUser();
  const gate = document.getElementById("writing-gate");

  // Only signed-in authors may use the writing chamber.
  if (!canUserWrite(currentUser)) {
    form.hidden = true;
    if (gate) {
      gate.hidden = false;
      gate.innerHTML = currentUser
        ? `<span class="write-gate-icon">📖</span>
           <h2>Reader account</h2>
           <p>You are signed in as <strong>${escapeHTML(currentUser.name)}</strong> with a reader account. Readers wander the archive; writing asks for an author account.</p>
           <div class="write-gate-actions">
             <a href="register.html?role=author" class="btn btn-primary">Become an Author</a>
             <a href="index.html" class="btn btn-ghost">Back to Home</a>
           </div>`
        : `<span class="write-gate-icon">🌙</span>
           <h2>Sign in to write</h2>
           <p>Every page in the archive begins with an author. Sign in to your author account — or create one — and a blank page will be waiting for you.</p>
           <div class="write-gate-actions">
             <a href="login.html?role=author" class="btn btn-primary">Author Sign In</a>
             <a href="register.html?role=author" class="btn btn-outline">Create Author Account</a>
           </div>`;
    }
    return;
  }

  authorInput.value = currentUser.name;
  authorInput.readOnly = true;

  const urlParams = new URLSearchParams(window.location.search);
  let storyId = urlParams.get("edit") || urlParams.get("id") || null;

  const fields = {
    title: { input: titleInput, error: document.getElementById("title-error") },
    category: { input: categorySelect, error: document.getElementById("category-error") },
    author: { input: authorInput, error: document.getElementById("author-error") },
    description: { input: descInput, error: document.getElementById("desc-error") },
    content: { input: contentInput, error: document.getElementById("content-error") }
  };

  function paintErrors(errors) {
    Object.keys(fields).forEach(key => {
      const field = fields[key];
      const message = errors[key] || "";
      field.error.textContent = message;
      field.error.classList.toggle("visible", Boolean(message));
      field.input.classList.toggle("error", Boolean(message));
    });
  }

  function validate(story, strict) {
    const errors = {};
    if (!story.content) errors.content = "The page is still blank — write a few lines first.";
    if (strict) {
      if (!story.title) errors.title = "Give your story a title before publishing.";
      if (!story.category) errors.category = "Choose a category so readers can find your story.";
      if (!story.author) errors.author = "Tell readers who wrote this story.";
      if (!story.subtitle) errors.description = "Add a short excerpt to introduce your piece.";
    }
    return errors;
  }

  function collectStory() {
    return {
      id: storyId || undefined,
      authorId: currentUser ? currentUser.email : "guest",
      author: authorInput.value.trim() || (currentUser ? currentUser.name : "Anonymous"),
      title: titleInput.value.trim(),
      subtitle: descInput.value.trim(),
      content: contentInput.value.trim(),
      coverImage: coverInput.value.trim(),
      category: categorySelect.value,
      status: "Draft"
    };
  }

  function updateWordCount() {
    const words = contentInput.value.trim() ? contentInput.value.trim().split(/\s+/).length : 0;
    const minutes = Math.max(1, Math.ceil(words / 200));
    if (wordCountEl) {
      wordCountEl.textContent = `${words} word${words === 1 ? "" : "s"} • ${minutes} min read`;
    }
  }

  async function persistStory(status) {
    const story = collectStory();
    const errors = validate(story, status === "Published");
    if (Object.keys(errors).length > 0) {
      paintErrors(errors);
      const firstKey = Object.keys(errors)[0];
      showMoonlitToast(errors[firstKey], "error");
      fields[firstKey].input.focus();
      return null;
    }
    paintErrors({});

    const saved = await StoryService.saveStory({
      ...story,
      status,
      publishedAt: status === "Published" ? new Date().toISOString() : null
    });
    storyId = saved.id;
    return saved;
  }

  function setBusy(busy) {
    saveDraftBtn.disabled = busy;
    publishBtn.disabled = busy;
  }

  contentInput.addEventListener("input", updateWordCount);

  form.querySelectorAll(".preset-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      coverInput.value = chip.getAttribute("data-url") || "";
    });
  });

  saveDraftBtn.addEventListener("click", async () => {
    setBusy(true);
    try {
      const saved = await persistStory("Draft");
      if (saved) {
        showMoonlitToast("Draft saved. It will wait for you in your dashboard.", "success");
      }
    } catch (err) {
      console.error(err);
      showMoonlitToast("We could not save your draft. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  });

  publishBtn.addEventListener("click", async () => {
    setBusy(true);
    try {
      const saved = await persistStory("Published");
      if (!saved) return;
      showMoonlitToast("Your story is live under the quiet moon! ✨", "success");
      const target = "blog.html?id=" + encodeURIComponent(saved.id);
      setTimeout(() => { window.location.href = target; }, 700);
    } catch (err) {
      console.error(err);
      showMoonlitToast("Something went wrong while publishing. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  });

  (async function loadExistingStory() {
    if (storyId) {
      const existing = await StoryService.getStory(storyId);
      if (existing) {
        titleInput.value = existing.title || "";
        categorySelect.value = existing.category || "";
        authorInput.value = existing.author || authorInput.value;
        descInput.value = existing.subtitle || "";
        coverInput.value = existing.coverImage || "";
        contentInput.value = existing.content || "";
        if (pageTitle) pageTitle.textContent = "Edit Your Story";
        if (pageSubtitle) pageSubtitle.textContent = "Refine the words you left beneath the moon.";
        document.title = "Edit Story — Moonlit Pages";
      }
    }
    updateWordCount();
  })();
}

// --- 7. LOGIN PAGE ENGINE (`login.html`) ---
function initLoginPage() {
  const form = document.getElementById("moonlit-login-form");
  if (!form) return;

  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const rememberCheckbox = document.getElementById("login-remember");
  const emailError = document.getElementById("login-email-error");
  const passwordError = document.getElementById("login-password-error");

  const roleButtons = Array.from(document.querySelectorAll("#login-role-switch .role-option"));
  const roleError = document.getElementById("login-role-error");
  const loginHeading = document.getElementById("login-heading");
  const loginSubheading = document.getElementById("login-subheading");
  const loginSubmitBtn = document.getElementById("login-submit-btn");

  const requestedRole = new URLSearchParams(window.location.search).get("role");
  let loginRole = requestedRole === "author" ? "author" : "reader";

  function paintRole() {
    roleButtons.forEach(btn => {
      const isActive = btn.getAttribute("data-role") === loginRole;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    if (loginHeading) {
      loginHeading.textContent = loginRole === "author" ? "Author Sign In" : "Reader Sign In";
    }
    if (loginSubheading) {
      loginSubheading.textContent = loginRole === "author"
        ? "Return to your writing desk beneath the moon."
        : "Return to the stories you love.";
    }
    if (loginSubmitBtn) {
      loginSubmitBtn.textContent = loginRole === "author" ? "Sign In as Author →" : "Sign In as Reader →";
    }
  }

  roleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      loginRole = btn.getAttribute("data-role") === "author" ? "author" : "reader";
      paintRole();
      if (roleError) {
        roleError.textContent = "";
        roleError.classList.remove("visible");
      }
    });
  });

  paintRole();

  // Pre-fill remembered email
  const remembered = localStorage.getItem("moonlit_remembered_email");
  if (remembered && emailInput) {
    emailInput.value = remembered;
    if (rememberCheckbox) rememberCheckbox.checked = true;
  }

  function clearErrors() {
    emailInput.classList.remove("error");
    passwordInput.classList.remove("error");
    if (emailError) {
      emailError.textContent = "";
      emailError.classList.remove("visible");
    }
    if (passwordError) {
      passwordError.textContent = "";
      passwordError.classList.remove("visible");
    }
    if (roleError) {
      roleError.textContent = "";
      roleError.classList.remove("visible");
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearErrors();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (!email) {
      emailInput.classList.add("error");
      emailError.textContent = "Please enter your email address.";
      emailError.classList.add("visible");
      hasError = true;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        emailInput.classList.add("error");
        emailError.textContent = "Please provide a valid email format.";
        emailError.classList.add("visible");
        hasError = true;
      }
    }

    if (!password) {
      passwordInput.classList.add("error");
      passwordError.textContent = "Please enter your password.";
      passwordError.classList.add("visible");
      hasError = true;
    }

    if (hasError) return;

    // Verify user in localStorage
    const users = getStoredUsers();
    const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!matched) {
      emailInput.classList.add("error");
      emailError.textContent = "No account found with this email. Please register first.";
      emailError.classList.add("visible");
      return;
    }

    if (matched.password !== password) {
      passwordInput.classList.add("error");
      passwordError.textContent = "Incorrect password. Take a breath and try again.";
      passwordError.classList.add("visible");
      return;
    }

    // The chosen option must match the account's registered role.
    const matchedRole = getUserRole(matched);
    if (matchedRole !== loginRole) {
      if (roleError) {
        roleError.textContent = matchedRole === "author"
          ? "This email belongs to an Author account. Choose “Author” above to sign in."
          : "This email belongs to a Reader account. Choose “Reader” above to sign in.";
        roleError.classList.add("visible");
      }
      showMoonlitToast("That account type does not match this email.", "error");
      return;
    }

    // Remember me handling
    if (rememberCheckbox && rememberCheckbox.checked) {
      localStorage.setItem("moonlit_remembered_email", email);
    } else {
      localStorage.removeItem("moonlit_remembered_email");
    }

    // Set session
    setCurrentUser({
      name: matched.name,
      email: matched.email,
      role: matchedRole
    });

    showMoonlitToast(`Welcome back to the pages, ${matched.name}!`, "success");

    setTimeout(() => {
      window.location.href = matchedRole === "author" ? "dashboard.html" : "index.html";
    }, 600);
  });
}

// --- 8. REGISTER PAGE ENGINE (`register.html`) ---
function initRegisterPage() {
  const form = document.getElementById("moonlit-register-form");
  if (!form) return;

  const nameInput = document.getElementById("reg-name");
  const emailInput = document.getElementById("reg-email");
  const passwordInput = document.getElementById("reg-password");
  const confirmInput = document.getElementById("reg-confirm-password");
  const termsCheckbox = document.getElementById("reg-terms");

  const nameError = document.getElementById("reg-name-error");
  const emailError = document.getElementById("reg-email-error");
  const passwordError = document.getElementById("reg-password-error");
  const confirmError = document.getElementById("reg-confirm-error");
  const termsError = document.getElementById("reg-terms-error");

  const roleButtons = Array.from(document.querySelectorAll("#register-role-switch .role-option"));
  const regHeading = document.getElementById("register-heading");
  const regSubheading = document.getElementById("register-subheading");
  const regSubmitBtn = document.getElementById("register-submit-btn");
  const nameLabel = document.getElementById("reg-name-label");

  const requestedRole = new URLSearchParams(window.location.search).get("role");
  let accountRole = requestedRole === "author" ? "author" : "reader";

  function paintRole() {
    roleButtons.forEach(btn => {
      const isActive = btn.getAttribute("data-role") === accountRole;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    const isAuthor = accountRole === "author";
    if (regHeading) regHeading.textContent = isAuthor ? "Begin Your Story" : "Join the Readership";
    if (regSubheading) {
      regSubheading.textContent = isAuthor
        ? "Create your personal sanctuary among the pages."
        : "Create an account to follow and save the stories you love.";
    }
    if (regSubmitBtn) regSubmitBtn.textContent = isAuthor ? "Create Author Account →" : "Create Reader Account →";
    if (nameLabel) nameLabel.textContent = isAuthor ? "Author Name" : "Display Name";
  }

  roleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      accountRole = btn.getAttribute("data-role") === "author" ? "author" : "reader";
      paintRole();
    });
  });

  paintRole();

  function clearErrors() {
    [nameInput, emailInput, passwordInput, confirmInput].forEach(inp => inp.classList.remove("error"));
    [nameError, emailError, passwordError, confirmError, termsError].forEach(err => {
      if (err) {
        err.textContent = "";
        err.classList.remove("visible");
      }
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmInput.value;
    const terms = termsCheckbox.checked;

    let hasError = false;

    if (!name || name.length < 2) {
      nameInput.classList.add("error");
      nameError.textContent = "Name must be at least 2 characters.";
      nameError.classList.add("visible");
      hasError = true;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      emailInput.classList.add("error");
      emailError.textContent = "Please enter a valid email address.";
      emailError.classList.add("visible");
      hasError = true;
    }

    if (!password || password.length < 6) {
      passwordInput.classList.add("error");
      passwordError.textContent = "Password must be at least 6 characters.";
      passwordError.classList.add("visible");
      hasError = true;
    }

    if (confirm !== password) {
      confirmInput.classList.add("error");
      confirmError.textContent = "Passwords do not match.";
      confirmError.classList.add("visible");
      hasError = true;
    }

    if (!terms) {
      termsError.textContent = "Please agree to the Moonlit Pages journal terms.";
      termsError.classList.add("visible");
      hasError = true;
    }

    if (hasError) return;

    // Check duplicate email
    const users = getStoredUsers();
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (existing) {
      if (existing.password !== password) {
        emailInput.classList.add("error");
        emailError.textContent = "An account with this email already exists.";
        emailError.classList.add("visible");
        return;
      }
      // Same person, same password: let them change account type.
      existing.role = accountRole;
      existing.name = name;
      saveUsers(users);
      showMoonlitToast(
        `Your account is now an ${accountRole === "author" ? "Author" : "Reader"} account. Please sign in.`,
        "success"
      );
      setTimeout(() => {
        window.location.href = "login.html?role=" + accountRole;
      }, 900);
      return;
    }

    // Save user
    const newUser = { name, email, password, role: accountRole };
    users.push(newUser);
    saveUsers(users);

    showMoonlitToast("Your inkwell is prepared! Account created successfully.", "success");

    setTimeout(() => {
      window.location.href = "login.html?role=" + accountRole;
    }, 900);
  });
}

// --- 9. DASHBOARD PAGE ENGINE (`dashboard.html`) ---
function initDashboardPage() {
  const dashWrap = document.getElementById("dashboard-wrap");
  if (!dashWrap) return;

  const currentUser = getCurrentUser();
  if (!currentUser) {
    showMoonlitToast("Please sign in to access your author dashboard.", "error");
    setTimeout(() => {
      window.location.href = "login.html?role=author";
    }, 600);
    return;
  }

  if (!canUserWrite(currentUser)) {
    showMoonlitToast("Author accounts only — readers explore the archive instead.", "info");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 700);
    return;
  }

  // Greeting
  const welcomeName = document.getElementById("dash-user-name");
  if (welcomeName) {
    welcomeName.textContent = currentUser.name;
  }

  let statusFilter = "All";

  function renderDashboard() {
    const allStories = getStoredStories()
      .filter(s => !s.authorId || s.authorId === "guest" || s.authorId === currentUser.email)
      .map(s => StoryService.compat(s));

    // Calculate metrics
    const totalStories = allStories.length;
    const publishedStories = allStories.filter(s => s.status === "Published").length;
    const draftStories = allStories.filter(s => s.status === "Draft").length;

    const totalEl = document.getElementById("dash-stat-total");
    const pubEl = document.getElementById("dash-stat-published");
    const draftEl = document.getElementById("dash-stat-drafts");

    if (totalEl) totalEl.textContent = totalStories;
    if (pubEl) pubEl.textContent = publishedStories;
    if (draftEl) draftEl.textContent = draftStories;

    // Filter
    const filtered = allStories.filter(s => {
      if (statusFilter === "Published") return s.status === "Published";
      if (statusFilter === "Draft") return s.status === "Draft";
      return true;
    });

    const tableContainer = document.getElementById("dash-stories-table-wrap");
    if (!tableContainer) return;

    if (filtered.length === 0) {
      tableContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-moon-icon">📖</div>
          <h3>No stories found</h3>
          <p>You have no ${statusFilter === 'All' ? 'stories' : statusFilter.toLowerCase() + ' stories'} recorded yet. Let the moon inspire your next piece.</p>
          <a href="create-blog.html" class="btn btn-primary btn-sm">+ Write a Story</a>
        </div>
      `;
      return;
    }

    tableContainer.innerHTML = `
      <table class="dash-table">
        <thead>
          <tr>
            <th>Story Title &amp; Excerpt</th>
            <th>Category</th>
            <th>Created Date</th>
            <th>Status</th>
            <th style="text-align: right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(story => `
            <tr id="row-${story.id}">
              <td>
                <span class="table-story-title">${escapeHTML(story.title)}</span>
                <span class="table-story-desc">${escapeHTML(story.description)}</span>
              </td>
              <td>
                <span style="color: var(--muted-gold); font-size: 0.85rem; font-weight: 500;">${escapeHTML(story.category)}</span>
              </td>
              <td>
                <span style="font-size: 0.84rem; color: var(--soft-mauve);">${story.date}</span>
              </td>
              <td>
                <span class="status-chip ${story.status === 'Published' ? 'published' : 'draft'}">
                  ${story.status === 'Published' ? '● Published' : '○ Draft'}
                </span>
              </td>
              <td>
                <div class="dash-actions-cell">
                  <a href="blog.html?id=${story.id}" class="btn btn-outline btn-sm" title="Read story">View</a>
                  <a href="create-blog.html?edit=${story.id}" class="btn btn-outline btn-sm" title="Edit story">Edit</a>
                  <button class="btn btn-outline btn-sm delete-story-btn" data-id="${story.id}" data-title="${escapeHTML(story.title)}" style="border-color: #E57373; color: #FF8A80;" title="Delete story">Delete</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;

    // Attach delete actions
    const deleteButtons = document.querySelectorAll(".delete-story-btn");
    deleteButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const title = btn.getAttribute("data-title");
        if (confirm(`Are you certain you wish to remove "${title}" from the pages? This cannot be undone.`)) {
          StoryService.deleteStory(id).then(() => {
            showMoonlitToast("Story softly dissolved from the archive.", "info");
            renderDashboard();
          }).catch(() => {
            showMoonlitToast("We could not delete that story. Please try again.", "error");
          });
        }
      });
    });
  }

  // Filter tabs
  const filterTabs = document.querySelectorAll(".dash-tab");
  filterTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      filterTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      statusFilter = tab.getAttribute("data-status");
      renderDashboard();
    });
  });

  renderDashboard();
}

// --- 11. BLOG READING PAGE ENGINE (`blog.html`) ---
function initBlogReadingPage() {
  const container = document.getElementById("reader-container");
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const storyId = urlParams.get("id");

  const stories = getStoredStories();
  let story = stories.find(s => s.id === storyId);

  // Private stories are readable only by their author.
  const viewer = getCurrentUser();
  if (story && story.visibility === "private" &&
      (!viewer || story.authorId !== viewer.email)) {
    story = null;
  }

  // If not found or no ID provided, fall back to first available story
  if (!story && stories.length > 0) {
    story = stories.filter(s => s.visibility !== "private")[0] || null;
  }

  if (!story) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-moon-icon">🌙</div>
        <h3>Story has drifted into the mist</h3>
        <p>We could not find the page you are seeking. Perhaps it was written in invisible ink.</p>
        <a href="index.html" class="btn btn-primary btn-sm">Return Home</a>
      </div>
    `;
    return;
  }

  document.title = `${story.title} — Moonlit Pages`;

  // The author of this page may delete it from the reader view.
  const isOwner = Boolean(viewer && canUserWrite(viewer)) &&
    (story.authorId === viewer.email || story.authorId === "guest" || !story.authorId);

  container.innerHTML = `
    <article class="reader-article-card">
      <div class="reader-header">
        <span class="reader-category">🌙 ${escapeHTML(story.category)}</span>
        <h1 class="reader-title">${escapeHTML(story.title)}</h1>
        <p class="reader-excerpt">${escapeHTML(story.description)}</p>
        
        <div class="reader-meta-row">
          <div class="featured-author-meta">
            <div class="featured-author-avatar">${story.author.charAt(0).toUpperCase()}</div>
            <span style="color: var(--ivory); font-weight: 500;">${escapeHTML(story.author)}</span>
          </div>
          <span>•</span>
          <span>${story.date || StoryService.formatDate(new Date(story.publishedAt || story.createdAt || Date.now()))}</span>
          <span>•</span>
          <span>${story.readTime || calculateReadingTime(story.content)}</span>
          ${story.visibility === "unlisted" ? '<span>•</span><span class="reader-visibility-chip" title="Only readers with the link can open this story">🔗 Unlisted</span>' : ""}
        </div>
      </div>

      <div class="reader-hero-image-wrap">
        <img src="${story.coverImage || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=900&auto=format&fit=crop'}" alt="${escapeHTML(story.title)}">
      </div>

      <div class="reader-body-content">
        ${story.content.includes("<") ? sanitizeStoryHTML(story.content) : escapeHTML(story.content).replace(/\n\s*\n/g, "<br><br>")}
      </div>

      <div class="reader-pullquote">
        "Some stories are written in ink. Others are written in the quiet spaces between stars."
      </div>

      <div class="reader-divider">
        <span>🪶</span>
        <span>✨</span>
        <span>🌙</span>
      </div>

      <div class="reader-engagement-row">
        <a href="index.html#explore-stories" class="btn btn-outline btn-sm">← Back to Explore</a>
        <div style="display: flex; gap: 0.75rem;">
          <button id="reader-like-btn" class="btn btn-outline btn-sm">
            ❤️ <span id="reader-like-count">${story.likes || 0}</span> Likes
          </button>
          <button id="reader-share-btn" class="btn btn-outline btn-sm">
            🔗 Share
          </button>
          ${isOwner ? `<button id="reader-delete-btn" class="btn btn-outline btn-sm btn-danger-soft" title="Delete this story">🗑 Delete Story</button>` : ""}
        </div>
      </div>
    </article>
  `;

  // Like button
  const likeBtn = document.getElementById("reader-like-btn");
  if (likeBtn) {
    likeBtn.addEventListener("click", () => {
      story.likes = (story.likes || 0) + 1;
      document.getElementById("reader-like-count").textContent = story.likes;
      saveStories(stories);
      showMoonlitToast("Your appreciation gently illuminates this story. ❤️", "success");
    });
  }

  // Share button
  const shareBtn = document.getElementById("reader-share-btn");
  if (shareBtn) {
    shareBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        showMoonlitToast("Story link copied to your clipboard!", "info");
      }).catch(() => {
        showMoonlitToast("Link: " + window.location.href, "info");
      });
    });
  }

  // Delete button (author only)
  const deleteBtn = document.getElementById("reader-delete-btn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", () => {
      if (!confirm(`Are you certain you wish to remove "${story.title}" from the pages? This cannot be undone.`)) return;
      StoryService.deleteStory(story.id).then(() => {
        showMoonlitToast("Story softly dissolved from the archive.", "info");
        setTimeout(() => { window.location.href = "index.html"; }, 650);
      }).catch(() => {
        showMoonlitToast("We could not delete that story. Please try again.", "error");
      });
    });
  }
}

// --- 12. BOOTSTRAP APPS ON LOAD ---
document.addEventListener("DOMContentLoaded", () => {
  initMoonlitStorage();
  initNavbar();
  setupPasswordToggles();

  // Decorative star fields across the whole site
  initStarFields();

  // Route-specific initialization
  initHomePage();
  initWritingPage();
  initLoginPage();
  initRegisterPage();
  initDashboardPage();
  initBlogReadingPage();
});
