
/* =========================================
   EVERUS — OUR DREAMS
   Supabase shared dreams
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  /* =====================================
     SUPABASE AUTHENTICATION
  ===================================== */

  const supabase = window.everUsSupabase;

  const dreamsGrid = document.getElementById("dreamsGrid");
  const dreamsEmpty = document.getElementById("dreamsEmpty");

  function showLoadingMessage(message) {
    if (!dreamsGrid) return;

    dreamsGrid.innerHTML = "";
    dreamsGrid.style.display = "none";

    if (dreamsEmpty) {
      dreamsEmpty.classList.add("show");

      const heading = dreamsEmpty.querySelector("h3");
      const paragraph = dreamsEmpty.querySelector("p");
      const button = dreamsEmpty.querySelector("button");

      if (heading) heading.textContent = message;
      if (paragraph) paragraph.textContent = "";
      if (button) button.style.display = "none";
    }
  }

  if (!supabase || !window.everUsAuthReady) {
    showLoadingMessage(
      "We couldn't connect to our shared dreams. Please refresh the page."
    );
    return;
  }

  const authSucceeded = await window.everUsAuthReady;

  if (!authSucceeded) {
    showLoadingMessage(
      "Your EverUs session could not be verified. Please sign in again."
    );
    return;
  }

  const currentUser = window.everUsCurrentUser;
  const coupleId = window.everUsCoupleId;

  if (!currentUser || !coupleId) {
    showLoadingMessage(
      "We couldn't load your shared dreams. Please refresh the page."
    );
    return;
  }

  /* =====================================
     ELEMENTS
  ===================================== */

  const totalDreams = document.getElementById("totalDreams");
  const completedDreams = document.getElementById("completedDreams");
  const activeDreams = document.getElementById("activeDreams");
  const upcomingDreams = document.getElementById("upcomingDreams");

  const dreamModal = document.getElementById("dreamModal");
  const dreamModalTitle = document.getElementById("dreamModalTitle");

  const dreamForm = document.getElementById("dreamForm");
  const dreamId = document.getElementById("dreamId");
  const dreamTitle = document.getElementById("dreamTitle");
  const dreamCategory = document.getElementById("dreamCategory");
  const dreamStatus = document.getElementById("dreamStatus");
  const dreamDescription = document.getElementById("dreamDescription");
  const dreamDate = document.getElementById("dreamDate");
  const dreamProgress = document.getElementById("dreamProgress");
  const dreamAddedBy = document.getElementById("dreamAddedBy");

  const openDreamModal = document.getElementById("openDreamModal");
  const emptyAddDream = document.getElementById("emptyAddDream");
  const closeDreamModal = document.getElementById("closeDreamModal");
  const closeDreamOverlay = document.getElementById("closeDreamOverlay");
  const cancelDream = document.getElementById("cancelDream");

  const dreamSearch = document.getElementById("dreamSearch");
  const dreamFilters = document.getElementById("dreamFilters");
  const dreamToast = document.getElementById("dreamToast");
  const saveDreamButton = document.getElementById("saveDream");

  const requiredElements = [
    dreamsGrid,
    dreamsEmpty,
    totalDreams,
    completedDreams,
    activeDreams,
    upcomingDreams,
    dreamModal,
    dreamModalTitle,
    dreamForm,
    dreamId,
    dreamTitle,
    dreamCategory,
    dreamStatus,
    dreamDescription,
    dreamDate,
    dreamProgress,
    dreamAddedBy,
    openDreamModal,
    closeDreamModal,
    closeDreamOverlay,
    cancelDream,
    dreamFilters
  ];

  if (requiredElements.some(element => !element)) {
    console.error(
      "EverUs Dreams: One or more required HTML elements are missing."
    );

    showLoadingMessage(
      "Some dream features could not load. Please refresh the page."
    );
    return;
  }

  /* =====================================
     STATE
  ===================================== */

  let dreams = [];
  let currentFilter = "all";
  let toastTimeout = null;
  let realtimeChannel = null;
  let isSaving = false;
  let isLoading = false;
  let isDeleting = false;

  /* =====================================
     HELPERS
  ===================================== */

  function createId() {
    if (
      window.crypto &&
      typeof window.crypto.randomUUID === "function"
    ) {
      return window.crypto.randomUUID();
    }

    return "dream-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 10);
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

  function getCategoryIcon(category) {
    const icons = {
      Travel: "✈",
      Home: "⌂",
      Love: "♡",
      Lifestyle: "✧",
      Career: "☆",
      Family: "♧",
      Experiences: "☀",
      Other: "✦"
    };

    return icons[category] || "✦";
  }

  function getCategoryName(category) {
    const names = {
      Travel: "Travel & Adventures",
      Home: "Our Home",
      Love: "Love & Relationship",
      Lifestyle: "Lifestyle",
      Career: "Career & Growth",
      Family: "Family",
      Experiences: "Things to Experience",
      Other: "Other Dreams"
    };

    return names[category] || category;
  }

  function getStatusName(status) {
    const names = {
      upcoming: "Upcoming",
      active: "In progress",
      completed: "Achieved"
    };

    return names[status] || "Upcoming";
  }

  function normaliseDream(row) {
    const content = row.content || {};

    const status = [
      "upcoming",
      "active",
      "completed"
    ].includes(content.status)
      ? content.status
      : "upcoming";

    let progress = Number(content.progress);

    if (!Number.isFinite(progress)) {
      progress = status === "completed" ? 100 : 0;
    }

    progress = Math.max(0, Math.min(100, Math.round(progress)));

    if (status === "completed") {
      progress = 100;
    }

    return {
      id: String(row.id),
      title: String(row.title || ""),
      category: String(content.category || "Other"),
      description: String(content.description || ""),
      status,
      date: String(content.date || ""),
      progress,
      addedBy: String(content.addedBy || "Both"),
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      createdBy: row.created_by
    };
  }

  function formatDate(dateString) {
    if (!dateString) return "";

    const parts = dateString.split("-");

    if (parts.length !== 3) return "";

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function showToast(message) {
    if (!dreamToast) return;

    clearTimeout(toastTimeout);

    dreamToast.textContent = message;
    dreamToast.classList.add("show");

    toastTimeout = setTimeout(() => {
      dreamToast.classList.remove("show");
    }, 2800);
  }

  function setSaving(saving) {
    isSaving = saving;

    if (saveDreamButton) {
      saveDreamButton.disabled = saving;

      saveDreamButton.textContent = saving
        ? "Saving..."
        : "Save our dream ♥";
    }
  }

  /* =====================================
     LOAD SHARED DREAMS
  ===================================== */

  async function loadDreams() {
    if (isLoading) return;

    isLoading = true;

    try {
      const { data, error } = await supabase
        .from("couple_content")
        .select(
          "id, couple_id, section, title, content, created_by, created_at, updated_at"
        )
        .eq("couple_id", coupleId)
        .eq("section", "dreams")
        .order("created_at", { ascending: false });

      if (error) throw error;

      dreams = (data || [])
        .map(normaliseDream)
        .filter(dream => dream.title.trim() !== "");

      renderDreams();

    } catch (error) {
      console.error("EverUs Dreams loading error:", error);

      showToast(
        "We couldn't load our dreams. Please try refreshing the page."
      );

    } finally {
      isLoading = false;
    }
  }

  /* =====================================
     MODAL
  ===================================== */

  function openModal(dream = null) {
    if (isSaving || isDeleting) return;

    dreamForm.reset();

    dreamId.value = "";
    dreamProgress.value = "0";
    dreamAddedBy.value = "Both";
    dreamStatus.value = "upcoming";

    if (dream) {
      dreamModalTitle.textContent = "Edit our dream";

      dreamId.value = dream.id;
      dreamTitle.value = dream.title;
      dreamCategory.value = dream.category;
      dreamStatus.value = dream.status;
      dreamDescription.value = dream.description;
      dreamDate.value = dream.date;
      dreamProgress.value = String(dream.progress);
      dreamAddedBy.value = dream.addedBy;

    } else {
      dreamModalTitle.textContent = "Add a dream";
    }

    dreamModal.classList.add("open");
    dreamModal.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    setTimeout(() => {
      dreamTitle.focus();
    }, 100);
  }

  function closeModal() {
    if (isSaving) return;

    dreamModal.classList.remove("open");
    dreamModal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

    dreamForm.reset();
    dreamId.value = "";
  }

  openDreamModal.addEventListener("click", () => openModal());

  emptyAddDream?.addEventListener("click", () => openModal());

  closeDreamModal.addEventListener("click", closeModal);

  closeDreamOverlay.addEventListener("click", closeModal);

  cancelDream.addEventListener("click", closeModal);

  document.addEventListener("keydown", event => {
    if (
      event.key === "Escape" &&
      dreamModal.classList.contains("open")
    ) {
      closeModal();
    }
  });

  /* =====================================
     FORM PROGRESS RULES
  ===================================== */

  dreamProgress.addEventListener("input", () => {
    let value = Number(dreamProgress.value);

    if (!Number.isFinite(value)) value = 0;

    value = Math.max(0, Math.min(100, value));

    if (dreamStatus.value === "completed") {
      dreamProgress.value = "100";
    }
  });

  dreamStatus.addEventListener("change", () => {
    if (dreamStatus.value === "completed") {
      dreamProgress.value = "100";

    } else if (Number(dreamProgress.value) >= 100) {
      dreamProgress.value = "99";
    }
  });

  /* =====================================
     ADD / UPDATE DREAM
  ===================================== */

  dreamForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving || isDeleting) return;

    const title = dreamTitle.value.trim();

    if (!title) {
      showToast("Please give your dream a title.");
      dreamTitle.focus();
      return;
    }

    let progress = Number(dreamProgress.value);

    if (!Number.isFinite(progress)) progress = 0;

    progress = Math.max(0, Math.min(100, Math.round(progress)));

    let status = dreamStatus.value;

    if (status === "completed") {
      progress = 100;

    } else if (progress === 100) {
      status = "completed";
      progress = 100;
    }

    const existingId = dreamId.value;

    const existingDream = existingId
      ? dreams.find(dream => dream.id === existingId)
      : null;

    if (existingId && !existingDream) {
      showToast("This dream could not be found. Please refresh.");
      return;
    }

    const content = {
      category: dreamCategory.value,
      description: dreamDescription.value.trim(),
      status,
      date: dreamDate.value,
      progress,
      addedBy: dreamAddedBy.value
    };

    const id = existingDream ? existingDream.id : createId();

    setSaving(true);

    try {
      if (existingDream) {
        const { error } = await supabase
          .from("couple_content")
          .update({
            title,
            content
          })
          .eq("id", id)
          .eq("couple_id", coupleId)
          .eq("section", "dreams");

        if (error) throw error;

        showToast("Our dream has been updated.");

      } else {
        const { error } = await supabase
          .from("couple_content")
          .insert({
            id,
            couple_id: coupleId,
            section: "dreams",
            title,
            content,
            created_by: currentUser.id
          });

        if (error) throw error;

        showToast("A new dream for our future has been added.");
      }

      closeModal();

      await loadDreams();

    } catch (error) {
      console.error("EverUs Dreams save error:", error);

      showToast(
        error.message || "We couldn't save this dream. Please try again."
      );

    } finally {
      setSaving(false);
    }
  });

  /* =====================================
     RENDER DREAM CARD
  ===================================== */

  function createDreamCard(dream) {
    const safeId = escapeHTML(dream.id);
    const safeTitle = escapeHTML(dream.title);

    const safeDescription = escapeHTML(
      dream.description ||
      "A beautiful dream we're looking forward to."
    );

    const categoryName = escapeHTML(
      getCategoryName(dream.category)
    );

    const categoryIcon = escapeHTML(
      getCategoryIcon(dream.category)
    );

    const statusName = escapeHTML(
      getStatusName(dream.status)
    );

    const dateText = formatDate(dream.date);

    const progress = Math.max(
      0,
      Math.min(100, Number(dream.progress) || 0)
    );

    const addedBy = escapeHTML(dream.addedBy);

    const dateMarkup = dateText
      ? `<span>♡ ${escapeHTML(dateText)}</span>`
      : "";

    return `
      <article class="dream-card" data-id="${safeId}">

        <div class="dream-card-top">

          <span class="dream-category">
            <span class="dream-category-icon">${categoryIcon}</span>
            ${categoryName}
          </span>

          <div class="dream-card-menu">

            <button
              type="button"
              class="dream-card-action edit"
              data-action="edit"
              data-id="${safeId}"
              aria-label="Edit ${safeTitle}"
              title="Edit dream"
            >
              ✎
            </button>

            <button
              type="button"
              class="dream-card-action delete"
              data-action="delete"
              data-id="${safeId}"
              aria-label="Delete ${safeTitle}"
              title="Delete dream"
            >
              ×
            </button>

          </div>

        </div>

        <h3>${safeTitle}</h3>

        <p class="dream-card-description">${safeDescription}</p>

        <div class="dream-card-progress">

          <div class="dream-progress-heading">
            <span>Our progress</span>
            <span>${progress}%</span>
          </div>

          <div
            class="dream-progress-track"
            role="progressbar"
            aria-label="Progress for ${safeTitle}"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="${progress}"
          >
            <div
              class="dream-progress-fill"
              style="width: ${progress}%"
            ></div>
          </div>

        </div>

        <div class="dream-card-footer">

          <span class="dream-status ${escapeHTML(dream.status)}">
            ♥ ${statusName}
          </span>

          <div class="dream-card-meta">
            ${dateMarkup}
            <span>♡ ${addedBy}</span>
          </div>

        </div>

      </article>
    `;
  }

  /* =====================================
     FILTERING AND SEARCH
  ===================================== */

  function getVisibleDreams() {
    const searchTerm = dreamSearch
      ? dreamSearch.value.trim().toLowerCase()
      : "";

    return dreams.filter(dream => {
      const matchesFilter =
        currentFilter === "all" ||
        dream.status === currentFilter;

      const searchableText = [
        dream.title,
        dream.category,
        dream.description,
        dream.addedBy
      ].join(" ").toLowerCase();

      const matchesSearch =
        !searchTerm || searchableText.includes(searchTerm);

      return matchesFilter && matchesSearch;
    });
  }

  /* =====================================
     STATISTICS
  ===================================== */

  function updateStatistics() {
    const total = dreams.length;

    const completed = dreams.filter(
      dream => dream.status === "completed"
    ).length;

    const active = dreams.filter(
      dream => dream.status === "active"
    ).length;

    const upcoming = dreams.filter(
      dream => dream.status === "upcoming"
    ).length;

    totalDreams.textContent = total;
    completedDreams.textContent = completed;
    activeDreams.textContent = active;
    upcomingDreams.textContent = upcoming;
  }

  /* =====================================
     EMPTY STATE
  ===================================== */

  function updateEmptyState(visibleDreams) {
    if (visibleDreams.length > 0) {
      dreamsEmpty.classList.remove("show");
      dreamsGrid.style.display = "grid";
      return;
    }

    dreamsGrid.style.display = "none";
    dreamsEmpty.classList.add("show");

    const heading = dreamsEmpty.querySelector("h3");
    const paragraph = dreamsEmpty.querySelector("p");
    const button = dreamsEmpty.querySelector("button");

    const hasDreams = dreams.length > 0;

    if (hasDreams) {
      heading.textContent = "No dreams found";

      paragraph.textContent =
        "We couldn't find any dreams matching your search or selected filter. Try changing your search.";

      if (button) button.style.display = "none";

    } else {
      heading.textContent = "Our dream story starts here";

      paragraph.textContent =
        "Every beautiful future begins with a little dream. Add the first thing you both wish to experience.";

      if (button) button.style.display = "inline-flex";
    }
  }

  /* =====================================
     RENDER EVERYTHING
  ===================================== */

  function renderDreams() {
    updateStatistics();

    const visibleDreams = getVisibleDreams();

    if (visibleDreams.length > 0) {
      dreamsGrid.innerHTML = visibleDreams
        .map(createDreamCard)
        .join("");

    } else {
      dreamsGrid.innerHTML = "";
    }

    updateEmptyState(visibleDreams);
  }

  /* =====================================
     FILTER BUTTONS
  ===================================== */

  dreamFilters.addEventListener("click", event => {
    const button = event.target.closest(".dream-filter");

    if (!button) return;

    currentFilter = button.dataset.filter || "all";

    dreamFilters.querySelectorAll(".dream-filter").forEach(filter => {
      filter.classList.toggle("active", filter === button);
    });

    renderDreams();
  });

  /* =====================================
     SEARCH
  ===================================== */

  dreamSearch?.addEventListener("input", renderDreams);

  /* =====================================
     EDIT AND DELETE ACTIONS
     Both partners can manage all dreams.
  ===================================== */

  dreamsGrid.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");

    if (!button || isSaving || isDeleting) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const dream = dreams.find(item => item.id === id);

    if (!dream) return;

    if (action === "edit") {
      openModal(dream);
      return;
    }

    if (action === "delete") {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${dream.title}" from your dream collection?`
      );

      if (!confirmed) return;

      isDeleting = true;
      button.disabled = true;

      try {
        const { data, error } = await supabase
          .from("couple_content")
          .delete()
          .eq("id", dream.id)
          .eq("couple_id", coupleId)
          .eq("section", "dreams")
          .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
          throw new Error(
            "The dream was not deleted. Please refresh and try again."
          );
        }

        showToast("Dream removed from our collection.");

        await loadDreams();

      } catch (error) {
        console.error("EverUs Dreams delete error:", error);

        showToast(
          error.message || "We couldn't delete this dream. Please try again."
        );

      } finally {
        isDeleting = false;
      }
    }
  });

  /* =====================================
     REAL-TIME SYNCHRONISATION
  ===================================== */

  function subscribeToDreamChanges() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
      .channel(`everus-dreams-${coupleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "couple_content",
          filter: `couple_id=eq.${coupleId}`
        },
        payload => {
          const changedRow = payload.new || payload.old;

          if (changedRow?.section === "dreams") {
            loadDreams();
          }
        }
      )
      .subscribe(status => {
        if (status === "CHANNEL_ERROR") {
          console.error(
            "EverUs Dreams real-time connection failed."
          );
        }
      });
  }

  /* =====================================
     INITIALISE
  ===================================== */

  showLoadingMessage("Loading our shared dreams...");

  await loadDreams();

  subscribeToDreamChanges();

  window.addEventListener("beforeunload", () => {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    clearTimeout(toastTimeout);
  });

  console.log("EverUs Dreams connected to Supabase successfully.");

});
