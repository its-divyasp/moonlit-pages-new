/**
 * ==============================================================================
 * MOONLIT PAGES — Write & Compose Studio (`create-blog.html`)
 * Rich editor, auto-save, cover uploads, preview, publish flow, AI assist.
 * Depends on: script.js (toast, auth, sanitizer), story-service.js (persistence)
 * ==============================================================================
 */

(function () {
  "use strict";

  // ---------- Session guard ----------
  const currentUser = getCurrentUser();
  if (!currentUser) {
    showMoonlitToast("Please sign in to open the writing studio.", "error");
    setTimeout(() => { window.location.href = "login.html"; }, 700);
    return;
  }

  // ---------- Shorthands ----------
  const $ = (id) => document.getElementById(id);
  const editor = $("ws-editor");
  if (!editor) return; // not on this page

  const titleInput = $("ws-title");
  const subtitleInput = $("ws-subtitle");
  const categorySelect = $("ws-category");
  const languageSelect = $("ws-language");
  const tagInput = $("ws-tag-input");
  const tagsList = $("ws-tags-list");
  const seoTitleInput = $("ws-seo-title");
  const seoDescInput = $("ws-seo-desc");
  const saveDot = $("ws-save-dot");
  const saveText = $("ws-save-text");

  const DEFAULT_COVER = "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=1200&auto=format&fit=crop";
  const AUTOSAVE_DELAY = 1200; // ms of inactivity before auto-save

  // ---------- State ----------
  const urlParams = new URLSearchParams(window.location.search);
  const editStoryId = urlParams.get("edit") || urlParams.get("id");
  let storyId = editStoryId || null;
  let tags = [];
  let coverImage = "";
  let dirty = false;
  let saving = false;
  let publishedStoryId = null;
  let autosaveTimer = null;
  let pendingNav = null; // { action: fn } while leave-guard modal shows

  // ---------- Status indicator ----------
  function setStatus(state, text) {
    saveDot.className = "ws-save-dot " + (state || "");
    saveText.textContent = text;
  }

  function markDirty() {
    dirty = true;
    if (!saving) setStatus("dirty", "Unsaved changes");
    scheduleAutosave();
  }

  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autoSave, AUTOSAVE_DELAY);
  }

  // ---------- Collect current story ----------
  function collect() {
    const html = editor.innerHTML.trim();
    const plain = htmlToPlainText(html);
    const words = StoryService.countWords(plain);
    return {
      id: storyId || undefined,
      authorId: currentUser.email,
      author: currentUser.name,
      title: titleInput.value.trim(),
      subtitle: subtitleInput.value.trim(),
      content: sanitizeStoryHTML(html),
      coverImage: coverImage || "",
      category: categorySelect.value || "",
      tags: tags.slice(),
      language: languageSelect.value,
      status: "Draft",
      wordCount: words,
      readingTime: StoryService.readingTime(words),
      seoTitle: seoTitleInput.value.trim() || titleInput.value.trim(),
      seoDescription: seoDescInput.value.trim() || subtitleInput.value.trim()
    };
  }

  function hasContent() {
    const c = collect();
    return c.title || c.subtitle || c.content || c.coverImage || c.category || tags.length > 0;
  }

  // ---------- Persistence ----------
  async function persist(extra = {}) {
    const payload = { ...collect(), ...extra };
    const saved = await StoryService.saveStory(payload);
    storyId = saved.id;
    dirty = false;
    return saved;
  }

  async function autoSave() {
    if (!dirty || saving) return;
    if (!hasContent()) { setStatus("", "New story"); return; }
    saving = true;
    setStatus("saving", "Saving...");
    try {
      await persist();
      setStatus("saved", "Saved just now");
    } catch (err) {
      console.error(err);
      setStatus("error", "Save failed");
      showMoonlitToast("We could not save your story. It is kept on screen — please try again.", "error");
    } finally {
      saving = false;
      if (dirty) scheduleAutosave();
    }
  }

  // ---------- Editor: input handling ----------
  editor.addEventListener("input", () => {
    markDirty();
    updateStats();
  });

  // Metadata fields also mark the story dirty (title, subtitle, category,
  // language, tags via addTag, cover via showCover/clearCover, SEO fields).
  [titleInput, subtitleInput, seoTitleInput, seoDescInput].forEach(el => {
    el.addEventListener("input", markDirty);
  });
  [categorySelect, languageSelect].forEach(el => {
    el.addEventListener("change", markDirty);
  });

  // Keep pasted text reasonably clean
  editor.addEventListener("paste", (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, text);
    markDirty();
    updateStats();
  });

  // Tab inserts indentation instead of leaving the editor
  editor.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      document.execCommand("insertText", false, "    ");
    }
  });

  function updateStats() {
    const plain = htmlToPlainText(editor.innerHTML);
    const words = StoryService.countWords(plain);
    $("ws-stat-words").textContent = words.toLocaleString() + " words";
    $("ws-stat-chars").textContent = plain.length.toLocaleString() + " characters";
    $("ws-stat-read").textContent = StoryService.readingTime(words);
  }

  // ---------- Toolbar ----------
  $("ws-toolbar").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    if (btn.id === "ws-ai-btn") { openAI(); return; }

    const cmd = btn.dataset.cmd;
    const block = btn.dataset.block;
    const action = btn.dataset.action;

    if (cmd) {
      document.execCommand(cmd, false, null);
    } else if (block === "pre") {
      formatCodeBlock();
    } else if (block) {
      document.execCommand("formatBlock", false, block);
    } else if (action === "link") {
      insertLink();
    } else if (action === "image") {
      insertImageByUrl();
    }
    editor.focus();
    markDirty();
    updateStats();
  });

  $("ws-block-select").addEventListener("change", (e) => {
    const val = e.target.value;
    if (val === "pre") formatCodeBlock();
    else document.execCommand("formatBlock", false, val);
    editor.focus();
    markDirty();
    updateStats();
  });

  // Active-state highlight while caret moves
  document.addEventListener("selectionchange", () => {
    if (document.activeElement !== editor) return;
    document.querySelectorAll(".ws-tool[data-cmd]").forEach(btn => {
      const cmd = btn.dataset.cmd;
      if (["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"].includes(cmd)) {
        try { btn.classList.toggle("active", document.queryCommandState(cmd)); } catch (_) {}
      }
    });
  });

  function formatCodeBlock() {
    const sel = window.getSelection();
    const text = sel ? sel.toString() : "";
    if (text) {
      document.execCommand("insertHTML", false, "<pre><code>" + escapeHTML(text) + "</code></pre><p><br></p>");
    } else {
      document.execCommand("insertHTML", false, "<pre><code>code here</code></pre><p><br></p>");
    }
  }

  function insertLink() {
    const url = prompt("Link URL (https://…):");
    if (!url) return;
    if (!/^(https?:\/\/|mailto:|#|\/)/i.test(url)) {
      showMoonlitToast("Please use a full URL starting with https://", "error");
      return;
    }
    document.execCommand("createLink", false, url);
  }

  function insertImageByUrl() {
    const url = prompt("Image URL (https://…):");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      showMoonlitToast("Please use a full image URL starting with https://", "error");
      return;
    }
    document.execCommand("insertHTML", false, "<img src=\"" + escapeHTML(url) + "\" alt=\"Story image\"><p><br></p>");
  }

  // ---------- Tags ----------
  function renderTags() {
    tagsList.innerHTML = tags.map((t, i) => `
      <span class="ws-tag">#${escapeHTML(t)}
        <button type="button" class="ws-tag-x" data-i="${i}" aria-label="Remove tag ${escapeHTML(t)}">×</button>
      </span>
    `).join("");
  }

  function addTag(raw) {
    const t = raw.trim().replace(/^#/, "").replace(/\s+/g, "-").slice(0, 24);
    if (!t) return;
    if (tags.length >= 8) { showMoonlitToast("Up to 8 tags per story.", "info"); return; }
    if (tags.some(x => x.toLowerCase() === t.toLowerCase())) return;
    tags.push(t);
    renderTags();
    markDirty();
  }

  tagInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput.value);
      tagInput.value = "";
    } else if (e.key === "Backspace" && !tagInput.value && tags.length) {
      tags.pop();
      renderTags();
      markDirty();
    }
  });

  tagsList.addEventListener("click", (e) => {
    const x = e.target.closest(".ws-tag-x");
    if (x) {
      tags.splice(parseInt(x.dataset.i, 10), 1);
      renderTags();
      markDirty();
    }
  });

  // ---------- Cover image ----------
  const coverDrop = $("ws-cover-drop");
  const coverFile = $("ws-cover-file");
  const coverPreview = $("ws-cover-preview");
  const coverImg = $("ws-cover-img");
  const coverError = $("ws-cover-error");

  function showCover(url) {
    coverImage = url;
    coverImg.src = url;
    coverPreview.hidden = false;
    $("ws-cover-empty").style.display = "none";
    coverDrop.classList.add("has-image");
  }

  function clearCover() {
    coverImage = "";
    coverImg.src = "";
    coverPreview.hidden = true;
    $("ws-cover-empty").style.display = "";
    coverDrop.classList.remove("has-image");
    coverFile.value = "";
  }

  async function handleCoverFile(file) {
    coverError.textContent = "";
    const check = StoryService.validateImageFile(file);
    if (!check.ok) { coverError.textContent = check.error; return; }
    try {
      const dataUrl = await StoryService.fileToDataUrl(file);
      showCover(dataUrl);
      markDirty();
      showMoonlitToast("Cover image added.", "success");
    } catch (err) {
      coverError.textContent = err.message || "We could not load that image.";
    }
  }

  coverDrop.addEventListener("click", (e) => {
    if (e.target.closest(".ws-chip-btn")) return;
    if (!coverImage) coverFile.click();
  });

  coverDrop.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !coverImage) {
      e.preventDefault();
      coverFile.click();
    }
  });

  coverFile.addEventListener("change", () => {
    if (coverFile.files[0]) handleCoverFile(coverFile.files[0]);
  });

  ["dragover", "dragenter"].forEach(ev =>
    coverDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      coverDrop.classList.add("dragover");
    })
  );

  ["dragleave", "drop"].forEach(ev =>
    coverDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      coverDrop.classList.remove("dragover");
    })
  );

  coverDrop.addEventListener("drop", (e) => {
    const file = e.dataTransfer && e.dataTransfer.files[0];
    if (file) handleCoverFile(file);
  });

  $("ws-cover-replace").addEventListener("click", () => coverFile.click());
  $("ws-cover-remove").addEventListener("click", () => { clearCover(); markDirty(); });

  // ---------- Settings collapse ----------
  $("ws-settings-toggle").addEventListener("click", () => {
    const body = $("ws-settings-body");
    const btn = $("ws-settings-toggle");
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    body.classList.toggle("collapsed", open);
  });

  // ---------- Preview ----------
  function buildPreview(story) {
    const avatar = (story.author || "A").charAt(0).toUpperCase();
    const metaBits = [
      `<span class="pv-author-name">${escapeHTML(story.author || "Anonymous")}</span>`,
      `<span>·</span>`,
      `<span>${StoryService.formatDate(new Date())}</span>`,
      `<span>·</span>`,
      `<span>${story.readingTime || "1 min read"}</span>`,
      story.language ? `<span>·</span><span>${escapeHTML(story.language)}</span>` : ""
    ].join(" ");

    const commentBlock = story.allowComments === false
      ? `<div class="pv-comments">Comments are turned off for this story.</div>`
      : `<div class="pv-comments">💬 Comments will appear here once the story is published.</div>`;

    $("ws-preview-article").innerHTML = `
      ${story.coverImage ? `<img class="pv-cover" src="${story.coverImage}" alt="Cover image for ${escapeHTML(story.title || "untitled story")}">` : ""}
      ${story.category ? `<span class="pv-category">${escapeHTML(story.category)}</span>` : ""}
      <h1 class="pv-title">${escapeHTML(story.title || "Untitled story")}</h1>
      ${story.subtitle ? `<p class="pv-subtitle">${escapeHTML(story.subtitle)}</p>` : ""}
      <div class="pv-meta">
        <span class="pv-avatar">${avatar}</span>
        ${metaBits}
      </div>
      <div class="pv-body">${story.content || "<p><em>(Nothing written yet.)</em></p>"}</div>
      ${tags.length ? `<div class="pv-tags">${tags.map(t => `<span class="pv-tag">#${escapeHTML(t)}</span>`).join("")}</div>` : ""}
      <div class="pv-engagement">
        <button type="button" class="btn btn-outline btn-sm">❤️ <span>0</span> Likes</button>
        <button type="button" class="btn btn-outline btn-sm">🔗 Share</button>
      </div>
      ${commentBlock}
    `;
  }

  function openPreview() {
    const story = collect();
    if (!hasContent()) {
      showMoonlitToast("Write a little something before previewing.", "info");
      return;
    }
    buildPreview(story);
    $("ws-preview-overlay").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closePreview() {
    $("ws-preview-overlay").hidden = true;
    document.body.style.overflow = "";
  }

  $("ws-btn-preview").addEventListener("click", openPreview);
  $("ws-btn-back-editor").addEventListener("click", closePreview);
  $("ws-btn-preview-publish").addEventListener("click", () => {
    closePreview();
    openPublishModal();
  });

  // ---------- Publish modal ----------
  function openPublishModal() {
    $("ws-publish-error").textContent = "";
    $("ws-schedule-error").textContent = "";
    $("ws-publish-overlay").hidden = false;
  }

  function closePublishModal() {
    $("ws-publish-overlay").hidden = true;
  }

  $("ws-btn-publish").addEventListener("click", () => {
    const story = collect();
    const validation = StoryService.validateForPublish(story);

    // Inline field errors
    $("ws-title-error").textContent = validation.errors.title || "";
    $("ws-content-error").textContent = validation.errors.content || "";
    $("ws-category-error").textContent = validation.errors.category || "";

    if (!validation.ok) {
      const first = Object.keys(validation.errors)[0];
      showMoonlitToast(validation.errors[first], "error");
      if (validation.errors.title) titleInput.focus();
      else if (validation.errors.content) editor.focus();
      else if (validation.errors.category) categorySelect.focus();
      return;
    }
    openPublishModal();
  });

  $("ws-publish-close").addEventListener("click", closePublishModal);
  $("ws-publish-cancel").addEventListener("click", closePublishModal);

  document.querySelectorAll('input[name="ws-timing"]').forEach(radio => {
    radio.addEventListener("change", () => {
      $("ws-schedule-row").hidden = radio.value !== "later" || !radio.checked;
      if (radio.value === "now" && radio.checked) $("ws-schedule-row").hidden = true;
    });
  });

  $("ws-publish-confirm").addEventListener("click", async () => {
    const visibility = document.querySelector('input[name="ws-visibility"]:checked').value;
    const allowComments = $("ws-allow-comments").checked;
    const timing = document.querySelector('input[name="ws-timing"]:checked').value;

    let scheduledAt = null;
    if (timing === "later") {
      const d = $("ws-schedule-date").value;
      const t = $("ws-schedule-time").value || "09:00";
      if (!d) {
        $("ws-schedule-error").textContent = "Pick a date to schedule your story.";
        return;
      }
      const when = new Date(d + "T" + t);
      if (isNaN(when) || when <= new Date()) {
        $("ws-schedule-error").textContent = "Choose a future date and time.";
        return;
      }
      scheduledAt = when.toISOString();
    }

    $("ws-publish-error").textContent = "";
    setStatus("saving", "Publishing...");
    try {
      const saved = await persist({
        status: scheduledAt ? "Scheduled" : "Published",
        visibility,
        allowComments,
        scheduledAt,
        publishedAt: scheduledAt ? null : new Date().toISOString()
      });
      publishedStoryId = saved.id;
      closePublishModal();
      showSuccess(saved);
    } catch (err) {
      console.error(err);
      setStatus("error", "Publish failed");
      $("ws-publish-error").textContent = "Something went wrong while publishing. Please try again.";
    }
  });

  // ---------- Success screen ----------
  function showSuccess(story) {
    $("ws-success-story-title").textContent = story.title || "Untitled story";
    $("ws-success-overlay").hidden = false;
    setStatus("saved", "Published");
    showMoonlitToast("Story published under the quiet moon! ✨", "success");
  }

  $("ws-btn-view-story").addEventListener("click", () => {
    window.location.href = "blog.html?id=" + encodeURIComponent(publishedStoryId);
  });

  // ---------- Save Draft ----------
  $("ws-btn-save-draft").addEventListener("click", async () => {
    if (!hasContent()) {
      showMoonlitToast("There is nothing to save yet — start writing first.", "info");
      return;
    }
    setStatus("saving", "Saving...");
    try {
      await persist({ status: "Draft" });
      setStatus("saved", "Draft saved just now");
      showMoonlitToast("Draft saved successfully. Find it anytime in your dashboard.", "success");
    } catch (err) {
      console.error(err);
      setStatus("error", "Save failed");
      showMoonlitToast("We could not save your draft. Please try again.", "error");
    }
  });

  // ---------- AI Assist (simulated, confirmation required) ----------
  const AI_ACTIONS = {
    improve: { label: "Improved writing", scope: "text" },
    grammar: { label: "Grammar fixes", scope: "text" },
    rewrite: { label: "Rewritten paragraph", scope: "text" },
    shorter: { label: "Shorter version", scope: "text" },
    detailed: { label: "Expanded version", scope: "text" },
    titles: { label: "Title ideas", scope: "titles" },
    description: { label: "Description", scope: "description" },
    tags: { label: "Tag ideas", scope: "tags" },
    seo: { label: "SEO description", scope: "description" }
  };

  let aiPending = null; // { kind, label, payload }

  function openAI() {
    $("ws-ai-result").hidden = true;
    $("ws-ai-error").textContent = "";
    const sel = window.getSelection();
    const selected = sel && document.activeElement === editor ? sel.toString().trim() : "";
    const hasSelection = selected.length > 0;
    $("ws-ai-hint").textContent = hasSelection
      ? "Working on your selected text. Nothing changes until you press Apply."
      : "Select text in the editor for targeted edits, or generate metadata below. Nothing changes until you press Apply.";
    $("ws-ai-overlay").hidden = false;
  }

  function closeAI() {
    $("ws-ai-overlay").hidden = true;
    aiPending = null;
    $("ws-ai-result").hidden = true;
  }

  $("ws-ai-close").addEventListener("click", closeAI);

  $("ws-ai-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".ws-ai-action");
    if (!btn) return;
    const key = btn.dataset.ai;
    const def = AI_ACTIONS[key];
    if (!def) return;

    const sel = window.getSelection();
    const selected = sel && document.activeElement === editor ? sel.toString().trim() : "";
    const sourceText = selected || htmlToPlainText(editor.innerHTML);
    const story = collect();

    try {
      let payload;
      switch (key) {
        case "titles": payload = suggestTitles(story); break;
        case "description": payload = suggestDescription(story); break;
        case "tags": payload = suggestTags(story); break;
        case "seo": payload = suggestDescription(story, true); break;
        default:
          if (!sourceText) {
            $("ws-ai-error").textContent = "Write or select some text first, then run this action.";
            return;
          }
          payload = transformText(key, sourceText);
      }
      aiPending = { kind: key, label: def.label, scope: def.scope, payload, selected };
      $("ws-ai-result-label").textContent = def.label;
      $("ws-ai-text").textContent = payload;
      $("ws-ai-result").hidden = false;
      $("ws-ai-error").textContent = "";
    } catch (err) {
      $("ws-ai-error").textContent = "The assistant hit a snag. Please try again.";
    }
  });

  $("ws-ai-reject").addEventListener("click", () => {
    aiPending = null;
    $("ws-ai-result").hidden = true;
  });

  $("ws-ai-accept").addEventListener("click", () => {
    if (!aiPending) return;
    const { kind, payload, selected, scope } = aiPending;

    if (kind === "titles") {
      titleInput.value = payload.split("\n")[0].replace(/^\d+[\.\)]\s*/, "");
      showMoonlitToast("Title applied — pick another any time.", "success");
    } else if (kind === "tags") {
      payload.split(/[,\n]/).map(t => t.trim().replace(/^#/, "")).filter(Boolean).slice(0, 8).forEach(addTag);
      showMoonlitToast("Tags added — remove any that don't fit.", "success");
    } else if (scope === "description") {
      subtitleInput.value = payload;
      showMoonlitToast("Description updated.", "success");
    } else if (selected) {
      // Replace just the selected range in the editor
      editor.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        document.execCommand("insertText", false, payload);
      }
      showMoonlitToast("Selected text replaced.", "success");
    } else {
      editor.innerHTML = "<p>" + escapeHTML(payload).split(/\n{2,}/).join("</p><p>") + "</p>";
      showMoonlitToast("Full draft replaced with the suggestion.", "success");
    }

    markDirty();
    updateStats();
    closeAI();
  });

  // Local heuristics — placeholder intelligence until a real API is connected.
  function trimSentences(text, n) {
    return text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).slice(0, n).join(" ");
  }

  function transformText(kind, text) {
    const short = trimSentences(text, 2);
    switch (kind) {
      case "grammar": return text.replace(/\s+([,.;!?])/g, "$1").replace(/\bi\b/g, "I").replace(/(^|[.!?]\s+)([a-z])/g, (m, p, c) => p + c.toUpperCase());
      case "shorter": return trimSentences(text, Math.max(1, Math.ceil((text.match(/[.!?]/g) || [1]).length / 2)));
      case "detailed": return text + "\n\n" + trimSentences(text, 2) + " Beyond the surface, the details carry the weight: the small gestures, the pauses between words, the quiet turn where meaning settles in.";
      case "rewrite": return short.split(". ").reverse().join(". ") + ".";
      case "improve":
      default: return trimSentences(text, 3).replace(/\b(very|really|just|actually)\s+/gi, "");
    }
  }

  function keywords(text, n) {
    const stop = new Set("the a an and or but of to in on for with at by from as is are was were be been it its this that these those i you he she we they not no yes so if then than about into over under out up down".split(" "));
    const freq = {};
    (text.toLowerCase().match(/[a-z\u00C0-\u024F']{4,}/g) || []).forEach(w => {
      if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]);
  }

  function suggestTitles(story) {
    const ks = keywords(htmlToPlainText(story.content), 4);
    const base = story.title || "Untitled";
    return [
      `1) ${base}: A ${story.category || "Quiet"} Meditation`,
      `2) What ${ks[0] || "the Night"} Teaches Us About ${ks[1] || "Beginnings"}`,
      `3) The ${ks[0] ? ks[0][0].toUpperCase() + ks[0].slice(1) : "Quiet"} Hour`,
      `4) ${base} — and What Came After`,
      `5) Notes on ${ks[0] ? ks[0][0].toUpperCase() + ks[0].slice(1) : "Stillness"}`
    ].join("\n");
  }

  function suggestDescription(story, seo) {
    const plain = htmlToPlainText(story.content);
    const ks = keywords(plain, 3);
    const core = trimSentences(plain, 2) || "A quiet piece straight from the archive.";
    const tail = seo ? ` Covering ${ks.join(", ") || "the night"} for searchers and dreamers alike.` : "";
    return (core + tail).slice(0, seo ? 155 : 220).trim();
  }

  function suggestTags(story) {
    const ks = keywords(htmlToPlainText(story.content), 8);
    const list = [...new Set([...(story.category ? [story.category.toLowerCase()] : []), ...ks])].slice(0, 6);
    return list.map(t => "#" + t).join(", ");
  }

  // ---------- Leave protection ----------
  function queueLeave(fn) {
    pendingNav = fn;
    $("ws-leave-overlay").hidden = false;
  }

  function resolveLeave() {
    pendingNav = null;
    $("ws-leave-overlay").hidden = true;
  }

  $("ws-back-btn").addEventListener("click", (e) => {
    if (dirty) {
      e.preventDefault();
      queueLeave(() => { window.location.href = "dashboard.html"; });
    }
  });

  $("ws-leave-stay").addEventListener("click", resolveLeave);

  $("ws-leave-leave").addEventListener("click", () => {
    const fn = pendingNav;
    dirty = false;
    resolveLeave();
    if (fn) fn(); else window.location.href = "dashboard.html";
  });

  $("ws-leave-save").addEventListener("click", async () => {
    const fn = pendingNav;
    try {
      await persist({ status: "Draft" });
      dirty = false;
      resolveLeave();
      if (fn) fn(); else window.location.href = "dashboard.html";
    } catch (err) {
      resolveLeave();
      showMoonlitToast("Could not save before leaving — your changes are still on screen.", "error");
    }
  });

  $("ws-leave-close").addEventListener("click", resolveLeave);

  window.addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
      return "";
    }
  });

  // ---------- Escape closes topmost overlay ----------
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("ws-ai-overlay").hidden) closeAI();
    else if (!$("ws-publish-overlay").hidden) closePublishModal();
    else if (!$("ws-preview-overlay").hidden) closePreview();
    else if (!$("ws-leave-overlay").hidden) resolveLeave();
  });

  // ---------- Init: load existing story or fresh ----------
  (async function init() {
    $("ws-author-avatar").textContent = currentUser.name.charAt(0).toUpperCase();
    $("ws-author-avatar").title = currentUser.name;

    if (storyId) {
      const existing = await StoryService.getStory(storyId);
      if (existing) {
        titleInput.value = existing.title || "";
        subtitleInput.value = existing.subtitle || "";
        categorySelect.value = existing.category || "";
        languageSelect.value = existing.language || "English";
        tags = Array.isArray(existing.tags) ? existing.tags.slice() : [];
        renderTags();
        seoTitleInput.value = existing.seoTitle || "";
        seoDescInput.value = existing.seoDescription || "";
        coverImage = existing.coverImage || "";
        if (coverImage) showCover(coverImage);
        editor.innerHTML = existing.content || "";
        updateStats();
        if (existing.status === "Published") {
          setStatus("saved", "Published · editing live story");
        } else {
          setStatus("saved", "Draft loaded");
        }
        document.title = "Edit Story — Moonlit Pages";
        return;
      }
    }
    editor.innerHTML = "";
    setStatus("", "New story");
    updateStats();
    titleInput.focus();
  })();
})();
