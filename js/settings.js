
/* =========================================
   EVERUS SETTINGS
   Local browser preferences
========================================= */

(() => {
    "use strict";

    const STORAGE_KEY = "everus_settings_v1";

    const defaults = {
        reduceMotion: false,
        softEffects: true,
        compactLayout: false,
        dailyReminder: true,
        specialDates: true,
        reasonReminder: true,
        reminderTime: "20:00"
    };

    const fields = {
        reduceMotion: document.getElementById("reduceMotion"),
        softEffects: document.getElementById("softEffects"),
        compactLayout: document.getElementById("compactLayout"),
        dailyReminder: document.getElementById("dailyReminder"),
        specialDates: document.getElementById("specialDates"),
        reasonReminder: document.getElementById("reasonReminder"),
        reminderTime: document.getElementById("reminderTime")
    };

    const page = document.querySelector(".settings-page");
    const saveButton = document.getElementById("saveSettings");
    const resetButton = document.getElementById("resetSettings");
    const saveMessage = document.getElementById("settingsSaveMessage");

    function readSettings() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);

            if (!stored) {
                return { ...defaults };
            }

            const parsed = JSON.parse(stored);

            return {
                ...defaults,
                ...parsed
            };
        } catch (error) {
            console.warn("EverUs settings could not be loaded:", error);
            return { ...defaults };
        }
    }

    function collectSettings() {
        return {
            reduceMotion: fields.reduceMotion.checked,
            softEffects: fields.softEffects.checked,
            compactLayout: fields.compactLayout.checked,
            dailyReminder: fields.dailyReminder.checked,
            specialDates: fields.specialDates.checked,
            reasonReminder: fields.reasonReminder.checked,
            reminderTime: fields.reminderTime.value || defaults.reminderTime
        };
    }

    function applyAppearance(settings) {
        page.classList.toggle("reduced-motion", settings.reduceMotion);
        page.classList.toggle("effects-off", !settings.softEffects);
        page.classList.toggle("is-compact", settings.compactLayout);
    }

    function populateFields(settings) {
        Object.keys(fields).forEach((key) => {
            const field = fields[key];

            if (!field) return;

            if (field.type === "checkbox") {
                field.checked = Boolean(settings[key]);
            } else {
                field.value = settings[key] || defaults[key];
            }
        });

        applyAppearance(settings);
    }

    function showMessage(message) {
        saveMessage.textContent = message;
    }

    function saveSettings(showConfirmation = true) {
        const settings = collectSettings();

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
            applyAppearance(settings);

            if (showConfirmation) {
                showMessage("Your preferences have been saved on this device.");
            }

            return true;
        } catch (error) {
            console.error("EverUs settings could not be saved:", error);
            showMessage("Your browser could not save these preferences. Check your browser storage settings.");
            return false;
        }
    }

    // Load saved preferences.
    const savedSettings = readSettings();
    populateFields(savedSettings);

    // Save button.
    saveButton.addEventListener("click", () => {
        saveSettings(true);
    });

    // Apply appearance changes immediately.
    [
        fields.reduceMotion,
        fields.softEffects,
        fields.compactLayout
    ].forEach((field) => {
        field.addEventListener("change", () => {
            applyAppearance(collectSettings());
            showMessage("Appearance changed. Select Save preferences to keep this choice.");
        });
    });

    // Keep reminder changes ready to save.
    [
        fields.dailyReminder,
        fields.specialDates,
        fields.reasonReminder,
        fields.reminderTime
    ].forEach((field) => {
        field.addEventListener("change", () => {
            showMessage("Reminder preference changed. Select Save preferences to keep it.");
        });
    });

    // Restore original settings.
    resetButton.addEventListener("click", () => {
        const confirmed = window.confirm(
            "Would you like to restore all EverUs settings to their original defaults?"
        );

        if (!confirmed) return;

        try {
            localStorage.removeItem(STORAGE_KEY);
            populateFields(defaults);
            showMessage("Your settings have been restored to their original defaults.");
        } catch (error) {
            console.error("EverUs settings could not be reset:", error);
            showMessage("The settings could not be reset. Please try again.");
        }
    });

    // Highlight the section currently being viewed.
    const sideLinks = Array.from(
        document.querySelectorAll(".settings-side-link")
    );

    const sections = sideLinks
        .map((link) => document.querySelector(link.getAttribute("href")))
        .filter(Boolean);

    function setActiveSection(id) {
        sideLinks.forEach((link) => {
            const isActive = link.getAttribute("href") === `#${id}`;

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                const visibleEntries = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visibleEntries.length) {
                    setActiveSection(visibleEntries[0].target.id);
                }
            },
            {
                rootMargin: "-15% 0px -65% 0px",
                threshold: [0, 0.2, 0.5, 1]
            }
        );

        sections.forEach((section) => observer.observe(section));
    }

    // Support browsers that restore the page at a previous scroll position.
    const currentHash = window.location.hash;

    if (currentHash) {
        const target = document.querySelector(currentHash);

        if (target && target.classList.contains("settings-section")) {
            setActiveSection(target.id);
        }
    }

})();
