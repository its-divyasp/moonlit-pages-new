# MOONLIT PAGES 🌙

> *"Where every story begins under a quiet moon."*

An original, responsive literary blog platform built exclusively with **HTML5**, **CSS3**, and **Vanilla JavaScript** (no external UI libraries, no complex frameworks). Designed for a frontend engineering student's Module 1 portfolio and internship assignment.

---

## 🌌 Project Overview

**Moonlit Pages** is an intimate digital sanctuary for stories, poetry, essays, reflections, and nighttime reading. The visual language blends vintage editorial literature with modern web aesthetics: deep midnight skies, glowing lunar halos, warm parchment ivory, lavender mist, and muted gold accents.

### 🌟 Key Highlights
- **100% Vanilla Tech Stack**: Zero dependencies on React, Angular, Vue, Bootstrap, or Tailwind runtime.
- **Client-Side Storage**: Complete user authentication, session management, and CRUD article persistence using the browser's `localStorage` API.
- **Multi-Page Experience**: 6 dedicated HTML pages seamlessly routed.
- **Real-Time Interactivity**: Instant search filtering, category filtering, live word count, reading time calculator, like counter, and toast notifications.
- **Living Night Sky**: Twinkling star fields across every page (auto-seeded into any `stars-host` section) and a textured, crater-pocked moon in the hero.
- **Responsive Layout**: Designed for mobile phones, tablets, laptops, and ultra-wide displays.

---

## 🎨 Design System & Aesthetic Palette

| Token | Hex Value | Role |
| :--- | :--- | :--- |
| **Midnight** | `#071521` | Deep primary backdrop & night sky |
| **Deep Navy** | `#0D2030` | Atmospheric sections & contrast base |
| **Indigo** | `#182846` | Elevation surfaces & modal backgrounds |
| **Lavender** | `#9B8BAE` | Subtle borders, meta text & accents |
| **Soft Mauve** | `#B9A5B8` | Secondary labels & muted copy |
| **Cream** | `#F5EFE6` | Article reading text & parchment warmth |
| **Ivory** | `#FFF9F0` | High-contrast headings & radiant titles |
| **Muted Gold** | `#C9B58A` | Primary buttons, stars & focus borders |

### Typography
- **Headings & Literary Titles**: `Cormorant Garamond` & `Playfair Display` (Google Fonts)
- **Body & Controls**: `Plus Jakarta Sans` (Google Fonts)

---

## 📂 Project Structure

```text
moonlit-pages/
├── frontend/                 # Everything the browser loads
│   ├── index.html            # Home page (Hero, Featured story, Explore, Categories, Quotes, Latest)
│   ├── login.html            # Sign-in with Reader / Author choice
│   ├── register.html         # Account creation with Reader / Author choice
│   ├── dashboard.html        # Story management console, metrics & table
│   ├── create-blog.html      # Writing sanctuary with live word count & presets (create & edit)
│   ├── blog.html             # Full-page reading experience with like counter & share
│   ├── css/
│   │   └── style.css         # Complete CSS3 stylesheet (variables, animations, grid, flexbox)
│   └── js/
│       ├── script.js         # Core Vanilla JS engine (localStorage CRUD, auth, search, toast, sanitizer)
│       ├── story-service.js  # Story persistence service layer (swap for an API later)
│       └── write-story.js    # Write & Compose studio (editor, autosave, preview, publish flow)
├── backend/                  # Server-side side of the project
│   └── serve.py              # Local server that serves the frontend/ folder
└── README.md                 # Project documentation
```

> **Note:** The archive starts completely empty. Blogs appear on the site only after an author registers, signs in, and creates them from the dashboard or writing page — there are no pre-seeded demo stories or demo accounts.

---

## 📖 Walkthrough of the 6 Pages

