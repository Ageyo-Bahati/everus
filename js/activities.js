
/* =========================================
   EVERUS — DAILY ACTIVITIES
   Simon & Leslie
   Supabase Shared Version
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    const SECTION = "activities";
    const supabase = window.everUsSupabase;

    const $ = (id) => document.getElementById(id);

    const elements = {
        total: $("totalActivities"),
        completed: $("completedActivities"),
        upcoming: $("upcomingActivities"),
        active: $("activeActivities"),

        categories: $("activityCategories"),
        list: $("activitiesList"),
        empty: $("activitiesEmpty"),

        search: $("activitySearch"),
        filters: $("activityFilters"),

        modal: $("activityModal"),
        modalTitle: $("activityModalTitle"),
        form: $("activityForm"),

        id: $("activityId"),
        title: $("activityTitle"),
        category: $("activityCategory"),
        description: $("activityDescription"),
        date: $("activityDate"),
        status: $("activityStatus"),
        addedBy: $("activityAddedBy"),

        openModal: $("openActivityModal"),
        emptyAdd: $("emptyAddActivity"),
        closeModal: $("closeActivityModal"),
        closeOverlay: $("closeActivityOverlay"),
        cancel: $("cancelActivity"),

        toast: $("activityToast")
    };

    let activities = [];
    let currentFilter = "all";
    let currentCategory = "all";
    let toastTimeout = null;
    let isLoading = false;
    let isSaving = false;
    let isDeleting = false;
    let refreshQueued = false;
    let currentUser = null;
    let coupleId = null;
    let realtimeChannel = null;

    /* =====================================
       INITIALIZATION
    ===================================== */

    try {
        if (!supabase) {
            throw new Error("Supabase is not configured.");
        }

        const authenticated = await window.everUsAuthReady;

        if (!authenticated) return;

        currentUser = window.everUsCurrentUser;
        coupleId = window.everUsCoupleId;

        if (!currentUser || !coupleId) {
            throw new Error("Your EverUs membership could not be verified.");
        }

        const memberName =
            window.everUsMembership?.display_name || "";

        if (memberName && ["Simon", "Leslie"].includes(memberName)) {
            elements.addedBy.value = memberName;
        }

        registerEventListeners();

        await loadActivities();
        subscribeToActivities();

    } catch (error) {
        console.error("Daily Activities initialization error:", error);
        showToast("Unable to load Daily Activities. Please refresh.");
    }

    /* =====================================
       HELPERS
    ===================================== */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return replacements[character];
        });
    }

    function createId() {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID();
        }

        return Date.now().toString(36) +
            Math.random().toString(36).slice(2);
    }

    function formatDate(dateString) {
        if (!dateString) return "No date set";

        const date = new Date(dateString + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return "No date set";
        }

        return date.toLocaleDateString("en-KE", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function showToast(message) {
        if (!elements.toast) return;

        elements.toast.textContent = message;
        elements.toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            elements.toast.classList.remove("show");
        }, 2800);
    }

    function getErrorMessage(error) {
        return error?.message || "Something went wrong. Please try again.";
    }

    function getStatusLabel(status) {
        const labels = {
            upcoming: "Upcoming",
            active: "In Progress",
            completed: "Completed"
        };

        return labels[status] || status;
    }

    function getMemberName() {
        const name = window.everUsMembership?.display_name;

        return ["Simon", "Leslie"].includes(name)
            ? name
            : "Both";
    }

    function showLoading() {
        elements.empty.style.display = "block";
        elements.empty.querySelector("h3").textContent =
            "Loading our activities...";
        elements.empty.querySelector("p").textContent =
            "Gathering our shared little plans.";
        elements.empty.querySelector("button").style.display = "none";
        elements.list.innerHTML = "";
    }

    /* =====================================
       SUPABASE DATA
    ===================================== */

    function mapDatabaseActivity(row) {
        const content = row.content || {};

        return {
            id: row.id,
            title: row.title || "",
            category: content.category || "Other",
            description: content.description || "",
            date: content.date || "",
            status: content.status || "upcoming",
            addedBy: content.addedBy || "Both",
            createdAt: row.created_at
                ? new Date(row.created_at).getTime()
                : 0,
            updatedAt: row.updated_at
                ? new Date(row.updated_at).getTime()
                : 0,
            createdBy: row.created_by
        };
    }

    async function loadActivities() {
        if (isLoading) {
            refreshQueued = true;
            return;
        }

        isLoading = true;

        try {
            const { data, error } = await supabase
                .from("couple_content")
                .select(
                    "id, couple_id, section, title, content, created_by, created_at, updated_at"
                )
                .eq("couple_id", coupleId)
                .eq("section", SECTION)
                .order("created_at", { ascending: false });

            if (error) throw error;

            activities = (data || []).map(mapDatabaseActivity);

            updateStatistics();
            renderActivities();

        } catch (error) {
            console.error("Could not load activities:", error);
            showToast("Could not load shared activities: " + getErrorMessage(error));

            elements.empty.style.display = "block";
            elements.empty.querySelector("h3").textContent =
                "We couldn't load our activities";
            elements.empty.querySelector("p").textContent =
                "Please check your connection and refresh the page.";
            elements.empty.querySelector("button").style.display = "none";

        } finally {
            isLoading = false;

            if (refreshQueued) {
                refreshQueued = false;
                await loadActivities();
            }
        }
    }

    function subscribeToActivities() {
        if (realtimeChannel) {
            supabase.removeChannel(realtimeChannel);
        }

        realtimeChannel = supabase
            .channel("everus-activities-" + coupleId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "couple_content",
                    filter: "couple_id=eq." + coupleId
                },
                payload => {
                    const changedRow =
                        payload.new && Object.keys(payload.new).length
                            ? payload.new
                            : payload.old;

                    if (changedRow?.section === SECTION) {
                        loadActivities();
                    }
                }
            )
            .subscribe(status => {
                if (status === "CHANNEL_ERROR") {
                    console.error("Activities realtime connection failed.");
                }
            });
    }

    /* =====================================
       STATISTICS
    ===================================== */

    function updateStatistics() {
        elements.total.textContent = activities.length;

        elements.completed.textContent = activities.filter(
            item => item.status === "completed"
        ).length;

        elements.active.textContent = activities.filter(
            item => item.status === "active"
        ).length;

        elements.upcoming.textContent = activities.filter(
            item => item.status === "upcoming"
        ).length;
    }

    /* =====================================
       FILTERING
    ===================================== */

    function getFilteredActivities() {
        const searchTerm = elements.search.value.trim().toLowerCase();

        return activities
            .filter(item => {
                const matchesFilter =
                    currentFilter === "all" ||
                    item.status === currentFilter;

                const matchesCategory =
                    currentCategory === "all" ||
                    item.category === currentCategory;

                const searchableText = [
                    item.title,
                    item.description,
                    item.category,
                    item.addedBy
                ].join(" ").toLowerCase();

                return matchesFilter &&
                    matchesCategory &&
                    searchableText.includes(searchTerm);
            })
            .sort((a, b) => {
                if (!a.date && !b.date) {
                    return b.createdAt - a.createdAt;
                }

                if (!a.date) return 1;
                if (!b.date) return -1;

                return a.date.localeCompare(b.date);
            });
    }

    /* =====================================
       RENDER ACTIVITIES
    ===================================== */

    function renderActivities() {
        const filtered = getFilteredActivities();

        elements.list.innerHTML = "";

        elements.empty.style.display =
            filtered.length === 0 ? "block" : "none";

        if (filtered.length === 0) {
            const hasActivities = activities.length > 0;

            elements.empty.querySelector("h3").textContent =
                hasActivities
                    ? "No matching activities"
                    : "Our little list is waiting";

            elements.empty.querySelector("p").textContent =
                hasActivities
                    ? "Try another search or filter to find your activities."
                    : "We haven't added any activities yet. Let's start filling our days with beautiful moments.";

            elements.empty.querySelector("button").style.display =
                hasActivities ? "none" : "inline-flex";

            return;
        }

        elements.empty.querySelector("button").style.display =
            "inline-flex";

        filtered.forEach(item => {
            elements.list.appendChild(createActivityCard(item));
        });
    }

    function createActivityCard(item) {
        const card = document.createElement("article");

        card.className =
            "activity-card" +
            (item.status === "completed" ? " completed" : "");

        const check = document.createElement("button");

        check.type = "button";
        check.className =
            "activity-check" +
            (item.status === "completed" ? " completed" : "");

        check.setAttribute(
            "aria-label",
            item.status === "completed"
                ? "Mark activity as not completed"
                : "Mark activity as completed"
        );

        check.textContent =
            item.status === "completed" ? "✓" : "";

        check.addEventListener("click", () => {
            toggleCompletion(item.id);
        });

        const content = document.createElement("div");
        content.className = "activity-card-content";

        const heading = document.createElement("h3");
        heading.textContent = item.title;

        const description = document.createElement("p");
        description.textContent =
            item.description || "A little moment for the two of us.";

        const meta = document.createElement("div");
        meta.className = "activity-card-meta";

        const category = document.createElement("span");
        category.className = "activity-tag";
        category.textContent = item.category;

        const date = document.createElement("span");
        date.className = "activity-date";
        date.textContent = formatDate(item.date);

        const author = document.createElement("span");
        author.className = "activity-date";
        author.textContent = "Added by " + item.addedBy;

        const status = document.createElement("span");
        status.className = "activity-date";
        status.textContent = getStatusLabel(item.status);

        meta.append(category, date, author, status);
        content.append(heading, description, meta);

        const actions = document.createElement("div");
        actions.className = "activity-card-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "activity-icon-btn";
        editButton.textContent = "✎";
        editButton.setAttribute("aria-label", "Edit activity");

        editButton.addEventListener("click", () => {
            openEditModal(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "activity-icon-btn";
        deleteButton.textContent = "×";
        deleteButton.setAttribute("aria-label", "Delete activity");

        deleteButton.addEventListener("click", () => {
            deleteActivity(item.id);
        });

        actions.append(editButton, deleteButton);
        card.append(check, content, actions);

        return card;
    }

    /* =====================================
       MODAL
    ===================================== */

    function openAddModal(category = "") {
        if (isSaving) return;

        elements.form.reset();

        elements.id.value = "";
        elements.modalTitle.textContent = "Add an Activity";
        elements.status.value = "upcoming";
        elements.addedBy.value = getMemberName();
        elements.date.value = "";

        if (category) {
            elements.category.value = category;
        }

        elements.modal.classList.add("open");
        document.body.style.overflow = "hidden";

        setTimeout(() => elements.title.focus(), 100);
    }

    function closeActivityModal(force = false) {
        if (isSaving && !force) return;

        elements.modal.classList.remove("open");
        document.body.style.overflow = "";
        elements.form.reset();
        elements.id.value = "";
    }

    function openEditModal(id) {
        if (isSaving) return;

        const item = activities.find(activity => activity.id === id);

        if (!item) return;

        elements.id.value = item.id;
        elements.title.value = item.title;
        elements.category.value = item.category;
        elements.description.value = item.description || "";
        elements.date.value = item.date || "";
        elements.status.value = item.status;
        elements.addedBy.value = item.addedBy;

        elements.modalTitle.textContent = "Edit Activity";
        elements.modal.classList.add("open");
        document.body.style.overflow = "hidden";

        setTimeout(() => elements.title.focus(), 100);
    }

    /* =====================================
       SAVE ACTIVITY
    ===================================== */

    async function handleFormSubmit(event) {
        event.preventDefault();

        if (isSaving) return;

        const title = elements.title.value.trim();

        if (!title) {
            showToast("Please enter an activity name.");
            elements.title.focus();
            return;
        }

        const activityData = {
            category: elements.category.value,
            description: elements.description.value.trim(),
            date: elements.date.value,
            status: elements.status.value,
            addedBy: elements.addedBy.value
        };

        if (!activityData.category) {
            showToast("Please choose an activity category.");
            elements.category.focus();
            return;
        }

        if (!["upcoming", "active", "completed"].includes(activityData.status)) {
            showToast("Please choose a valid activity status.");
            return;
        }

        const existingId = elements.id.value;
        const activityId = existingId || createId();

        const record = {
            id: activityId,
            couple_id: coupleId,
            section: SECTION,
            title,
            content: activityData
        };

        setSaving(true);

        try {
            if (existingId) {
                const { data, error } = await supabase
                    .from("couple_content")
                    .update({
                        title,
                        content: activityData
                    })
                    .eq("id", existingId)
                    .eq("couple_id", coupleId)
                    .eq("section", SECTION)
                    .select("id");

                if (error) throw error;
                if (!data || data.length === 0) {
                    throw new Error("The activity could not be updated. Please refresh and try again.");
                }

                showToast("Activity updated successfully.");

            } else {
                const { error } = await supabase
                    .from("couple_content")
                    .insert({
                        ...record,
                        created_by: currentUser.id
                    });

                if (error) throw error;

                showToast("A new activity has been added.");
            }

            setSaving(false);
            closeActivityModal(true);
            await loadActivities();

        } catch (error) {
            console.error("Activity save error:", error);
            showToast("Unable to save activity: " + getErrorMessage(error));

        } finally {
            setSaving(false);
        }
    }

    function setSaving(saving) {
        isSaving = saving;

        const submitButton = elements.form.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = saving;
            submitButton.textContent = saving
                ? "Saving..."
                : "Save Activity";
        }
    }

    /* =====================================
       COMPLETE / REOPEN
    ===================================== */

    async function toggleCompletion(id) {
        const item = activities.find(activity => activity.id === id);

        if (!item) return;

        const newStatus =
            item.status === "completed" ? "upcoming" : "completed";

        const updatedContent = {
            category: item.category,
            description: item.description,
            date: item.date,
            status: newStatus,
            addedBy: item.addedBy
        };

        try {
            const { data, error } = await supabase
                .from("couple_content")
                .update({ content: updatedContent })
                .eq("id", id)
                .eq("couple_id", coupleId)
                .eq("section", SECTION)
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("The activity status could not be changed.");
            }

            showToast(
                newStatus === "completed"
                    ? "Activity marked as completed."
                    : "Activity moved back to upcoming."
            );

            await loadActivities();

        } catch (error) {
            console.error("Activity status update error:", error);
            showToast("Unable to update activity: " + getErrorMessage(error));
        }
    }

    /* =====================================
       DELETE ACTIVITY
    ===================================== */

    async function deleteActivity(id) {
        if (isDeleting) return;

        const item = activities.find(activity => activity.id === id);

        if (!item) return;

        const confirmed = window.confirm(
            `Delete "${item.title}" from our activities?`
        );

        if (!confirmed) return;

        isDeleting = true;

        try {
            const { data, error } = await supabase
                .from("couple_content")
                .delete()
                .eq("id", id)
                .eq("couple_id", coupleId)
                .eq("section", SECTION)
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("The activity could not be deleted.");
            }

            showToast("Activity removed.");
            await loadActivities();

        } catch (error) {
            console.error("Activity delete error:", error);
            showToast("Unable to delete activity: " + getErrorMessage(error));

        } finally {
            isDeleting = false;
        }
    }

    /* =====================================
       FILTERS
    ===================================== */

    function setFilter(filter) {
        currentFilter = filter;

        document.querySelectorAll(".activity-filter").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.filter === filter
            );
        });

        renderActivities();
    }

    function setCategory(category) {
        currentCategory =
            currentCategory === category ? "all" : category;

        document.querySelectorAll(".activity-category").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.category === currentCategory
            );
        });

        renderActivities();
    }

    /* =====================================
       EVENT LISTENERS
    ===================================== */

    function registerEventListeners() {
        elements.openModal.addEventListener("click", () => {
            openAddModal();
        });

        elements.emptyAdd.addEventListener("click", () => {
            openAddModal();
        });

        elements.closeModal.addEventListener(
            "click",
            () => closeActivityModal()
        );

        elements.closeOverlay.addEventListener(
            "click",
            () => closeActivityModal()
        );

        elements.cancel.addEventListener(
            "click",
            () => closeActivityModal()
        );

        elements.form.addEventListener(
            "submit",
            handleFormSubmit
        );

        elements.search.addEventListener(
            "input",
            renderActivities
        );

        elements.filters.addEventListener("click", event => {
            const button = event.target.closest(".activity-filter");

            if (!button) return;

            setFilter(button.dataset.filter);
        });

        elements.categories.addEventListener("click", event => {
            const button = event.target.closest(".activity-category");

            if (!button) return;

            setCategory(button.dataset.category);
        });

        document.addEventListener("keydown", event => {
            if (
                event.key === "Escape" &&
                elements.modal.classList.contains("open")
            ) {
                closeActivityModal();
            }
        });
    }

    /* =====================================
       CLEANUP
    ===================================== */

    window.addEventListener("beforeunload", () => {
        if (realtimeChannel) {
            supabase.removeChannel(realtimeChannel);
        }
    });
});
