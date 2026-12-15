
/* =========================================================
   EVERUS — LITTLE PROMISES
   Supabase shared couple storage
   ========================================================= */

(() => {
  "use strict";

  const SECTION = "agreements";

  let supabase = null;
  let currentUser = null;
  let membership = null;
  let coupleId = null;

  let promises = [];
  let currentFilter = "all";
  let currentSearch = "";
  let isSaving = false;
  let realtimeChannel = null;

  const $ = selector => document.querySelector(selector);

  const elements = {
    grid: $("#promisesGrid"),
    empty: $("#promisesEmpty"),

    total: $("#totalPromises"),
    kept: $("#keptPromises"),
    active: $("#activePromises"),

    search: $("#promiseSearch"),

    modal: $("#promiseModal"),
    modalTitle: $("#promiseModalTitle"),
    form: $("#promiseForm"),

    promiseId: $("#promiseId"),
    title: $("#promiseTitle"),
    description: $("#promiseDescription"),
    maker: $("#promiseMaker"),
    date: $("#promiseDate"),
    category: $("#promiseCategory"),

    detailsModal: $("#promiseDetailsModal"),
    detailsContent: $("#promiseDetailsContent"),

    saveButton: $(".save-promise-button")
  };

  /* -------------------------------------------------------
     UTILITIES
  ------------------------------------------------------- */

  function createId() {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }

    return "promise-" + Date.now() + "-" +
      Math.random().toString(36).slice(2);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };

      return entities[character];
    });
  }

  function todayString() {
    const now = new Date();

    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("-");
  }

  function formatDate(dateString) {
    if (!dateString) return "Date not recorded";

    const parts = dateString.split("-").map(Number);

    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return "Date not recorded";
    }

    const date = new Date(parts[0], parts[1] - 1, parts[2]);

    if (Number.isNaN(date.getTime())) {
      return "Date not recorded";
    }

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function getPromise(id) {
    return promises.find(promise => promise.id === id);
  }

  function setBodyScroll(locked) {
    document.body.style.overflow = locked ? "hidden" : "";
  }

  function showError(message, error) {
    console.error(message, error || "");

    alert(
      message + "\n\nPlease check your connection and try again."
    );
  }

  function setSaving(saving) {
    isSaving = saving;

    if (elements.saveButton) {
      elements.saveButton.disabled = saving;
      elements.saveButton.textContent = saving
        ? "Saving..."
        : "Save our promise";
    }
  }

  /* -------------------------------------------------------
     SUPABASE DATA MAPPING
  ------------------------------------------------------- */

  function mapDatabasePromise(row) {
    const content = row.content || {};

    return {
      id: row.id,
      title: row.title || content.title || "",
      description: content.description || "",
      maker: content.maker || "Both",
      date: content.date || "",
      category: content.category || "Other",
      status: content.status === "kept" ? "kept" : "active",
      createdAt: content.createdAt || row.created_at,
      updatedAt: content.updatedAt || row.updated_at,
      keptAt: content.keptAt || null,
      createdBy: row.created_by
    };
  }

  function makeDatabaseContent(promise) {
    return {
      description: promise.description,
      maker: promise.maker,
      date: promise.date,
      category: promise.category,
      status: promise.status,
      createdAt: promise.createdAt,
      updatedAt: promise.updatedAt,
      keptAt: promise.keptAt
    };
  }

  /* -------------------------------------------------------
     LOAD SHARED PROMISES
  ------------------------------------------------------- */

  async function loadPromises() {
    const { data, error } = await supabase
      .from("couple_content")
      .select("*")
      .eq("couple_id", coupleId)
      .eq("section", SECTION)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    promises = (data || []).map(mapDatabasePromise);

    renderPromises();
  }

  /* -------------------------------------------------------
     MODALS
  ------------------------------------------------------- */

  function openModal() {
    if (isSaving) return;

    elements.form.reset();

    elements.promiseId.value = "";
    elements.date.value = todayString();
    elements.modalTitle.textContent = "Make a little promise.";

    elements.modal.classList.add("active");
    elements.modal.setAttribute("aria-hidden", "false");

    setBodyScroll(true);

    setTimeout(() => elements.title.focus(), 100);
  }

  function closeModal() {
    if (isSaving) return;

    elements.modal.classList.remove("active");
    elements.modal.setAttribute("aria-hidden", "true");

    if (!elements.detailsModal.classList.contains("active")) {
      setBodyScroll(false);
    }
  }

  function openDetailsModal() {
    elements.detailsModal.classList.add("active");
    elements.detailsModal.setAttribute("aria-hidden", "false");

    setBodyScroll(true);
  }

  function closeDetailsModal() {
    elements.detailsModal.classList.remove("active");
    elements.detailsModal.setAttribute("aria-hidden", "true");

    if (!elements.modal.classList.contains("active")) {
      setBodyScroll(false);
    }
  }

  /* -------------------------------------------------------
     STATISTICS
  ------------------------------------------------------- */

  function renderStats() {
    const total = promises.length;
    const kept = promises.filter(item => item.status === "kept").length;
    const active = total - kept;

    elements.total.textContent = total;
    elements.kept.textContent = kept;
    elements.active.textContent = active;
  }

  /* -------------------------------------------------------
     PROMISE CARDS
  ------------------------------------------------------- */

  function createPromiseCard(promise) {
    const isKept = promise.status === "kept";

    return `
      <article class="promise-card" data-id="${escapeHTML(promise.id)}">

        <div class="promise-card-top">
          <span class="promise-card-category">
            ${escapeHTML(promise.category || "Other")}
          </span>

          <span class="promise-status ${isKept ? "kept" : ""}">
            ${isKept ? "Promise kept" : "In progress"}
          </span>
        </div>

        <h3>${escapeHTML(promise.title)}</h3>

        <p class="promise-card-description">
          ${escapeHTML(
            promise.description || "A little promise worth remembering."
          )}
        </p>

        <div class="promise-card-bottom">
          <span class="promise-maker">
            Made by ${escapeHTML(promise.maker)}
          </span>

          <span class="promise-card-date">
            ${escapeHTML(formatDate(promise.date))}
          </span>
        </div>

        <div class="promise-card-actions">

          <button type="button"
            data-action="details"
            data-id="${escapeHTML(promise.id)}">
            View promise
          </button>

          <button type="button"
            data-action="edit"
            data-id="${escapeHTML(promise.id)}">
            Edit
          </button>

          <button type="button"
            class="${isKept ? "" : "mark-kept"}"
            data-action="toggle"
            data-id="${escapeHTML(promise.id)}">
            ${isKept ? "Reopen" : "Mark as kept"}
          </button>

          <button type="button"
            class="delete-promise"
            data-action="delete"
            data-id="${escapeHTML(promise.id)}">
            Delete
          </button>

        </div>
      </article>
    `;
  }

  /* -------------------------------------------------------
     FILTERING AND SEARCH
  ------------------------------------------------------- */

  function getFilteredPromises() {
    return promises
      .filter(promise => {
        if (currentFilter === "active") {
          return promise.status !== "kept";
        }

        if (currentFilter === "kept") {
          return promise.status === "kept";
        }

        return true;
      })
      .filter(promise => {
        if (!currentSearch) return true;

        const searchableText = [
          promise.title,
          promise.description,
          promise.maker,
          promise.category
        ].join(" ").toLowerCase();

        return searchableText.includes(currentSearch);
      })
      .sort((a, b) => {
        return new Date(b.createdAt || b.date || 0) -
          new Date(a.createdAt || a.date || 0);
      });
  }

  function updateFilterButtons() {
    document.querySelectorAll(".promise-filter").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.filter === currentFilter
      );
    });
  }

  function renderPromises() {
    const filtered = getFilteredPromises();

    elements.grid.innerHTML = filtered
      .map(createPromiseCard)
      .join("");

    const shouldShowEmpty = filtered.length === 0;

    elements.empty.classList.toggle("show", shouldShowEmpty);

    if (shouldShowEmpty) {
      const hasPromises = promises.length > 0;

      const heading = elements.empty.querySelector("h3");
      const paragraph = elements.empty.querySelector("p");
      const button = elements.empty.querySelector("button");

      if (hasPromises) {
        heading.textContent = "No promises found.";
        paragraph.textContent =
          "Try another search or choose a different filter.";

        button.style.display = "none";
      } else {
        heading.textContent = "Our story starts with a promise.";
        paragraph.textContent =
          "We haven't saved any promises yet. Let's create the first one together.";

        button.style.display = "";
      }
    }

    renderStats();
  }

  /* -------------------------------------------------------
     ADD PROMISE
  ------------------------------------------------------- */

  async function addPromise(data) {
    const now = new Date().toISOString();

    const promise = {
      id: createId(),
      ...data,
      status: "active",
      createdAt: now,
      updatedAt: now,
      keptAt: null
    };

    const { error } = await supabase
      .from("couple_content")
      .insert({
        id: promise.id,
        couple_id: coupleId,
        section: SECTION,
        title: promise.title,
        content: makeDatabaseContent(promise),
        created_by: currentUser.id
      });

    if (error) throw error;

    currentFilter = "all";
    currentSearch = "";
    elements.search.value = "";

    updateFilterButtons();

    await loadPromises();

    closeModal();
  }

  /* -------------------------------------------------------
     EDIT PROMISE
  ------------------------------------------------------- */

  function editPromise(id) {
    const promise = getPromise(id);

    if (!promise) return;

    elements.promiseId.value = promise.id;
    elements.title.value = promise.title;
    elements.description.value = promise.description || "";
    elements.maker.value = promise.maker || "Both";
    elements.date.value = promise.date || todayString();
    elements.category.value = promise.category || "Other";

    elements.modalTitle.textContent = "Edit our promise.";

    elements.modal.classList.add("active");
    elements.modal.setAttribute("aria-hidden", "false");

    setBodyScroll(true);

    setTimeout(() => elements.title.focus(), 100);
  }

  async function updatePromise(id, data) {
    const existing = getPromise(id);

    if (!existing) return;

    const updated = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString()
    };

    const { error } = await supabase
      .from("couple_content")
      .update({
        title: updated.title,
        content: makeDatabaseContent(updated)
      })
      .eq("id", id)
      .eq("couple_id", coupleId)
      .eq("section", SECTION);

    if (error) throw error;

    await loadPromises();
    closeModal();
  }

  /* -------------------------------------------------------
     MARK AS KEPT / REOPEN
  ------------------------------------------------------- */

  async function togglePromiseStatus(id) {
    const promise = getPromise(id);

    if (!promise) return;

    const updated = {
      ...promise,
      status: promise.status === "kept" ? "active" : "kept",
      keptAt: promise.status === "kept"
        ? null
        : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const { error } = await supabase
      .from("couple_content")
      .update({
        content: makeDatabaseContent(updated)
      })
      .eq("id", id)
      .eq("couple_id", coupleId)
      .eq("section", SECTION);

    if (error) throw error;

    await loadPromises();

    if (elements.detailsModal.classList.contains("active")) {
      showPromiseDetails(id);
    }
  }

  /* -------------------------------------------------------
     DELETE PROMISE
  ------------------------------------------------------- */

  async function deletePromise(id) {
    const promise = getPromise(id);

    if (!promise) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${promise.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("couple_content")
      .delete()
      .eq("id", id)
      .eq("couple_id", coupleId)
      .eq("section", SECTION);

    if (error) throw error;

    closeDetailsModal();
    await loadPromises();
  }

  /* -------------------------------------------------------
     PROMISE DETAILS
  ------------------------------------------------------- */

  function showPromiseDetails(id) {
    const promise = getPromise(id);

    if (!promise) return;

    const isKept = promise.status === "kept";

    elements.detailsContent.innerHTML = `
      <span class="eyebrow">A PROMISE FROM THE HEART</span>

      <h2 id="promiseDetailsTitle" class="details-promise-title">
        ${escapeHTML(promise.title)}
      </h2>

      <p class="details-promise-description">
        ${escapeHTML(
          promise.description || "A little promise worth remembering."
        )}
      </p>

      <div class="details-promise-meta">

        <div class="details-meta-item">
          <span>Made by</span>
          <strong>${escapeHTML(promise.maker)}</strong>
        </div>

        <div class="details-meta-item">
          <span>Date made</span>
          <strong>${escapeHTML(formatDate(promise.date))}</strong>
        </div>

        <div class="details-meta-item">
          <span>Category</span>
          <strong>${escapeHTML(promise.category)}</strong>
        </div>

        <div class="details-meta-item">
          <span>Status</span>
          <strong>${isKept ? "Kept" : "In progress"}</strong>
        </div>

      </div>

      ${isKept && promise.keptAt ? `
        <p class="details-promise-description">
          This promise was marked as kept on
          ${escapeHTML(new Date(promise.keptAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric"
          }))}.
        </p>
      ` : ""}

      <div class="promise-card-actions">

        <button type="button"
          data-action="edit"
          data-id="${escapeHTML(promise.id)}">
          Edit promise
        </button>

        <button type="button"
          class="${isKept ? "" : "mark-kept"}"
          data-action="toggle"
          data-id="${escapeHTML(promise.id)}">
          ${isKept ? "Reopen promise" : "Mark as kept"}
        </button>

        <button type="button"
          class="delete-promise"
          data-action="delete"
          data-id="${escapeHTML(promise.id)}">
          Delete promise
        </button>

      </div>
    `;

    openDetailsModal();
  }

  /* -------------------------------------------------------
     FORM SUBMISSION
  ------------------------------------------------------- */

  async function handleFormSubmit(event) {
    event.preventDefault();

    if (isSaving) return;

    const data = {
      title: elements.title.value.trim(),
      description: elements.description.value.trim(),
      maker: elements.maker.value,
      date: elements.date.value,
      category: elements.category.value
    };

    if (!data.title) {
      elements.title.focus();
      return;
    }

    if (!data.date) {
      elements.date.focus();
      return;
    }

    setSaving(true);

    try {
      const id = elements.promiseId.value;

      if (id) {
        await updatePromise(id, data);
      } else {
        await addPromise(data);
      }
    } catch (error) {
      showError("We couldn't save this promise.", error);
    } finally {
      setSaving(false);
    }
  }

  /* -------------------------------------------------------
     EVENT LISTENERS
  ------------------------------------------------------- */

  function setupEvents() {
    $("#addPromiseButton").addEventListener("click", openModal);
    $("#firstPromiseButton").addEventListener("click", openModal);

    $("#closePromiseModal").addEventListener("click", closeModal);
    $("#cancelPromise").addEventListener("click", closeModal);
    $("#promiseModalBackdrop").addEventListener("click", closeModal);

    $("#closePromiseDetails").addEventListener("click", closeDetailsModal);
    $("#promiseDetailsBackdrop").addEventListener("click", closeDetailsModal);

    elements.form.addEventListener("submit", handleFormSubmit);

    elements.search.addEventListener("input", () => {
      currentSearch = elements.search.value.trim().toLowerCase();
      renderPromises();
    });

    document.querySelectorAll(".promise-filter").forEach(button => {
      button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;
        updateFilterButtons();
        renderPromises();
      });
    });

    document.addEventListener("click", async event => {
      const actionButton = event.target.closest("[data-action]");

      if (!actionButton) return;

      const action = actionButton.dataset.action;
      const id = actionButton.dataset.id;

      if (!id) return;

      try {
        if (action === "details") {
          showPromiseDetails(id);
        }

        if (action === "edit") {
          closeDetailsModal();
          editPromise(id);
        }

        if (action === "toggle") {
          actionButton.disabled = true;
          await togglePromiseStatus(id);
        }

        if (action === "delete") {
          actionButton.disabled = true;
          await deletePromise(id);
        }
      } catch (error) {
        showError("We couldn't complete that action.", error);
      } finally {
        actionButton.disabled = false;
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;

      if (elements.detailsModal.classList.contains("active")) {
        closeDetailsModal();
      } else if (elements.modal.classList.contains("active")) {
        closeModal();
      }
    });
  }

  /* -------------------------------------------------------
     REALTIME SHARING
  ------------------------------------------------------- */

  function setupRealtime() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
      .channel("everus-promises-" + coupleId)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "couple_content",
          filter: "couple_id=eq." + coupleId
        },
        payload => {
          const changedRow = payload.new || payload.old;

          if (changedRow && changedRow.section !== SECTION) {
            return;
          }

          loadPromises().catch(error => {
            console.error("Could not refresh shared promises:", error);
          });
        }
      )
      .subscribe();
  }

  /* -------------------------------------------------------
     INITIALISATION
  ------------------------------------------------------- */

  async function initialise() {
    if (
      !elements.grid ||
      !elements.form ||
      !elements.modal ||
      !elements.detailsModal
    ) {
      console.error("Little Promises: Required HTML elements are missing.");
      return;
    }

    try {
      if (!window.everUsSupabase) {
        throw new Error("Supabase client is not available.");
      }

      if (!window.everUsAuthReady) {
        throw new Error("EverUs authentication guard is not available.");
      }

      const authenticated = await window.everUsAuthReady;

      if (!authenticated) return;

      supabase = window.everUsSupabase;
      currentUser = window.everUsCurrentUser;
      membership = window.everUsMembership;
      coupleId = window.everUsCoupleId;

      if (!currentUser || !membership || !coupleId) {
        throw new Error("Your EverUs couple membership could not be loaded.");
      }

      setupEvents();

      await loadPromises();

      setupRealtime();

      console.log("EverUs Little Promises is connected to Supabase.");
    } catch (error) {
      console.error("Little Promises initialisation failed:", error);

      alert(
        "Little Promises couldn't connect to the shared database. " +
        "Please refresh the page and try again."
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise);
  } else {
    initialise();
  }

})();
