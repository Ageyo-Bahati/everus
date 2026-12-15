
/* =========================================
   EVERUS — AUTHENTICATION GUARD
   Protects private dashboard pages
========================================= */

(function () {
    "use strict";

    const scriptUrl = document.currentScript
        ? document.currentScript.src
        : window.location.href;

    const LANDING_URL = new URL("../index.html", scriptUrl).href;
    const LOGIN_URL = new URL("../login.html", scriptUrl).href;

    const supabase = window.everUsSupabase;

    let authReadyResolved = false;

    window.everUsAuthReady = new Promise(resolve => {
        window.everUsResolveAuthReady = success => {
            if (authReadyResolved) return;

            authReadyResolved = true;
            resolve(success);
        };
    });

    document.documentElement.style.visibility = "hidden";

    function resolveAuth(success) {
        window.everUsResolveAuthReady(success);
    }

    function redirectTo(url) {
        resolveAuth(false);
        window.location.replace(url);
    }

    function showError(message) {
        resolveAuth(false);
        document.documentElement.style.visibility = "visible";

        const overlay = document.createElement("div");

        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: #211522;
            color: #fff9f5;
            font-family: Arial, sans-serif;
            text-align: center;
            line-height: 1.7;
        `;

        overlay.textContent = message;
        document.body.appendChild(overlay);
    }

    async function protectPage() {
        if (!supabase) {
            showError(
                "EverUs could not connect to its authentication service. Please refresh the page."
            );
            return;
        }

        try {
            const {
                data: sessionData,
                error: sessionError
            } = await supabase.auth.getSession();

            if (sessionError) throw sessionError;

            const session = sessionData.session;

            if (!session) {
                redirectTo(LANDING_URL);
                return;
            }

            const {
                data: userData,
                error: userError
            } = await supabase.auth.getUser();

            if (userError) throw userError;

            const user = userData.user;

            if (!user || !user.email_confirmed_at) {
                redirectTo(LOGIN_URL);
                return;
            }

            const {
                data: membership,
                error: membershipError
            } = await supabase
                .from("couple_members")
                .select("couple_id, display_name, member_role")
                .eq("user_id", user.id)
                .maybeSingle();

            if (membershipError) throw membershipError;

            if (!membership) {
                redirectTo(LOGIN_URL);
                return;
            }

            window.everUsCurrentUser = user;
            window.everUsMembership = membership;
            window.everUsCoupleId = membership.couple_id;

            resolveAuth(true);

            document.documentElement.style.visibility = "visible";

        } catch (error) {
            console.error("EverUs authentication error:", error);

            showError(
                "We couldn't verify your EverUs session. Check your internet connection and refresh the page."
            );
        }
    }

    supabase?.auth?.onAuthStateChange(event => {
        if (event === "SIGNED_OUT") {
            redirectTo(LANDING_URL);
        }
    });

    protectPage();

})();