1. **Home (`index.html`)**:
   - Celestial Hero with glowing lunar orb and gentle floating animations.
   - Curator's Choice featured story.
   - Real-time search and category filtering pills (Stories, Poetry, Reflections, Books, Dreams, Lifestyle).
   - Thematic category exploration tiles.
   - Starry night quote section.
   - Latest stories chronological listing.
   - Midnight Library newsletter subscription.

2. **Login (`login.html`)**:
   - Split-screen editorial layout with inspirational quote on the left.
   - Show/Hide password toggle.
   - Remember Me functionality.

3. **Register (`register.html`)**:
   - Author onboarding form with client-side validation.
   - Password confirmation matching and terms acceptance.
   - Duplicate email prevention.

4. **Dashboard (`dashboard.html`)**:
   - Personalized author greeting ("Good evening, Elena").
   - Metric counters: Total Chronicles, Published Stories, Secret Drafts.
   - Filter tabs for All, Published, and Drafts.
   - Management table with View, Edit, and Delete (with confirmation).

5. **Write & Compose Studio (`create-blog.html`)**:
   - Professional distraction-free editor: large auto-focused title, optional subtitle, and a full formatting toolbar (undo/redo, bold/italic/underline/strikethrough, H1–H3, lists, quotes, links, images, dividers, code blocks, clear formatting).
   - Cover-image uploader with drag & drop, preview, replace, remove, and type/size validation (JPG, PNG, WebP, GIF, AVIF · max 3 MB).
   - Story details: category, multi-tag input (Enter to add, × to remove), language, SEO title/description in a collapsible settings panel.
   - Live stats: word count, character count, and estimated reading time.
   - Auto-save after a short idle period with a top-bar status chip (Unsaved → Saving... → Saved just now).
   - Preview mode renders the story exactly as readers will see it — cover, meta, formatted content, tags, like/comment placeholders.
   - Publish modal: visibility (Public / Unlisted / Private), comments toggle, publish now or schedule with date & time.
   - Optional simulated AI writing assistant (improve, grammar, rewrite, shorten, expand, title/description/tag/SEO ideas) — nothing changes until you accept.
   - Unsaved-changes protection with Stay / Leave / Save and Leave, plus beforeunload guard.
   - Success screen after publishing with View Story / Back to Dashboard.
   - Persistence flows through `js/story-service.js`, a modular service layer over localStorage that can be swapped for a real backend later.
   - Reused for editing existing stories via `?edit=story-id`.

6. **Dedicated Reader View (`blog.html`)**:
   - Full article layout with formatted paragraphs and pull quotes.
   - Author metadata, publication date, and reading time.
   - Interactive Like button with instant counter increment.
   - Share button that copies the story link to the clipboard.

---

## 🚀 How to Run Locally

Because this project is built with vanilla web technologies, you can run it directly on any normal computer:

### Option 1: Direct File Opening
Simply double-click `frontend/index.html` or drag it into any modern web browser (Chrome, Edge, Firefox, Safari).

### Option 2: Live Server / Local HTTP Server
If using VS Code:
1. Right-click `frontend/index.html`.
2. Click **"Open with Live Server"**.

If using Python:
```bash
python backend/serve.py
# App will be accessible at http://127.0.0.1:4173
```

---

## 🧪 Testing Checklist
- [x] Open the home page: the archive is **empty** — no stories are shown until an author creates one.
- [x] Register a new author account, sign in, then open **+ Write a New Story**.
- [x] Type a title, drop in a cover image, and write with the toolbar (headings, quotes, lists).
- [x] Watch the status chip: Unsaved changes → Saving... → Saved just now (auto-save).
- [x] Add tags (press Enter) and pick a category in Story Settings.
- [x] Click **Preview** to see the reader view, then **Back to Editor**.
- [x] Click **Publish**, choose visibility/comments, and confirm — success screen appears.
- [x] **View Story** opens `blog.html`; the story is searchable on the home page.
- [x] From the dashboard, **Edit** the story, make changes, and try leaving with unsaved changes (Stay / Leave / Save and Leave).
- [x] Save a story as **Draft**, confirm it shows in Drafts Only and never on the public home page.
