
/* =========================================
   EVERUS — OUR JOURNAL
   Supabase Shared Journal
   Personal & Joint Entries
   Simon & Leslie
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    const client = window.everUsSupabase;

    const elements = {
        modal: document.getElementById("journalModal"),
        backdrop: document.getElementById("journalModalBackdrop"),
        openButton: document.getElementById("openJournalEditor"),
        emptyWriteButton: document.getElementById("emptyWriteButton"),
        closeButton: document.getElementById("closeJournalEditor"),
        cancelButton: document.getElementById("cancelJournalEditor"),

        form: document.getElementById("journalForm"),
        entryId: document.getElementById("journalEntryId"),
        title: document.getElementById("journalTitle"),
        author: document.getElementById("journalAuthor"),
        mood: document.getElementById("journalMood"),
        content: document.getElementById("journalContent"),

        entries: document.getElementById("journalEntries"),
        emptyState: document.getElementById("journalEmptyState"),

        search: document.getElementById("journalSearch"),
        authorFilter: document.getElementById("journalAuthorFilter"),
        sort: document.getElementById("journalSort"),

        totalEntries: document.getElementById("totalEntries"),
        simonEntries: document.getElementById("simonEntries"),
        leslieEntries: document.getElementById("leslieEntries")
    };

    const missing = Object.keys(elements).filter(
        key => !elements[key]
    );

    if (missing.length) {
        console.error("EverUs Journal: Missing HTML elements:", missing);
        return;
    }

    if (!client) {
        console.error("EverUs Journal: Supabase client unavailable.");
        alert("EverUs could not connect to the shared database. Please refresh the page.");
        return;
    }

    const TABLE = "couple_content";
    const SECTION = "journal";

    let currentUser = null;
    let membership = null;
    let coupleId = null;

    let journalEntries = [];
    let lastFocusedElement = null;
    let realtimeChannel = null;
    let loading = false;
    let saving = false;

    const moodEmojis = {
        "Happy": "😊",
        "Loved": "🥰",
        "Grateful": "💗",
        "Excited": "✨",
        "Peaceful": "🌿",
        "Thoughtful": "💭",
        "Sad": "🥺",
        "Missing you": "💕"
    };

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

        return "journal-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 10);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function formatDateTime(value) {
        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-KE", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function getAuthorLabel(author) {
        return author === "Both" ? "Simon & Leslie" : author;
    }

    function showError(message, error) {
        console.error("EverUs Journal:", error || message);
        alert(message);
    }

    function setSaveButtonState(disabled) {
        const button = elements.form.querySelector(
            'button[type="submit"]'
        );

        if (!button) return;

        button.disabled = disabled;
        button.textContent = disabled
            ? "Saving..."
            : "Save entry ♥";
    }

    /*
       A personal entry belongs to the account
       that originally created it.

       A joint entry marked "Both" belongs to
       both partners and can be managed by either.
    */

    function canManageEntry(entry) {
        if (!entry || !currentUser) return false;

        return (
            entry.author === "Both" ||
            entry.createdBy === currentUser.id
        );
    }

    /* =====================================
       AUTHENTICATION AND COUPLE
    ===================================== */

    async function initialiseAccount() {
        const { data, error } = await client.auth.getUser();

        if (error || !data.user) {
            throw new Error("Your EverUs login could not be verified.");
        }

        currentUser = data.user;

        const { data: member, error: memberError } = await client
            .from("couple_members")
            .select("couple_id, user_id, display_name, member_role")
            .eq("user_id", currentUser.id)
            .single();

        if (memberError || !member) {
            throw new Error("Your shared EverUs couple membership could not be found.");
        }

        membership = member;
        coupleId = member.couple_id;

        if (!["Simon", "Leslie"].includes(membership.display_name)) {
            throw new Error(
                "Your account has an unexpected display name. Please check your couple membership."
            );
        }

        elements.author.innerHTML = `
            <option value="${escapeHTML(membership.display_name)}">
                ${escapeHTML(membership.display_name)}
            </option>
            <option value="Both">Both of us</option>
        `;

        elements.author.value = membership.display_name;

        console.log(
            "EverUs Journal connected:",
            membership.display_name,
            coupleId
        );
    }

    /* =====================================
       DATABASE DATA CONVERSION
    ===================================== */

    function fromDatabase(row) {
        const data = row.content || {};

        return {
            id: row.id,
            title: row.title || "",
            author: data.author || "Both",
            mood: data.mood || "Happy",
            content: data.body || "",
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            createdBy: row.created_by
        };
    }

    function toDatabase(entry) {
        return {
            id: entry.id,
            couple_id: coupleId,
            section: SECTION,
            title: entry.title,
            content: {
                author: entry.author,
                mood: entry.mood,
                body: entry.content
            },
            created_by: currentUser.id
        };
    }

    /* =====================================
       LOAD SHARED JOURNAL
    ===================================== */

    async function loadEntries() {
        if (!coupleId || loading) return;

        loading = true;

        try {
            const { data, error } = await client
                .from(TABLE)
                .select("*")
                .eq("couple_id", coupleId)
                .eq("section", SECTION)
                .order("created_at", { ascending: false });

            if (error) throw error;

            journalEntries = (data || []).map(fromDatabase);

            renderJournal();

        } catch (error) {
            console.error("Could not load shared journal:", error);

            elements.emptyState.style.display = "flex";
            elements.emptyState.querySelector("h3").textContent =
                "Our journal could not load";

            elements.emptyState.querySelector("p").textContent =
                "Please check your connection and refresh the page.";

        } finally {
            loading = false;
        }
    }

    /* =====================================
       REALTIME SYNCHRONISATION
    ===================================== */

    function subscribeToJournal() {
        if (!coupleId) return;

        if (realtimeChannel) {
            client.removeChannel(realtimeChannel);
        }

        realtimeChannel = client
            .channel("everus-journal-" + coupleId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: TABLE,
                    filter: "couple_id=eq." + coupleId
                },
                payload => {
                    /*
                       DELETE events may not include section
                       in payload.old, depending on replica identity.
                       The couple filter already limits this event
                       to the current couple.
                    */

                    if (payload.eventType === "DELETE") {
                        loadEntries();
                        return;
                    }

                    const row = payload.new;

                    if (!row || row.section !== SECTION) return;

                    loadEntries();
                }
            )
            .subscribe(status => {
                console.log("EverUs Journal realtime:", status);
            });
    }

    /* =====================================
       MODAL
    ===================================== */

    function openModal(entry = null) {
        if (entry && !canManageEntry(entry)) {
            alert("This is your partner's personal journal entry. You can read it, but only they can edit it.");
            return;
        }

        lastFocusedElement = document.activeElement;

        elements.form.reset();
        elements.entryId.value = "";

        if (entry) {
            document.getElementById("journalModalTitle").textContent =
                "Edit our thoughts";

            elements.entryId.value = entry.id;
            elements.title.value = entry.title;
            elements.mood.value = entry.mood;
            elements.content.value = entry.content;

            elements.author.innerHTML = `
                <option value="${escapeHTML(entry.author)}">
                    ${escapeHTML(getAuthorLabel(entry.author))}
                </option>
            `;

            elements.author.value = entry.author;
            elements.author.disabled = true;

        } else {
            document.getElementById("journalModalTitle").textContent =
                "Write from the heart";

            elements.author.innerHTML = `
                <option value="${escapeHTML(membership.display_name)}">
                    ${escapeHTML(membership.display_name)}
                </option>
                <option value="Both">Both of us</option>
            `;

            elements.author.value = membership.display_name;
            elements.author.disabled = false;
            elements.mood.value = "Happy";
        }

        elements.modal.classList.add("active");
        elements.modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

        setTimeout(() => elements.title.focus(), 100);
    }

    function closeModal() {
        elements.modal.classList.remove("active");
        elements.modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";

        elements.form.reset();
        elements.entryId.value = "";
        elements.author.disabled = false;

        if (
            lastFocusedElement &&
            typeof lastFocusedElement.focus === "function"
        ) {
            lastFocusedElement.focus();
        }
    }

    elements.openButton.addEventListener("click", () => openModal());
    elements.emptyWriteButton.addEventListener("click", () => openModal());

    elements.closeButton.addEventListener("click", closeModal);
    elements.cancelButton.addEventListener("click", closeModal);
    elements.backdrop.addEventListener("click", closeModal);

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            elements.modal.classList.contains("active")
        ) {
            closeModal();
        }
    });

    /* =====================================
       CREATE OR UPDATE ENTRY
    ===================================== */

    elements.form.addEventListener("submit", async event => {
        event.preventDefault();

        if (saving) return;

        const title = elements.title.value.trim();
        const mood = elements.mood.value;
        const content = elements.content.value.trim();
        const existingId = elements.entryId.value;

        if (!title || !content) {
            alert("Please add a title and write your thoughts.");
            return;
        }

        if (!Object.keys(moodEmojis).includes(mood)) {
            alert("Please select a valid mood.");
            return;
        }

        saving = true;
        setSaveButtonState(true);

        try {
            if (existingId) {
                const existing = journalEntries.find(
                    entry => entry.id === existingId
                );

                if (!existing) {
                    throw new Error("This journal entry could not be found.");
                }

                if (!canManageEntry(existing)) {
                    throw new Error(
                        "You cannot edit your partner's personal journal entry."
                    );
                }

                const updatedContent = {
                    author: existing.author,
                    mood,
                    body: content
                };

                const { error } = await client
                    .from(TABLE)
                    .update({
                        title,
                        content: updatedContent
                    })
                    .eq("id", existingId)
                    .eq("couple_id", coupleId)
                    .eq("section", SECTION);

                if (error) throw error;

            } else {
                const entry = {
                    id: createId(),
                    title,
                    author: elements.author.value,
                    mood,
                    content
                };

                if (
                    ![
                        membership.display_name,
                        "Both"
                    ].includes(entry.author)
                ) {
                    throw new Error("Invalid journal author.");
                }

                const { error } = await client
                    .from(TABLE)
                    .insert(toDatabase(entry));

                if (error) throw error;
            }

            closeModal();
            await loadEntries();

        } catch (error) {
            showError(
                error.message ||
                "Your journal entry could not be saved. Please try again.",
                error
            );

        } finally {
            saving = false;
            setSaveButtonState(false);
        }
    });

    /* =====================================
       DELETE ENTRY
    ===================================== */

    async function deleteEntry(id) {
        const entry = journalEntries.find(item => item.id === id);

        if (!entry) return;

        if (!canManageEntry(entry)) {
            alert("You cannot delete your partner's personal journal entry.");
            return;
        }

        const confirmed = confirm(
            `Delete "${entry.title}" from our journal? This cannot be undone.`
        );

        if (!confirmed) return;

        try {
            const { error } = await client
                .from(TABLE)
                .delete()
                .eq("id", id)
                .eq("couple_id", coupleId)
                .eq("section", SECTION);

            if (error) throw error;

            await loadEntries();

        } catch (error) {
            showError(
                error.message ||
                "This journal entry could not be deleted. Please try again.",
                error
            );
        }
    }

    /* =====================================
       EDIT ENTRY
    ===================================== */

    function editEntry(id) {
        const entry = journalEntries.find(item => item.id === id);

        if (!entry) return;

        if (!canManageEntry(entry)) {
            alert("This is your partner's personal entry. You can read it, but only they can edit it.");
            return;
        }

        openModal(entry);
    }

    /* =====================================
       ENTRY CARD
    ===================================== */

    function createEntryCard(entry) {
        const moodEmoji = moodEmojis[entry.mood] || "♡";

        const authorEmoji =
            entry.author === "Simon" ? "♡" :
            entry.author === "Leslie" ? "♥" : "S ♥ L";

        const canEdit = canManageEntry(entry);

        const card = document.createElement("article");

        card.className = "journal-entry-card";

        card.innerHTML = `
            <div class="journal-entry-top">
                <span class="journal-entry-author">
                    ${authorEmoji} ${escapeHTML(getAuthorLabel(entry.author))}
                </span>

                <span class="journal-entry-mood">
                    ${moodEmoji} ${escapeHTML(entry.mood)}
                </span>
            </div>

            <h3>${escapeHTML(entry.title)}</h3>

            <div class="journal-entry-content">${escapeHTML(entry.content)}</div>

            <div class="journal-entry-bottom">
                <span class="journal-entry-date">
                    ${formatDateTime(entry.updatedAt || entry.createdAt)}
                </span>

                <div class="journal-entry-actions">
                    ${
                        canEdit
                            ? `
                                <button type="button"
                                        data-action="edit"
                                        data-id="${escapeHTML(entry.id)}">
                                    Edit
                                </button>

                                <button type="button"
                                        class="journal-delete-button"
                                        data-action="delete"
                                        data-id="${escapeHTML(entry.id)}">
                                    Delete
                                </button>
                            `
                            : `
                                <span class="journal-read-only">
                                    Personal entry · Read only
                                </span>
                            `
                    }
                </div>
            </div>
        `;

        return card;
    }

    /* =====================================
       SEARCH, FILTER AND SORT
    ===================================== */

    function getVisibleEntries() {
        const searchTerm = elements.search.value.trim().toLowerCase();
        const author = elements.authorFilter.value;
        const sortOrder = elements.sort.value;

        const filtered = journalEntries.filter(entry => {
            const matchesSearch =
                entry.title.toLowerCase().includes(searchTerm) ||
                entry.content.toLowerCase().includes(searchTerm) ||
                entry.author.toLowerCase().includes(searchTerm) ||
                entry.mood.toLowerCase().includes(searchTerm);

            const matchesAuthor =
                author === "all" || entry.author === author;

            return matchesSearch && matchesAuthor;
        });

        filtered.sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime() || 0;
            const dateB = new Date(b.createdAt).getTime() || 0;

            return sortOrder === "oldest"
                ? dateA - dateB
                : dateB - dateA;
        });

        return filtered;
    }

    /* =====================================
       STATISTICS
    ===================================== */

    function updateStats() {
        elements.totalEntries.textContent = journalEntries.length;

        elements.simonEntries.textContent =
            journalEntries.filter(entry =>
                entry.author === "Simon" || entry.author === "Both"
            ).length;

        elements.leslieEntries.textContent =
            journalEntries.filter(entry =>
                entry.author === "Leslie" || entry.author === "Both"
            ).length;
    }

    /* =====================================
       EMPTY STATE
    ===================================== */

    function updateEmptyState(visibleCount) {
        if (visibleCount === 0) {
            elements.emptyState.style.display = "flex";

            const hasEntries = journalEntries.length > 0;

            elements.emptyState.querySelector("h3").textContent =
                hasEntries
                    ? "No matching entries"
                    : "Our pages are waiting";

            elements.emptyState.querySelector("p").textContent =
                hasEntries
                    ? "Try changing your search or filters."
                    : "This is where our thoughts, little stories and everyday feelings will live.";

            elements.emptyWriteButton.style.display =
                hasEntries ? "none" : "inline-flex";

        } else {
            elements.emptyState.style.display = "none";
        }
    }

    /* =====================================
       RENDER JOURNAL
    ===================================== */

    function renderJournal() {
        elements.entries.querySelectorAll(
            ".journal-entry-card"
        ).forEach(card => card.remove());

        const visibleEntries = getVisibleEntries();

        visibleEntries.forEach(entry => {
            elements.entries.appendChild(createEntryCard(entry));
        });

        updateStats();
        updateEmptyState(visibleEntries.length);
    }

    /* =====================================
       ENTRY ACTIONS
    ===================================== */

    elements.entries.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {
            editEntry(id);
        }

        if (action === "delete") {
            deleteEntry(id);
        }
    });

    /* =====================================
       SEARCH AND FILTER EVENTS
    ===================================== */

    elements.search.addEventListener("input", renderJournal);
    elements.authorFilter.addEventListener("change", renderJournal);
    elements.sort.addEventListener("change", renderJournal);

    /* =====================================
       CLEANUP
    ===================================== */

    window.addEventListener("beforeunload", () => {
        if (realtimeChannel) {
            client.removeChannel(realtimeChannel);
        }
    });

    /* =====================================
       INITIALISE
    ===================================== */

    try {
        await initialiseAccount();
        await loadEntries();
        subscribeToJournal();

        console.log("EverUs shared Journal initialized successfully.");

    } catch (error) {
        console.error("EverUs Journal initialization failed:", error);

        elements.emptyState.style.display = "flex";
        elements.emptyState.querySelector("h3").textContent =
            "Connection unavailable";

        elements.emptyState.querySelector("p").textContent =
            error.message || "Please refresh and try again.";
    }

});
