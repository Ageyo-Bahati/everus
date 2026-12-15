
/* =========================================
   EVERUS — SHARED NAVIGATION
   Desktop & Mobile Sidebar
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");

  if (!sidebar || !menuToggle) {
    console.warn("EverUs navigation elements not found.");
    return;
  }

  // Create mobile overlay
  let overlay = document.querySelector(".everus-menu-overlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "everus-menu-overlay";
    document.body.appendChild(overlay);
  }

  // Add navigation styles
  if (!document.getElementById("everus-navigation-styles")) {

    const style = document.createElement("style");

    style.id = "everus-navigation-styles";

    style.textContent = `
      .everus-menu-overlay {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 999;
        background: rgba(30, 20, 25, 0.55);
      }

      .sidebar.everus-mobile-open {
        transform: translateX(0) !important;
        z-index: 1000 !important;
      }

      .everus-menu-overlay.active {
        display: block;
      }

      .menu-toggle {
        position: relative;
        z-index: 1001;
        cursor: pointer;
      }

      @media (min-width: 901px) {
        .everus-menu-overlay {
          display: none !important;
        }

        .sidebar {
          transform: translateX(0) !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // Open menu
  function openMenu() {
    sidebar.classList.add("everus-mobile-open");
    overlay.classList.add("active");

    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation");

    document.body.style.overflow = "hidden";
  }

  // Close menu
  function closeMenu() {
    sidebar.classList.remove("everus-mobile-open");
    overlay.classList.remove("active");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");

    document.body.style.overflow = "";
  }

  // Toggle menu
  menuToggle.setAttribute("aria-controls", "sidebar");
  menuToggle.setAttribute("aria-expanded", "false");

  menuToggle.addEventListener("click", () => {

    if (sidebar.classList.contains("everus-mobile-open")) {
      closeMenu();
    } else {
      openMenu();
    }

  });

  // Close when clicking outside
  overlay.addEventListener("click", closeMenu);

  // Close after selecting a navigation link
  sidebar.querySelectorAll("a").forEach((link) => {

    link.addEventListener("click", () => {

      if (window.innerWidth <= 900) {
        closeMenu();
      }

    });

  });

  // Close using Escape key
  document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
      closeMenu();
    }

  });

  // Reset menu when switching to desktop
  window.addEventListener("resize", () => {

    if (window.innerWidth > 900) {
      closeMenu();
    }

  });

});
