/**
 * ==============================================================================
 * MOONLIT PAGES — Story Service Layer
 * A clean frontend persistence layer for stories. Today it uses localStorage;
 * swap the four `StoryService` CRUD functions for real API calls later without
 * touching the UI code.
 * ==============================================================================
 */

const StoryService = (() => {
  const STORY_KEY = "moonlit_posts";
  const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB cover image cap

  function readAll() {
    try {
      const raw = localStorage.getItem(STORY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      console.warn("Story data was corrupted; starting fresh.", err);
      return [];
    }
  }

  function writeAll(stories) {
    localStorage.setItem(STORY_KEY, JSON.stringify(stories));
  }

  function uid() {
    return "story-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function countWords(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean ? clean.split(" ").length : 0;
  }

  function readingTime(words) {
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  }

  function formatDate(date) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function compat(story) {
    // Fields consumed by the existing pages (home, dashboard, reader).
    return {
      ...story,
      description: story.subtitle || "",
      date: story.publishedAt ? formatDate(new Date(story.publishedAt)) : formatDate(new Date(story.createdAt || Date.now())),
      readTime: story.readingTime || readingTime(countWords(String(story.content || "").replace(/<[^>]*>/g, " ")))
    };
  }

  return {
    MAX_IMAGE_BYTES,

    async fetchStories() {
      return readAll();
    },

    async getStory(id) {
      return readAll().find(s => s.id === id) || null;
    },

    /**
     * Create or update a story. `data` fields mirror the data model in the
     * design doc; missing fields get sensible defaults.
     */
    async saveStory(data) {
      const stories = readAll();
      const now = new Date().toISOString();

      if (data.id) {
        const idx = stories.findIndex(s => s.id === data.id);
        if (idx === -1) throw new Error("Story not found.");
        const updated = {
          ...stories[idx],
          ...data,
          updatedAt: now
        };
        stories[idx] = updated;
        writeAll(stories);
        return updated;
      }

      const story = {
        id: uid(),
        authorId: data.authorId || null,
        author: data.author || "Anonymous",
        title: data.title || "",
        subtitle: data.subtitle || "",
        content: data.content || "",
        coverImage: data.coverImage || "",
        category: data.category || "",
        tags: Array.isArray(data.tags) ? data.tags : [],
        language: data.language || "English",
        status: data.status || "Draft",
        visibility: data.visibility || "public",
        allowComments: data.allowComments !== false,
        createdAt: now,
        updatedAt: now,
        publishedAt: data.publishedAt || null,
        scheduledAt: data.scheduledAt || null,
        wordCount: data.wordCount || 0,
        readingTime: data.readingTime || "",
        seoTitle: data.seoTitle || "",
        seoDescription: data.seoDescription || "",
        likes: 0
      };
      stories.unshift(story);
      writeAll(stories);
      return story;
    },

    async deleteStory(id) {
      writeAll(readAll().filter(s => s.id !== id));
    },

    /**
     * Validate a story before it can be published.
     * Returns { ok, errors: { field: message } }.
     */
    validateForPublish(story) {
      const errors = {};
      if (!story.title || !story.title.trim()) {
        errors.title = "A title is required before publishing.";
      }
      const plain = String(story.content || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      if (!plain) {
        errors.content = "Your story needs some words before it can be published.";
      }
      if (!story.category) {
        errors.category = "Choose a category so readers can find your story.";
      }
      return { ok: Object.keys(errors).length === 0, errors };
    },

    /**
     * Validate an uploaded cover image. Returns { ok, error?, dataUrl? }.
     */
    validateImageFile(file) {
      const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
      if (!file) return { ok: false, error: "No file selected." };
      if (!TYPES.includes(file.type)) {
        return { ok: false, error: "That format is not supported. Use JPG, PNG, WebP, GIF, or AVIF." };
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return { ok: false, error: "That image is too large. Please choose one under 3 MB." };
      }
      return { ok: true };
    },

    fileToDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("We could not read that image. Please try another file."));
        reader.readAsDataURL(file);
      });
    },

    countWords,
    readingTime,
    formatDate,
    compat
  };
})();
