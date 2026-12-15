
/* =========================================
   EVERUS — ACCOUNT CONNECTION
   Supabase account details and sign-out
========================================= */

(function () {
    "use strict";

    const supabase = window.everUsSupabase;

    const elements = {
        avatar: document.getElementById("accountAvatar"),
        name: document.getElementById("accountDisplayName"),
        email: document.getElementById("accountEmail"),
        role: document.getElementById("accountRole"),
        connection: document.getElementById("accountConnection"),
        feedback: document.getElementById("accountFeedback"),
        indicator: document.getElementById("accountConnectionIndicator"),
        signOut: document.getElementById("accountSignOut")
    };

    function setText(element, value) {
        if (element) {
            element.textContent = value;
        }
    }

    function setConnectionStatus(connected) {
        setText(
            elements.connection,
            connected
                ? "You're part of our little world."
                : "Your shared world is waiting."
        );

        setText(
            elements.feedback,
            connected
                ? "Your account is connected to your shared EverUs space."
                : "This account hasn't joined an EverUs space yet."
        );

        if (elements.indicator) {
            elements.indicator.style.backgroundColor =
                connected ? "#8ba98a" : "#c99eaf";

            elements.indicator.style.boxShadow = connected
                ? "0 0 0 4px rgba(139, 169, 138, .13)"
                : "0 0 0 4px rgba(201, 158, 175, .13)";

            elements.indicator.setAttribute(
                "aria-label",
                connected ? "Connected" : "Not connected"
            );
        }
    }

    async function loadAccount() {
        if (!supabase) {
            setText(elements.name, "Unavailable");
            setText(elements.email, "Unavailable");
            setText(elements.role, "Unavailable");
            setConnectionStatus(false);
            setText(elements.feedback, "The account service is unavailable. Please refresh.");
            return;
        }

        try {
            const { data: userData, error: userError } =
                await supabase.auth.getUser();

            if (userError) throw userError;

            const user = userData.user;

            if (!user) {
                window.location.replace("../register.html");
                return;
            }

            const { data: membership, error: membershipError } =
                await supabase
                    .from("couple_members")
                    .select("couple_id, display_name, member_role")
                    .eq("user_id", user.id)
                    .maybeSingle();

            if (membershipError) throw membershipError;

            const displayName =
                membership?.display_name || "EverUs member";

            setText(elements.name, displayName);
            setText(elements.email, user.email || "Email unavailable");

            setText(
                elements.avatar,
                displayName.trim().charAt(0).toUpperCase() || "♡"
            );

            setText(
                elements.role,
                membership?.member_role === "owner"
                    ? "The one who created this space"
                    : membership?.member_role === "partner"
                        ? "The other half"
                        : "Member"
            );

            setConnectionStatus(Boolean(membership?.couple_id));

        } catch (error) {
            console.error("EverUs account loading error:", error);

            setText(elements.name, "Couldn't load your name");
            setText(elements.email, "Please refresh the page");
            setText(elements.role, "Unavailable");
            setConnectionStatus(false);
            setText(
                elements.feedback,
                "We couldn't retrieve your account details. Please check your connection and refresh."
            );
        }
    }

    elements.signOut?.addEventListener("click", async function () {
        if (!supabase) return;

        const confirmed = window.confirm(
            "Would you like to sign out of EverUs on this device?"
        );

        if (!confirmed) return;

        elements.signOut.disabled = true;
        elements.signOut.textContent = "Signing out...";

        try {
            const { error } = await supabase.auth.signOut();

            if (error) throw error;

            window.location.replace("../register.html");

        } catch (error) {
            console.error("EverUs sign-out error:", error);

            setText(
                elements.feedback,
                "We couldn't sign you out. Please try again."
            );

            elements.signOut.disabled = false;
            elements.signOut.textContent = "Sign out of this device";
        }
    });

    loadAccount();

})();
