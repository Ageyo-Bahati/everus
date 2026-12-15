
/* =========================================
   EVERUS — OUR CALENDAR
   Supabase Shared Calendar
   Special dates, anniversaries & countdown
   Simon ♥ Leslie
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    const $ = id => document.getElementById(id);

    const elements = {
        monthTitle: $("monthTitle"),
        calendarGrid: $("calendarGrid"),
        prevMonth: $("prevMonth"),
        nextMonth: $("nextMonth"),
        todayButton: $("todayButton"),

        upcomingEvents: $("upcomingEvents"),
        allEvents: $("allEvents"),

        anniversaryDate: $("anniversaryDate"),
        countdownDays: $("countdownDays"),
        countdownHours: $("countdownHours"),
        countdownMinutes: $("countdownMinutes"),
        countdownSeconds: $("countdownSeconds"),

        addEventButton: $("addEventButton"),
        eventModal: $("eventModal"),
        modalBackdrop: $("modalBackdrop"),
        closeEventModal: $("closeEventModal"),
        cancelEvent: $("cancelEvent"),
        eventForm: $("eventForm"),

        eventModalTitle: $("eventModalTitle"),
        eventTitle: $("eventTitle"),
        eventDate: $("eventDate"),
        eventType: $("eventType"),
        eventDescription: $("eventDescription"),
        eventRepeat: $("eventRepeat")
    };

    const missing = Object.keys(elements).filter(
        key => !elements[key]
    );

    if (missing.length) {
        console.error("EverUs Calendar: Missing HTML elements:", missing);
        return;
    }

    const client = window.everUsSupabase;

    if (!client) {
        console.error("EverUs Calendar: Supabase client unavailable.");
        alert("EverUs could not connect to the shared database. Please refresh the page.");
        return;
    }

    const TABLE = "couple_content";
    const SECTION = "calendar";

    let currentUser = null;
    let membership = null;
    let coupleId = null;

    let customEvents = [];
    let editingEventId = null;
    let realtimeChannel = null;
    let loading = false;
    let saving = false;
    let countdownTimer = null;

    /* =====================================
       DATE HELPERS
    ===================================== */

    const pad = number => String(number).padStart(2, "0");

    function getToday() {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        return date;
    }

    let today = getToday();

    let currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    let selectedDate = new Date(today);

    function dateKey(date) {
        return [
            date.getFullYear(),
            pad(date.getMonth() + 1),
            pad(date.getDate())
        ].join("-");
    }

    function parseDate(value) {
        if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return null;
        }

        const [year, month, day] = value.split("-").map(Number);

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        return date;
    }

    function formatDate(date, options = {}) {
        return date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            ...options
        });
    }

    function sameDay(first, second) {
        return dateKey(first) === dateKey(second);
    }

    function addYearsSafely(date, years) {
        const month = date.getMonth();
        const day = date.getDate();

        const result = new Date(
            date.getFullYear() + years,
            month,
            1
        );

        const lastDay = new Date(
            result.getFullYear(),
            month + 1,
            0
        ).getDate();

        result.setDate(Math.min(day, lastDay));

        return result;
    }

    function daysBetween(first, second) {
        const firstUTC = Date.UTC(
            first.getFullYear(),
            first.getMonth(),
            first.getDate()
        );

        const secondUTC = Date.UTC(
            second.getFullYear(),
            second.getMonth(),
            second.getDate()
        );

        return Math.round((secondUTC - firstUTC) / 86400000);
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

    /* =====================================
       BUILT-IN SPECIAL DATES
    ===================================== */

    const builtInEvents = [
        {
            id: "everus-simon-birthday",
            title: "Simon's birthday",
            date: "2000-07-17",
            type: "birthday",
            description: "A special day celebrating Simon.",
            repeat: true,
            builtIn: true
        },
        {
            id: "everus-leslie-birthday",
            title: "Leslie's birthday",
            date: "2000-10-12",
            type: "birthday",
            description: "A special day celebrating Leslie.",
            repeat: true,
            builtIn: true
        },
        {
            id: "everus-anniversary",
            title: "Our anniversary",
            date: "2026-07-01",
            type: "anniversary",
            description: "The beginning of our beautiful story. 1:51 AM.",
            repeat: true,
            builtIn: true
        }
    ];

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
            throw new Error("Your account has an unexpected display name.");
        }

        console.log(
            "EverUs Calendar connected:",
            membership.display_name,
            coupleId
        );
    }

    /* =====================================
       DATABASE CONVERSION
    ===================================== */

    function fromDatabase(row) {
        const data = row.content || {};

        return {
            id: row.id,
            title: row.title || "",
            date: data.date || "",
            type: data.type || "special",
            description: data.description || "",
            repeat: Boolean(data.repeat),
            builtIn: false,
            createdBy: row.created_by,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        };
    }

    function toDatabase(event) {
        return {
            id: event.id,
            couple_id: coupleId,
            section: SECTION,
            title: event.title,
            content: {
                date: event.date,
                type: event.type,
                description: event.description,
                repeat: event.repeat
            },
            created_by: currentUser.id
        };
    }

    function getAllEvents() {
        return [...builtInEvents, ...customEvents];
    }

    /* =====================================
       LOAD SHARED CALENDAR
    ===================================== */

    async function loadEvents() {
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

            customEvents = (data || [])
                .map(fromDatabase)
                .filter(event =>
                    event.id &&
                    event.title &&
                    parseDate(event.date) &&
                    ["special", "anniversary", "birthday"].includes(event.type)
                );

            renderEverything();

        } catch (error) {
            console.error("Could not load shared calendar:", error);

            elements.allEvents.innerHTML = `
                <p class="empty-events">
                    Our calendar could not load. Please refresh and try again.
                </p>
            `;

        } finally {
            loading = false;
        }
    }

    /* =====================================
       REALTIME SYNCHRONISATION
    ===================================== */

    function subscribeToCalendar() {
        if (!coupleId) return;

        if (realtimeChannel) {
            client.removeChannel(realtimeChannel);
        }

        realtimeChannel = client
            .channel("everus-calendar-" + coupleId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: TABLE,
                    filter: "couple_id=eq." + coupleId
                },
                payload => {
                    if (payload.eventType === "DELETE") {
                        loadEvents();
                        return;
                    }

                    const row = payload.new;

                    if (!row || row.section !== SECTION) return;

                    loadEvents();
                }
            )
            .subscribe(status => {
                console.log("EverUs Calendar realtime:", status);
            });
    }

    /* =====================================
       EVENT DATE CALCULATIONS
    ===================================== */

    function getNextOccurrence(event, referenceDate = getToday()) {
        const originalDate = parseDate(event.date);

        if (!originalDate) return null;

        const reference = new Date(referenceDate);
        reference.setHours(0, 0, 0, 0);

        if (!event.repeat) {
            return originalDate >= reference
                ? originalDate
                : null;
        }

        let occurrence = new Date(
            reference.getFullYear(),
            originalDate.getMonth(),
            1
        );

        const lastDay = new Date(
            occurrence.getFullYear(),
            occurrence.getMonth() + 1,
            0
        ).getDate();

        occurrence.setDate(Math.min(originalDate.getDate(), lastDay));

        if (occurrence < reference) {
            occurrence = addYearsSafely(occurrence, 1);
        }

        return occurrence;
    }

    function eventOccursOn(event, date) {
        const originalDate = parseDate(event.date);

        if (!originalDate) return false;

        if (event.repeat) {
            return (
                originalDate.getMonth() === date.getMonth() &&
                originalDate.getDate() === date.getDate()
            );
        }

        return sameDay(originalDate, date);
    }

    function getEventsForDate(date) {
        return getAllEvents().filter(event =>
            eventOccursOn(event, date)
        );
    }

    function getSortedUpcomingEvents(limit = 6) {
        return getAllEvents()
            .map(event => ({
                ...event,
                nextDate: getNextOccurrence(event)
            }))
            .filter(event => event.nextDate)
            .sort((a, b) => a.nextDate - b.nextDate)
            .slice(0, limit);
    }

    /* =====================================
       EVENT DISPLAY HELPERS
    ===================================== */

    function getEventIcon(type) {
        const icons = {
            birthday: "🎂",
            anniversary: "♥",
            special: "✦"
        };

        return icons[type] || "♥";
    }

    function getEventTypeName(type) {
        const names = {
            birthday: "Birthday",
            anniversary: "Anniversary",
            special: "Special day"
        };

        return names[type] || "Special day";
    }

    /* =====================================
       ANNIVERSARY COUNTDOWN
    ===================================== */

    function getNextAnniversary() {
        const now = new Date();
        const anniversaryMonth = 6;
        const anniversaryDay = 1;

        let year = now.getFullYear();

        let target = new Date(
            year,
            anniversaryMonth,
            anniversaryDay,
            1,
            51,
            0
        );

        if (target <= now) {
            year++;

            target = new Date(
                year,
                anniversaryMonth,
                anniversaryDay,
                1,
                51,
                0
            );
        }

        return target;
    }

    function updateAnniversaryCountdown() {
        const target = getNextAnniversary();
        const now = new Date();

        const difference = Math.max(
            0,
            target.getTime() - now.getTime()
        );

        const totalSeconds = Math.floor(difference / 1000);

        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        elements.anniversaryDate.textContent =
            formatDate(target) + " · 1:51 AM";

        elements.countdownDays.textContent = pad(days);
        elements.countdownHours.textContent = pad(hours);
        elements.countdownMinutes.textContent = pad(minutes);
        elements.countdownSeconds.textContent = pad(seconds);
    }

    /* =====================================
       CALENDAR MONTH RENDERING
    ===================================== */

    function renderCalendar() {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        elements.monthTitle.textContent =
            currentMonth.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric"
            });

        elements.calendarGrid.innerHTML = "";

        const firstDay = new Date(year, month, 1);
        const startDay = firstDay.getDay();

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const previousMonthDays = new Date(year, month, 0).getDate();

        const totalCells = Math.ceil(
            (startDay + daysInMonth) / 7
        ) * 7;

        for (let index = 0; index < totalCells; index++) {
            let date;
            let isOtherMonth = false;

            if (index < startDay) {
                date = new Date(
                    year,
                    month - 1,
                    previousMonthDays - startDay + index + 1
                );

                isOtherMonth = true;

            } else if (index >= startDay + daysInMonth) {
                date = new Date(
                    year,
                    month + 1,
                    index - startDay - daysInMonth + 1
                );

                isOtherMonth = true;

            } else {
                date = new Date(
                    year,
                    month,
                    index - startDay + 1
                );
            }

            const dayEvents = getEventsForDate(date);

            const dayButton = document.createElement("button");

            dayButton.type = "button";
            dayButton.className = "calendar-day";

            dayButton.setAttribute(
                "aria-label",
                formatDate(date) +
                (dayEvents.length
                    ? `, ${dayEvents.length} special event(s)`
                    : "")
            );

            if (isOtherMonth) {
                dayButton.classList.add("other-month");
            }

            if (sameDay(date, today)) {
                dayButton.classList.add("today");
            }

            if (sameDay(date, selectedDate)) {
                dayButton.classList.add("selected");
            }

            const number = document.createElement("span");

            number.className = "day-number";
            number.textContent = date.getDate();

            dayButton.appendChild(number);

            const dots = document.createElement("span");

            dots.className = "day-dots";

            dayEvents.slice(0, 3).forEach(event => {
                const dot = document.createElement("i");

                dot.className = `day-dot ${event.type}`;

                dots.appendChild(dot);
            });

            dayButton.appendChild(dots);

            dayButton.addEventListener("click", () => {
                selectedDate = new Date(date);

                if (isOtherMonth) {
                    currentMonth = new Date(
                        date.getFullYear(),
                        date.getMonth(),
                        1
                    );
                }

                renderCalendar();
                renderUpcomingEvents();
            });

            elements.calendarGrid.appendChild(dayButton);
        }
    }

    /* =====================================
       UPCOMING EVENTS
    ===================================== */

    function renderUpcomingEvents() {
        const events = getSortedUpcomingEvents(6);

        elements.upcomingEvents.innerHTML = "";

        if (!events.length) {
            elements.upcomingEvents.innerHTML = `
                <p class="empty-events">
                    Our upcoming celebrations will appear here.
                </p>
            `;

            return;
        }

        events.forEach(event => {
            const date = event.nextDate;

            const item = document.createElement("div");

            item.className = "upcoming-event";

            item.innerHTML = `
                <div class="upcoming-event-date">
                    <strong>${date.getDate()}</strong>
                    <span>${date.toLocaleDateString("en-GB", {
                        month: "short"
                    })}</span>
                </div>

                <div class="upcoming-event-info">
                    <strong>${escapeHTML(event.title)}</strong>
                    <span>${escapeHTML(getEventTypeName(event.type))}</span>
                </div>
            `;

            elements.upcomingEvents.appendChild(item);
        });
    }

    /* =====================================
       ALL SPECIAL DATES
    ===================================== */

    function renderAllEvents() {
        const events = getAllEvents()
            .map(event => ({
                ...event,
                nextDate: getNextOccurrence(event)
            }))
            .sort((a, b) => {
                if (a.nextDate && b.nextDate) {
                    return a.nextDate - b.nextDate;
                }

                if (a.nextDate) return -1;
                if (b.nextDate) return 1;

                return parseDate(b.date) - parseDate(a.date);
            });

        elements.allEvents.innerHTML = "";

        if (!events.length) {
            elements.allEvents.innerHTML = `
                <p class="empty-events">
                    Your special dates will appear here.
                </p>
            `;

            return;
        }

        events.forEach(event => {
            const originalDate = parseDate(event.date);
            const displayDate = event.nextDate || originalDate;

            const card = document.createElement("article");

            card.className = "event-card";

            const actions = event.builtIn
                ? `
                    <div class="event-card-actions">
                        <span>Our forever date ♥</span>
                    </div>
                `
                : `
                    <div class="event-card-actions">
                        <button type="button"
                            data-action="edit"
                            data-id="${escapeHTML(event.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="delete-event"
                            data-action="delete"
                            data-id="${escapeHTML(event.id)}">
                            Delete
                        </button>
                    </div>
                `;

            card.innerHTML = `
                <div class="event-card-icon">
                    ${getEventIcon(event.type)}
                </div>

                <div class="event-card-content">
                    <h3>${escapeHTML(event.title)}</h3>

                    <span>
                        ${escapeHTML(formatDate(displayDate))}
                        · ${escapeHTML(getEventTypeName(event.type))}
                        ${event.repeat ? " · Every year" : ""}
                    </span>

                    ${
                        event.description
                            ? `<p>${escapeHTML(event.description)}</p>`
                            : ""
                    }

                    ${actions}
                </div>
            `;

            elements.allEvents.appendChild(card);
        });
    }

    /* =====================================
       MODAL OPEN / CLOSE
    ===================================== */

    function openModal(event = null) {
        editingEventId = event ? event.id : null;

        elements.eventForm.reset();

        if (event) {
            elements.eventModalTitle.textContent = "Edit special date";

            elements.eventTitle.value = event.title;
            elements.eventDate.value = event.date;
            elements.eventType.value = event.type;
            elements.eventDescription.value = event.description || "";
            elements.eventRepeat.checked = Boolean(event.repeat);

        } else {
            elements.eventModalTitle.textContent = "Add a special date";

            elements.eventDate.value = dateKey(getToday());
            elements.eventType.value = "special";
            elements.eventRepeat.checked = false;
        }

        elements.eventModal.classList.add("active");
        elements.eventModal.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        setTimeout(() => elements.eventTitle.focus(), 100);
    }

    function closeModal() {
        elements.eventModal.classList.remove("active");
        elements.eventModal.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";
        editingEventId = null;
    }

    /* =====================================
       ADD / EDIT EVENT
    ===================================== */

    async function handleEventSubmit(event) {
        event.preventDefault();

        if (saving) return;

        const title = elements.eventTitle.value.trim();
        const date = elements.eventDate.value;
        const type = elements.eventType.value;
        const description = elements.eventDescription.value.trim();
        const repeat = elements.eventRepeat.checked;

        if (!title || !parseDate(date)) {
            alert("Please enter a valid title and date.");
            return;
        }

        if (!["special", "anniversary", "birthday"].includes(type)) {
            alert("Please select a valid occasion type.");
            return;
        }

        saving = true;

        const submitButton = elements.eventForm.querySelector(
            'button[type="submit"]'
        );

        const originalButtonText = submitButton
            ? submitButton.textContent
            : "";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        try {
            if (editingEventId) {
                const existing = customEvents.find(
                    item => item.id === editingEventId
                );

                if (!existing) {
                    throw new Error("This date could not be found.");
                }

                const { error } = await client
                    .from(TABLE)
                    .update({
                        title,
                        content: {
                            date,
                            type,
                            description,
                            repeat
                        }
                    })
                    .eq("id", editingEventId)
                    .eq("couple_id", coupleId)
                    .eq("section", SECTION);

                if (error) throw error;

            } else {
                const newEvent = {
                    id: createId(),
                    title,
                    date,
                    type,
                    description,
                    repeat
                };

                const { error } = await client
                    .from(TABLE)
                    .insert(toDatabase(newEvent));

                if (error) throw error;
            }

            closeModal();
            await loadEvents();

        } catch (error) {
            console.error("Could not save calendar event:", error);

            alert(
                error.message ||
                "We couldn't save this special date. Please try again."
            );

        } finally {
            saving = false;

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        }
    }

    function createId() {
        if (
            window.crypto &&
            typeof window.crypto.randomUUID === "function"
        ) {
            return window.crypto.randomUUID();
        }

        return "calendar-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 10);
    }

    /* =====================================
       EDIT / DELETE EVENTS
    ===================================== */

    async function handleEventActions(event) {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        const selectedEvent = customEvents.find(
            item => item.id === id
        );

        if (!selectedEvent) return;

        if (action === "edit") {
            openModal(selectedEvent);
            return;
        }

        if (action === "delete") {
            const confirmed = confirm(
                `Are you sure you want to delete "${selectedEvent.title}"?`
            );

            if (!confirmed) return;

            button.disabled = true;

            try {
                const { error } = await client
                    .from(TABLE)
                    .delete()
                    .eq("id", id)
                    .eq("couple_id", coupleId)
                    .eq("section", SECTION);

                if (error) throw error;

                await loadEvents();

            } catch (error) {
                console.error("Could not delete calendar event:", error);

                alert(
                    error.message ||
                    "We couldn't delete this special date. Please try again."
                );

                button.disabled = false;
            }
        }
    }

    /* =====================================
       MONTH NAVIGATION
    ===================================== */

    elements.prevMonth.addEventListener("click", () => {
        currentMonth = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() - 1,
            1
        );

        renderCalendar();
    });

    elements.nextMonth.addEventListener("click", () => {
        currentMonth = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + 1,
            1
        );

        renderCalendar();
    });

    elements.todayButton.addEventListener("click", () => {
        today = getToday();

        currentMonth = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        selectedDate = new Date(today);

        renderCalendar();
        renderUpcomingEvents();
    });

    /* =====================================
       MODAL EVENTS
    ===================================== */

    elements.addEventButton.addEventListener("click", () => {
        openModal();
    });

    elements.closeEventModal.addEventListener("click", closeModal);
    elements.cancelEvent.addEventListener("click", closeModal);
    elements.modalBackdrop.addEventListener("click", closeModal);

    elements.eventForm.addEventListener(
        "submit",
        handleEventSubmit
    );

    elements.allEvents.addEventListener(
        "click",
        handleEventActions
    );

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            elements.eventModal.classList.contains("active")
        ) {
            closeModal();
        }
    });

    /* =====================================
       RENDER EVERYTHING
    ===================================== */

    function renderEverything() {
        renderCalendar();
        renderUpcomingEvents();
        renderAllEvents();
    }

    /* =====================================
       CLEANUP
    ===================================== */

    window.addEventListener("beforeunload", () => {
        if (realtimeChannel) {
            client.removeChannel(realtimeChannel);
        }

        if (countdownTimer) {
            clearInterval(countdownTimer);
        }
    });

    /* =====================================
       INITIALISE
    ===================================== */

    try {
        await initialiseAccount();
        await loadEvents();
        subscribeToCalendar();

        updateAnniversaryCountdown();

        countdownTimer = setInterval(
            updateAnniversaryCountdown,
            1000
        );

        console.log("EverUs shared Calendar initialized successfully.");

    } catch (error) {
        console.error("EverUs Calendar initialization failed:", error);

        elements.allEvents.innerHTML = `
            <p class="empty-events">
                ${escapeHTML(
                    error.message || "Calendar connection unavailable. Please refresh."
                )}
            </p>
        `;
    }

});
