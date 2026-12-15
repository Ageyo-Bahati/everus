
/* =========================================
   EVERUS — CINEMATIC OPENING
   Floating petals and opening interactions
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const petalContainer = document.getElementById("petalContainer");
    const skipButton = document.getElementById("skipIntro");

    const reducedMotion = window.EverUs
        ? window.EverUs.getMotionPreference()
        : window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

    /* CREATE ROMANTIC FLOATING PETALS */

    function createPetals() {
        if (!petalContainer || reducedMotion) return;

        const petalCount = window.innerWidth < 600 ? 12 : 22;

        for (let i = 0; i < petalCount; i++) {
            const petal = document.createElement("span");

            petal.className = "petal";

            const size = Math.random() * 12 + 9;
            const duration = Math.random() * 12 + 13;
            const delay = Math.random() * -25;
            const drift = Math.random() * 180 - 90;
            const rotation = Math.random() * 360;
            const opacity = Math.random() * 0.35 + 0.25;

            petal.style.setProperty(
                "--left",
                `${Math.random() * 100}%`
            );

            petal.style.setProperty(
                "--size",
                `${size}px`
            );

            petal.style.setProperty(
                "--duration",
                `${duration}s`
            );

            petal.style.setProperty(
                "--delay",
                `${delay}s`
            );

            petal.style.setProperty(
                "--drift",
                `${drift}px`
            );

            petal.style.setProperty(
                "--rotation",
                `${rotation}deg`
            );

            petal.style.setProperty(
                "--opacity",
                opacity
            );

            petalContainer.appendChild(petal);
        }
    }

    createPetals();

    /* SKIP INTRODUCTION */

    if (skipButton) {
        skipButton.addEventListener("click", () => {
            window.location.href = "dashboard.html";
        });
    }

    /* REFRESH PETALS ON SCREEN RESIZE */

    let resizeTimeout;

    window.addEventListener("resize", () => {
        clearTimeout(resizeTimeout);

        resizeTimeout = setTimeout(() => {
            if (!petalContainer || reducedMotion) return;

            petalContainer.innerHTML = "";
            createPetals();
        }, 300);
    });

});
