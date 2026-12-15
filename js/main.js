
/* =========================================
   EVERUS — MAIN JAVASCRIPT
   Shared application utilities
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.add("everus-ready");
});

/**
 * Navigate to another EverUs page.
 */
window.EverUs = {
    navigate(path) {
        window.location.href = path;
    },

    getMotionPreference() {
        return window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
    }
};
