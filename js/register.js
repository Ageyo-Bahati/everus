
/* =========================================
   EVERUS — AUTHENTICATION & COUPLE PAIRING
   Supabase JS v2
========================================= */

(() => {
    "use strict";

    const supabase = window.everUsSupabase;

    if (!supabase) {
        console.error("EverUs: Supabase client is unavailable.");
        return;
    }

    const $ = id => document.getElementById(id);
    const LOGIN_URL = new URL("login.html", window.location.href).href;
    const DASHBOARD_URL = new URL("dashboard.html", window.location.href).href;
    const LANDING_URL = new URL("index.html", window.location.href).href;

    const views = [
        "loginView",
        "signupView",
        "verifyView",
        "setupView",
        "invitationView",
        "recoveryView",
        "pairedView"
    ];

    let currentEmail = "";
    let passwordRecoveryMode = false;

    function showView(viewId) {
        views.forEach(id => {
            const element = $(id);
            if (element) element.hidden = id !== viewId;
        });

        clearMessage();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showMessage(message, type = "info") {
        const element = $("statusMessage");
        if (!element) return;

        element.textContent = message;
        element.className = `status-message ${type}`;
        element.hidden = false;
    }

    function clearMessage() {
        const element = $("statusMessage");
        if (!element) return;

        element.hidden = true;
        element.textContent = "";
        element.className = "status-message";
    }

    function setLoading(buttonId, loading, loadingText = "Please wait...") {
        const button = $(buttonId);
        if (!button) return;

        if (loading) {
            if (!button.dataset.originalText) {
                button.dataset.originalText = button.textContent;
            }

            button.textContent = loadingText;
            button.disabled = true;
        } else {
            button.textContent =
                button.dataset.originalText || button.textContent;

            button.disabled = false;
        }
    }

    function friendlyError(error) {
        const message =
            error?.message || "Something went wrong. Please try again.";

        if (message.toLowerCase().includes("invalid login credentials")) {
            return "The email or password is incorrect.";
        }

        if (message.toLowerCase().includes("email not confirmed")) {
            return "Please verify your email address before signing in.";
        }

        if (message.toLowerCase().includes("user already registered")) {
            return "An account with this email already exists. Please sign in instead.";
        }

        if (message.toLowerCase().includes("password")) {
            return message;
        }

        return message;
    }

    function normalizeName(value) {
        return String(value || "").trim().replace(/\s+/g, " ");
    }

    function getDisplayName(user) {
        return normalizeName(user?.user_metadata?.display_name);
    }

    async function getCurrentUser() {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        return data.user;
    }

    async function getMembership(userId) {
        const { data, error } = await supabase
            .from("couple_members")
            .select("couple_id, display_name, member_role")
            .eq("user_id", userId)
            .maybeSingle();

        if (error) throw error;

        return data;
    }

    function goToDashboard() {
        window.location.replace(DASHBOARD_URL);
    }

    async function refreshAccountState(options = {}) {
        const redirectPaired = options.redirectPaired !== false;

        try {
            const user = await getCurrentUser();

            if (!user) {
                showView("loginView");
                return;
            }

            if (!user.email_confirmed_at) {
                currentEmail = user.email || "";
                $("verificationEmail").textContent = currentEmail;
                showView("verifyView");
                return;
            }

            const membership = await getMembership(user.id);

            if (membership) {
                if (redirectPaired) {
                    goToDashboard();
                    return;
                }

                showView("pairedView");
                return;
            }

            const name = getDisplayName(user);

            $("createDisplayName").value = name;
            $("joinDisplayName").value = name;

            showView("setupView");

        } catch (error) {
            console.error("EverUs account check:", error);
            showView("loginView");
            showMessage(friendlyError(error), "error");
        }
    }

    /* -------------------------------------
       VIEW NAVIGATION
    ------------------------------------- */

    document.querySelectorAll("[data-show]").forEach(button => {
        button.addEventListener("click", () => {
            showView(button.dataset.show);
        });
    });

    /* -------------------------------------
       SIGN UP
    ------------------------------------- */

    $("signupForm").addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const displayName = normalizeName($("signupName").value);
        const email = $("signupEmail").value.trim().toLowerCase();
        const password = $("signupPassword").value;
        const confirmPassword = $("signupPasswordConfirm").value;

        if (displayName.length < 2) {
            showMessage("Please enter your name.", "error");
            return;
        }

        if (password.length < 8) {
            showMessage(
                "Your password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Your passwords do not match.", "error");
            return;
        }

        setLoading("signupButton", true, "Creating account...");

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: LOGIN_URL,
                    data: {
                        display_name: displayName
                    }
                }
            });

            if (error) throw error;

            currentEmail = email;

            if (data.session) {
                await refreshAccountState({
                    redirectPaired: false
                });

                showMessage(
                    "Your account has been created.",
                    "success"
                );
            } else {
                $("verificationEmail").textContent = email;
                showView("verifyView");

                showMessage(
                    "Your account has been registered. Please verify your email before continuing.",
                    "success"
                );
            }

        } catch (error) {
            console.error("EverUs registration:", error);
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("signupButton", false);
        }
    });

    /* -------------------------------------
       LOGIN
    ------------------------------------- */

    $("loginForm").addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const email = $("loginEmail").value.trim().toLowerCase();
        const password = $("loginPassword").value;

        setLoading("loginButton", true, "Signing in...");

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            await refreshAccountState({
                redirectPaired: true
            });

        } catch (error) {
            console.error("EverUs login:", error);
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("loginButton", false);
        }
    });

    /* -------------------------------------
       RESEND VERIFICATION
    ------------------------------------- */

    $("resendVerificationButton").addEventListener("click", async () => {
        clearMessage();

        if (!currentEmail) {
            showMessage(
                "Enter your email address by signing in or registering again.",
                "error"
            );
            return;
        }

        setLoading("resendVerificationButton", true, "Sending...");

        try {
            const { error } = await supabase.auth.resend({
                type: "signup",
                email: currentEmail,
                options: {
                    emailRedirectTo: LOGIN_URL
                }
            });

            if (error) throw error;

            showMessage(
                "A new verification email has been sent.",
                "success"
            );

        } catch (error) {
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("resendVerificationButton", false);
        }
    });

    /* -------------------------------------
       FORGOT PASSWORD
    ------------------------------------- */

    $("forgotPasswordButton").addEventListener("click", async () => {
        const email = $("loginEmail").value.trim().toLowerCase();

        if (!email) {
            showMessage(
                "Enter your email address first, then select Forgot your password.",
                "error"
            );
            $("loginEmail").focus();
            return;
        }

        try {
            const { error } =
                await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: LOGIN_URL
                });

            if (error) throw error;

            showMessage(
                "If an account exists for this email, a password recovery link has been sent.",
                "success"
            );

        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    });

    /* -------------------------------------
       PASSWORD RECOVERY
    ------------------------------------- */

    $("recoveryForm").addEventListener("submit", async event => {
        event.preventDefault();

        const password = $("newPassword").value;
        const confirmPassword = $("confirmNewPassword").value;

        if (password.length < 8) {
            showMessage(
                "Your password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Your passwords do not match.", "error");
            return;
        }

        setLoading("recoveryButton", true, "Updating...");

        try {
            const { error } = await supabase.auth.updateUser({
                password
            });

            if (error) throw error;

            passwordRecoveryMode = false;

            showView("loginView");
            showMessage(
                "Your password has been updated. Please sign in.",
                "success"
            );

        } catch (error) {
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("recoveryButton", false);
        }
    });

    /* -------------------------------------
       CREATE COUPLE SPACE
    ------------------------------------- */

    $("createCoupleForm").addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const coupleName = normalizeName($("coupleName").value);
        const displayName = normalizeName($("createDisplayName").value);

        if (displayName.length < 2) {
            showMessage("Please enter your name.", "error");
            return;
        }

        setLoading(
            "createCoupleButton",
            true,
            "Creating your world..."
        );

        try {
            const { data, error } = await supabase.rpc(
                "create_couple_space",
                {
                    p_couple_name: coupleName,
                    p_display_name: displayName
                }
            );

            if (error) throw error;

            if (!data?.invitation_code) {
                throw new Error(
                    "The couple space was created, but no invitation code was returned. Please contact support before trying again."
                );
            }

            $("invitationCodeDisplay").textContent =
                data.invitation_code;

            const expiry = data.expires_at
                ? new Date(data.expires_at).toLocaleString()
                : "7 days";

            $("invitationExpiry").textContent =
                `This invitation expires: ${expiry}`;

            showView("invitationView");

        } catch (error) {
            console.error("EverUs create couple:", error);
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("createCoupleButton", false);
        }
    });

    /* -------------------------------------
       JOIN COUPLE SPACE
    ------------------------------------- */

    $("joinCoupleForm").addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const displayName = normalizeName($("joinDisplayName").value);

        const invitationCode = $("invitationCode").value
            .trim()
            .replace(/\s+/g, "")
            .toUpperCase();

        if (displayName.length < 2) {
            showMessage("Please enter your name.", "error");
            return;
        }

        if (!invitationCode) {
            showMessage("Please enter your invitation code.", "error");
            return;
        }

        setLoading(
            "joinCoupleButton",
            true,
            "Joining your world..."
        );

        try {
            const { data, error } = await supabase.rpc(
                "join_couple_space",
                {
                    p_invite_code: invitationCode,
                    p_display_name: displayName
                }
            );

            if (error) throw error;

            if (!data?.joined) {
                throw new Error(
                    "The invitation could not be completed."
                );
            }

            goToDashboard();

        } catch (error) {
            console.error("EverUs join couple:", error);
            showMessage(friendlyError(error), "error");
        } finally {
            setLoading("joinCoupleButton", false);
        }
    });

    /* -------------------------------------
       COPY INVITATION
    ------------------------------------- */

    $("copyInvitationButton").addEventListener("click", async () => {
        const code = $("invitationCodeDisplay").textContent;

        try {
            await navigator.clipboard.writeText(code);

            showMessage(
                "Your invitation code has been copied.",
                "success"
            );
        } catch {
            showMessage(
                "Please select and copy the invitation code manually.",
                "error"
            );
        }
    });

    /* -------------------------------------
       SIGN OUT
    ------------------------------------- */

    $("signOutButton").addEventListener("click", async () => {
        setLoading("signOutButton", true, "Signing out...");

        try {
            const { error } = await supabase.auth.signOut();

            if (error) throw error;

            window.location.replace(LANDING_URL);

        } catch (error) {
            showMessage(friendlyError(error), "error");
            setLoading("signOutButton", false);
        }
    });

    /* -------------------------------------
       AUTHENTICATION STATE
    ------------------------------------- */

    supabase.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") {
            passwordRecoveryMode = true;
            showView("recoveryView");
        }

        if (event === "SIGNED_OUT") {
            window.location.replace(LANDING_URL);
        }
    });

    /* -------------------------------------
       INITIAL PAGE CHECK
    ------------------------------------- */

    async function initialize() {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
            window.location.hash.replace(/^#/, "")
        );

        if (params.has("error_description")) {
            showMessage(
                params.get("error_description").replace(/\+/g, " "),
                "error"
            );
        }

        const isRecovery =
            params.get("type") === "recovery" ||
            hashParams.get("type") === "recovery";

        if (isRecovery) {
            passwordRecoveryMode = true;
            showView("recoveryView");
            return;
        }

        if (passwordRecoveryMode) {
            showView("recoveryView");
            return;
        }

        const { data, error } = await supabase.auth.getSession();

        if (error) {
            showView("loginView");
            showMessage(friendlyError(error), "error");
            return;
        }

        if (data.session) {
            await refreshAccountState({
                redirectPaired: true
            });
        } else {
            showView("loginView");
        }
    }

    initialize();

})();
