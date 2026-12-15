
/* =========================================
   EVERUS — OUR STORY
   Supabase shared timeline
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  const supabase = window.everUsSupabase;

  const elements = {
    timeline: document.getElementById("storyTimeline"),
    dynamicChapters: document.getElementById("storyDynamicChapters"),

    addButton: document.getElementById("storyAddButton"),
    editor: document.getElementById("storyEditor"),
    cancelButton: document.getElementById("storyCancelButton"),
    saveButton: document.getElementById("storySaveButton"),

    title: document.getElementById("storyChapterTitle"),
    date: document.getElementById("storyChapterDate"),
    body: document.getElementById("storyChapterBody"),
    tag: document.getElementById("storyChapterTag"),

    status: document.getElementById("storyEditorStatus")
  };

  function showTimelineMessage(message) {
    if (!elements.dynamicChapters) return;

    const messageElement = document.createElement("div");
    messageElement.className = "story-empty-state";
    messageElement.textContent = message;

    elements.dynamicChapters.replaceChildren(messageElement);
  }

  /* =========================================
     WAIT FOR AUTHENTICATION
  ========================================= */

  if (!supabase) {
    showTimelineMessage(
      "EverUs could not connect to its authentication service. Please refresh the page."
    );
    return;
  }

  if (!window.everUsAuthReady) {
    showTimelineMessage(
      "We couldn't verify your EverUs session. Please refresh the page."
    );
    return;
  }

  const authSucceeded = await window.everUsAuthReady;

  if (!authSucceeded) {
    showTimelineMessage(
      "Your EverUs session could not be verified. Please sign in again."
    );
    return;
  }

  const currentUser = window.everUsCurrentUser;
  const membership = window.everUsMembership;
  const coupleId = window.everUsCoupleId;

  if (!currentUser || !coupleId) {
    showTimelineMessage(
      "We couldn't load your shared story. Please refresh the page."
    );
    return;
  }

  const currentDisplayName =
    membership?.display_name ||
    membership?.name ||
    currentUser.user_metadata?.full_name ||
    currentUser.email?.split("@")[0] ||
    "Your partner";

  let storyChapters = [];
  let editingChapter = null;
  let realtimeChannel = null;
  let isSaving = false;

  /* =========================================
     HELPERS
  ========================================= */

  function isOwner(chapter) {
    return chapter.created_by === currentUser.id;
  }

  function showStatus(message, type = "") {
    if (!elements.status) return;

    elements.status.textContent = message;
    elements.status.className = "story-status";

    if (type) {
      elements.status.classList.add(type);
    }
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = text;
    }

    return element;
  }

  function formatStoryDate(dateValue) {
    if (!dateValue) return "A special moment";

    const date = new Date(`${dateValue}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(date).toUpperCase();
  }

  function formatCreator(chapter) {
    const author = chapter.content?.author;

    if (author) {
      return `Written by ${author}`;
    }

    return isOwner(chapter)
      ? "Written by you"
      : "Shared by your partner";
  }

  function setSaving(saving) {
    isSaving = saving;

    if (elements.saveButton) {
      elements.saveButton.disabled = saving;
      elements.saveButton.textContent = saving
        ? "Saving..."
        : editingChapter
          ? "Update chapter"
          : "Save chapter";
    }
  }

  /* =========================================
     EDITOR
  ========================================= */

  function openEditor(chapter = null) {
    if (!elements.editor) return;

    editingChapter = chapter;

    elements.editor.classList.add("is-open");

    elements.title.value = chapter?.title || "";
    elements.date.value = chapter?.content?.date || "";
    elements.body.value = chapter?.content?.body || "";
    elements.tag.value = chapter?.content?.tag || "";

    elements.saveButton.textContent = chapter
      ? "Update chapter"
      : "Save chapter";

    showStatus("");

    elements.title.focus();

    elements.editor.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }

  function closeEditor() {
    if (isSaving) return;

    editingChapter = null;

    elements.editor.classList.remove("is-open");
    elements.editor.reset();

    elements.saveButton.textContent = "Save chapter";

    showStatus("");
  }

  if (
    !elements.dynamicChapters ||
    !elements.addButton ||
    !elements.editor ||
    !elements.cancelButton ||
    !elements.saveButton ||
    !elements.title ||
    !elements.date ||
    !elements.body ||
    !elements.tag
  ) {
    console.error("EverUs story: One or more required page elements are missing.");

    showTimelineMessage(
      "Some story features could not load. Please check the page and refresh."
    );

    return;
  }

  elements.addButton.addEventListener("click", () => {
    openEditor();
  });

  elements.cancelButton.addEventListener("click", closeEditor);

  /* =========================================
     RENDER CHAPTER
  ========================================= */

  function renderChapter(chapter) {
    const item = createElement("article", "timeline-item");

    const marker = createElement(
      "div",
      "timeline-marker",
      "♥"
    );

    const card = createElement("div", "timeline-card");

    const date = createElement(
      "div",
      "timeline-date",
      formatStoryDate(chapter.content?.date)
    );

    const title = createElement("h3", "", chapter.title);

    const body = createElement(
      "p",
      "",
      chapter.content?.body || ""
    );

    const tag = createElement(
      "span",
      "timeline-tag",
      chapter.content?.tag || "A special chapter"
    );

    const owner = createElement(
      "small",
      "story-chapter-owner",
      formatCreator(chapter)
    );

    card.append(date, title, body, tag, owner);

    if (isOwner(chapter)) {
      const actions = createElement(
        "div",
        "story-chapter-actions"
      );

      const editButton = createElement(
        "button",
        "",
        "Edit chapter"
      );

      editButton.type = "button";

      editButton.addEventListener("click", () => {
        openEditor(chapter);
      });

      const deleteButton = createElement(
        "button",
        "story-delete-button",
        "Delete chapter"
      );

      deleteButton.type = "button";

      deleteButton.addEventListener("click", () => {
        deleteChapter(chapter);
      });

      actions.append(editButton, deleteButton);
      card.appendChild(actions);
    }

    item.append(marker, card);

    return item;
  }

  /* =========================================
     RENDER TIMELINE
  ========================================= */

  function renderTimeline() {
    elements.dynamicChapters.replaceChildren();

    if (storyChapters.length === 0) {
      showTimelineMessage(
        "Our next chapters are waiting to be written. Add a special moment to continue our story."
      );
      return;
    }

    const sortedChapters = [...storyChapters].sort((a, b) => {
      const dateA = a.content?.date || "";
      const dateB = b.content?.date || "";

      if (dateA !== dateB) {
        return dateA.localeCompare(dateB);
      }

      return new Date(a.created_at) - new Date(b.created_at);
    });

    sortedChapters.forEach((chapter) => {
      elements.dynamicChapters.appendChild(
        renderChapter(chapter)
      );
    });

    observeTimelineCards();
  }

  /* =========================================
     LOAD SHARED CHAPTERS
  ========================================= */

  async function loadChapters() {
    const { data, error } = await supabase
      .from("couple_content")
      .select(
        "id, couple_id, section, title, content, created_by, created_at, updated_at"
      )
      .eq("couple_id", coupleId)
      .eq("section", "story");

    if (error) {
      console.error("EverUs story loading error:", error);

      showTimelineMessage(
        "We couldn't load our story. Please refresh and try again."
      );

      return;
    }

    storyChapters = data || [];

    renderTimeline();
  }

  /* =========================================
     SAVE CHAPTER
  ========================================= */

  elements.editor.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isSaving) return;

    const title = elements.title.value.trim();
    const date = elements.date.value;
    const body = elements.body.value.trim();
    const tag = elements.tag.value.trim();

    if (!title || !date || !body) {
      showStatus(
        "Please complete the chapter title, date and story.",
        "error"
      );
      return;
    }

    if (editingChapter && !isOwner(editingChapter)) {
      showStatus(
        "You can only edit chapters you created.",
        "error"
      );
      return;
    }

    const chapterId = editingChapter?.id ||
      (window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `story-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

    const chapterContent = {
      date,
      body,
      tag,
      author: editingChapter?.content?.author || currentDisplayName
    };

    setSaving(true);
    showStatus("Saving your chapter...");

    try {
      if (editingChapter) {
        const { data, error } = await supabase
          .from("couple_content")
          .update({
            title,
            content: chapterContent
          })
          .eq("id", editingChapter.id)
          .eq("couple_id", coupleId)
          .eq("section", "story")
          .eq("created_by", currentUser.id)
          .select(
            "id, couple_id, section, title, content, created_by, created_at, updated_at"
          )
          .single();

        if (error) throw error;

        if (!data) {
          throw new Error(
            "The chapter could not be updated. Check your permissions."
          );
        }

        showStatus("Your chapter has been updated.", "success");

      } else {
        const { data, error } = await supabase
          .from("couple_content")
          .insert({
            id: chapterId,
            couple_id: coupleId,
            section: "story",
            title,
            content: chapterContent,
            created_by: currentUser.id
          })
          .select(
            "id, couple_id, section, title, content, created_by, created_at, updated_at"
          )
          .single();

        if (error) throw error;

        if (!data) {
          throw new Error("Your chapter could not be saved.");
        }

        showStatus("Your new chapter has been added.", "success");
      }

      closeEditor();
      await loadChapters();

    } catch (error) {
      console.error("EverUs story save error:", error);

      showStatus(
        error.message || "Something went wrong while saving your chapter.",
        "error"
      );

    } finally {
      setSaving(false);

      if (!elements.editor.classList.contains("is-open")) {
        editingChapter = null;
        elements.saveButton.textContent = "Save chapter";
      }
    }
  });

  /* =========================================
     DELETE CHAPTER
  ========================================= */

  async function deleteChapter(chapter) {
    if (!isOwner(chapter)) {
      alert("You can only delete chapters you created.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${chapter.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const { data, error } = await supabase
        .from("couple_content")
        .delete()
        .eq("id", chapter.id)
        .eq("couple_id", coupleId)
        .eq("section", "story")
        .eq("created_by", currentUser.id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "The chapter was not deleted. You may not have permission."
        );
      }

      await loadChapters();

    } catch (error) {
      console.error("EverUs story delete error:", error);

      alert(
        error.message || "We couldn't delete this chapter. Please try again."
      );
    }
  }

  /* =========================================
     REAL-TIME SYNCHRONISATION
  ========================================= */

  function subscribeToStoryChanges() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
      .channel(`everus-story-${coupleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "couple_content",
          filter: `couple_id=eq.${coupleId}`
        },
        (payload) => {
          const changedRow = payload.new || payload.old;

          if (changedRow?.section === "story") {
            loadChapters();
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error(
            "EverUs story real-time connection failed."
          );
        }
      });
  }

  /* =========================================
     ORIGINAL PAGE INTERACTIONS
  ========================================= */

  const exploreButton = document.querySelector(
    '.story-hero-button[href="#timeline"]'
  );

  const timeline = document.getElementById("timeline");

  if (exploreButton && timeline) {
    exploreButton.addEventListener("click", (event) => {
      event.preventDefault();

      timeline.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  }

  function observeTimelineCards() {
    const timelineCards = document.querySelectorAll(
      ".timeline-card:not(.story-visible)"
    );

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries, currentObserver) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("story-visible");
              currentObserver.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.15
        }
      );

      timelineCards.forEach((card) => {
        card.classList.add("story-reveal");
        observer.observe(card);
      });

    } else {
      timelineCards.forEach((card) => {
        card.classList.add("story-visible");
      });
    }
  }

  /* =========================================
     START
  ========================================= */

  observeTimelineCards();

  showTimelineMessage("Loading our shared story...");

  await loadChapters();

  subscribeToStoryChanges();

  window.addEventListener("beforeunload", () => {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }
  });

});
