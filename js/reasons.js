
/* ==========================================================
   EVERUS — REASONS I LOVE YOU
   Shared Supabase reasons for Simon & Leslie
   Both partners can view all reasons.
   Each partner manages only their own reasons.
========================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    /* ======================================================
       1. ORIGINAL 30 DAILY REASONS
    ====================================================== */

    const originalReasons = [
        {
            title: "You make ordinary moments feel extraordinary.",
            text: "There is something about having you in my life that makes even the simplest days feel worth remembering. You make my world softer, warmer and so much more beautiful."
        },
        {
            title: "Your heart is one of my favourite places.",
            text: "I love the kindness in you, the tenderness you carry and the beautiful way you make room for the people you love. Your heart is precious to me."
        },
        {
            title: "You make me look forward to tomorrow.",
            text: "Knowing that I get another day to love you, learn you and build something beautiful with you makes the future feel like a place I cannot wait to reach."
        },
        {
            title: "You are beautiful in ways words cannot explain.",
            text: "It is not only the way you look. It is your spirit, your little expressions, your thoughts and the way you exist. There is a beauty in you that reaches much deeper."
        },
        {
            title: "You make distance feel worth overcoming.",
            text: "Even when we cannot be beside each other, my heart knows where it belongs. You remind me that something meaningful is worth being patient for."
        },
        {
            title: "I love the person I get to be with you.",
            text: "You inspire me to grow, to listen better, to love more gently and to become someone who can give you the kind of love you deserve."
        },
        {
            title: "Your smile stays with me.",
            text: "Sometimes a single thought of your smile is enough to soften a difficult day. I wish I could collect every smile and keep them close forever."
        },
        {
            title: "You are my favourite thought.",
            text: "In the middle of a busy day, my mind finds its way back to you. Not because it has to, but because thinking of you feels like coming home."
        },
        {
            title: "You deserve a love that feels safe.",
            text: "I love that I get to keep learning how to be that safe place for you. I want you to feel heard, respected, appreciated and cherished beside me."
        },
        {
            title: "You make my world feel less lonely.",
            text: "Your presence has a way of making life feel warmer. Even in moments when we are apart, the thought of us reminds me that I am not walking through life alone."
        },
        {
            title: "I admire the woman you are becoming.",
            text: "I love watching you grow into yourself. Your dreams matter to me, your happiness matters to me, and I want to keep cheering for every beautiful thing ahead of you."
        },
        {
            title: "You are worth every gentle effort.",
            text: "I never want love to be only something I say. I want you to experience it through my patience, my consistency, my honesty and the little things I do."
        },
        {
            title: "You make love feel like a beautiful choice.",
            text: "Loving you reminds me that the best relationships are built through little decisions: to understand, to forgive, to show up and to keep choosing each other."
        },
        {
            title: "I love your little ways.",
            text: "The things you might not even notice about yourself are often the things I treasure most. Your habits, your expressions and the little details that make you uniquely you."
        },
        {
            title: "You give my dreams a sweeter meaning.",
            text: "When I imagine the life I want to build, it becomes more beautiful when I picture sharing it with you. I want us to celebrate the little wins and the big ones together."
        },
        {
            title: "You deserve to be reminded that you are enough.",
            text: "You do not have to earn my affection by being perfect. I want to love you through your bright days, your uncertain days and every ordinary day in between."
        },
        {
            title: "I love how much there is still to discover about you.",
            text: "There are always new stories to hear, new dreams to understand and new sides of you to fall in love with. I never want to stop being curious about you."
        },
        {
            title: "You make tenderness feel powerful.",
            text: "There is strength in being gentle, in caring deeply and in letting someone matter. I see that beauty in you, and I never want to take it for granted."
        },
        {
            title: "You are the person I want to share the little things with.",
            text: "The funny moments, the unexpected news, the quiet evenings and the random thoughts. I want you to be part of the ordinary details that make up my life."
        },
        {
            title: "I love that our story is still unfolding.",
            text: "We have so many conversations ahead, so many memories to create and so many places our love can grow. I am grateful that I get to write this story with you."
        },
        {
            title: "You make me believe in beautiful beginnings.",
            text: "Every day gives us another chance to understand each other better and create something meaningful. I am happy that our story is not finished being written."
        },
        {
            title: "I love your strength, even when you feel tired.",
            text: "You do not have to be strong every moment. I admire the way you keep going, and I hope you always know that you can rest, breathe and be yourself with me."
        },
        {
            title: "You make my heart feel at home.",
            text: "Home is not always a place. Sometimes it is a voice, a familiar presence or the thought of someone who makes you feel understood. You are that feeling to me."
        },
        {
            title: "I want to keep learning how to love you better.",
            text: "I know love is not about knowing everything already. It is about listening, being willing to grow and caring enough to keep learning what makes your heart feel loved."
        },
        {
            title: "Your happiness matters to me.",
            text: "I want to celebrate the things that light you up, support the things you care about and make space for the dreams that belong to you."
        },
        {
            title: "I love the future when I imagine it with you.",
            text: "I look forward to the laughter, the shared routines, the adventures and even the quiet moments. I want a future where we keep finding joy in being together."
        },
        {
            title: "You are not difficult to love.",
            text: "You are human, with feelings, needs, hopes and imperfect days. None of that makes you less deserving of patience, tenderness or a love that takes you seriously."
        },
        {
            title: "You remind me that the little things are everything.",
            text: "A thoughtful message, a shared laugh, a moment of reassurance or simply knowing we are there for each other. These little things are how a beautiful love is built."
        },
        {
            title: "I am grateful that life brought me to you.",
            text: "Of all the people I could have met, I am thankful that our paths crossed. I do not want to treat the chance to know and love you as something ordinary."
        },
        {
            title: "There will always be another reason to choose you.",
            text: "Not because every day will be perfect, but because what we are building matters to me. I want to keep showing up, growing with you and loving you with intention."
        }
    ];

    /* ======================================================
       2. WAIT FOR SUPABASE AUTHENTICATION
    ====================================================== */

    try {
        if (window.everUsAuthReady) {
            const authenticated = await window.everUsAuthReady;
            if (authenticated === false) return;
        }

        const supabase = window.everUsSupabase;
        const user = window.everUsCurrentUser;
        const membership = window.everUsMembership;

        if (!supabase || !user || !membership || !membership.couple_id) {
            console.error("EverUs Reasons: Authentication or couple membership is unavailable.");
            return;
        }

        const coupleId = membership.couple_id;
        const currentUserId = user.id;

        let sharedReasons = [];
        let isSaving = false;

        /* ==================================================
           3. PAGE ELEMENTS
        ================================================== */

        const titleElement = document.getElementById("dailyReasonTitle");
        const textElement = document.getElementById("dailyReasonText");
        const numberElement = document.getElementById("reasonNumber");
        const dayElement = document.getElementById("reasonDay");
        const dateElement = document.getElementById("reasonDate");
        const dailyCard = document.getElementById("dailyReasonCard");

        if (!titleElement || !textElement) return;

        /* ==================================================
           4. ADD SHARED REASONS SECTION
        ================================================== */

        const dailySection = document.querySelector(".daily-reason-section");

        if (!dailySection) return;

        const reasonsSection = document.createElement("section");
        reasonsSection.id = "sharedReasonsSection";

        reasonsSection.innerHTML = `
            <div class="everus-reasons-wrap">

                <div class="everus-reasons-heading">
                    <span class="reasons-overline">OUR GROWING COLLECTION</span>
                    <h2>More reasons to love you.</h2>
                    <p>
                        Every little thing that makes our love special
                        deserves a place here.
                    </p>
                </div>

                <div class="everus-reasons-form-card">
                    <div class="everus-reasons-form-heading">
                        <span class="reasons-overline">ADD A LITTLE LOVE</span>
                        <h3>What is another reason?</h3>
                        <p>Write something beautiful that you want to remember.</p>
                    </div>

                    <form id="addReasonForm">
                        <label for="newReasonTitle">Reason title</label>
                        <input
                            type="text"
                            id="newReasonTitle"
                            maxlength="180"
                            placeholder="I love the way you..."
                            required
                        >

                        <label for="newReasonText">Tell us a little more</label>
                        <textarea
                            id="newReasonText"
                            maxlength="1500"
                            rows="4"
                            placeholder="Write why this means so much to you..."
                            required
                        ></textarea>

                        <div class="everus-reasons-form-bottom">
                            <span id="reasonCharacterCount">0 / 1500</span>
                            <button type="submit" id="saveReasonButton">
                                Add to our reasons
                            </button>
                        </div>

                        <p id="reasonFormMessage" role="status"></p>
                    </form>
                </div>

                <div class="everus-reasons-library-heading">
                    <div>
                        <span class="reasons-overline">MADE WITH LOVE</span>
                        <h3>Our reasons collection</h3>
                    </div>
                    <span id="sharedReasonCount">Loading...</span>
                </div>

                <div id="sharedReasonsList" aria-live="polite">
                    <p class="everus-reasons-loading">Loading our reasons...</p>
                </div>

            </div>
        `;

        dailySection.insertAdjacentElement("afterend", reasonsSection);

        /* ==================================================
           5. ADD SCOPED STYLING
        ================================================== */

        const style = document.createElement("style");

        style.textContent = `
            #sharedReasonsSection {
                width: 100%;
                padding: 55px 20px 65px;
            }

            #sharedReasonsSection * {
                box-sizing: border-box;
            }

            .everus-reasons-wrap {
                width: 100%;
                max-width: 920px;
                margin: 0 auto;
            }

            .everus-reasons-heading {
                text-align: center;
                margin-bottom: 35px;
            }

            .everus-reasons-heading h2,
            .everus-reasons-form-heading h3,
            .everus-reasons-library-heading h3 {
                font-family: "Playfair Display", serif;
                color: #593b48;
            }

            .everus-reasons-heading h2 {
                font-size: clamp(28px, 4vw, 38px);
                margin: 12px 0;
            }

            .everus-reasons-heading p,
            .everus-reasons-form-heading p {
                color: #796b73;
                line-height: 1.7;
            }

            .everus-reasons-form-card {
                background: #fff9f5;
                border: 1px solid #f0dfe3;
                border-radius: 18px;
                padding: 30px;
                margin-bottom: 45px;
                box-shadow: 0 10px 35px rgba(50, 25, 42, 0.045);
            }

            .everus-reasons-form-heading {
                margin-bottom: 22px;
            }

            .everus-reasons-form-heading h3 {
                font-size: 25px;
                margin: 9px 0;
            }

            #addReasonForm {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }

            #addReasonForm label {
                font-size: 13px;
                font-weight: 700;
                color: #593b48;
                margin-top: 8px;
            }

            #addReasonForm input,
            #addReasonForm textarea {
                width: 100%;
                padding: 14px 15px;
                border: 1px solid #e9d8dd;
                border-radius: 10px;
                background: #ffffff;
                color: #29252a;
                font: inherit;
                outline: none;
                resize: vertical;
                transition: border-color .2s, box-shadow .2s;
            }

            #addReasonForm input:focus,
            #addReasonForm textarea:focus {
                border-color: #a8798e;
                box-shadow: 0 0 0 3px rgba(168, 121, 142, .12);
            }

            .everus-reasons-form-bottom {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-top: 8px;
            }

            #reasonCharacterCount {
                color: #97858d;
                font-size: 12px;
            }

            #saveReasonButton,
            .everus-reason-action {
                border: 0;
                border-radius: 9px;
                padding: 12px 19px;
                background: #593b48;
                color: white;
                font: inherit;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                transition: opacity .2s, transform .2s;
            }

            #saveReasonButton:hover,
            .everus-reason-action:hover {
                opacity: .88;
                transform: translateY(-1px);
            }

            #saveReasonButton:disabled {
                opacity: .55;
                cursor: wait;
            }

            #reasonFormMessage {
                min-height: 18px;
                margin: 5px 0 0;
                font-size: 13px;
                color: #593b48;
            }

            .everus-reasons-library-heading {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 20px;
            }

            .everus-reasons-library-heading h3 {
                font-size: 27px;
                margin: 8px 0 0;
            }

            #sharedReasonCount {
                color: #927985;
                font-size: 13px;
                white-space: nowrap;
            }

            #sharedReasonsList {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 17px;
            }

            .everus-reason-item {
                background: #ffffff;
                border: 1px solid #f0e2e5;
                border-radius: 14px;
                padding: 22px;
                box-shadow: 0 6px 20px rgba(50, 25, 42, .035);
                min-width: 0;
            }

            .everus-reason-item h4 {
                font-family: "Playfair Display", serif;
                font-size: 19px;
                line-height: 1.45;
                color: #593b48;
                margin: 0 0 10px;
                overflow-wrap: anywhere;
            }

            .everus-reason-item p {
                color: #796b73;
                font-size: 13px;
                line-height: 1.8;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                margin: 0;
            }

            .everus-reason-meta {
                color: #a08b94;
                font-size: 11px;
                margin-top: 17px;
            }

            .everus-reason-actions {
                display: flex;
                gap: 9px;
                margin-top: 15px;
                padding-top: 13px;
                border-top: 1px solid #f4eaed;
            }

            .everus-reason-action {
                padding: 8px 13px;
                font-size: 11px;
            }

            .everus-reason-action.delete {
                background: #f7e9ed;
                color: #805365;
            }

            .everus-reasons-loading,
            .everus-reasons-empty,
            .everus-reasons-error {
                grid-column: 1 / -1;
                padding: 25px;
                text-align: center;
                color: #927985;
                background: #fff9f5;
                border-radius: 12px;
                line-height: 1.7;
            }

            @media (max-width: 650px) {
                #sharedReasonsSection {
                    padding: 40px 14px 50px;
                }

                .everus-reasons-form-card {
                    padding: 21px 17px;
                }

                #sharedReasonsList {
                    grid-template-columns: 1fr;
                }

                .everus-reasons-library-heading {
                    align-items: flex-start;
                }

                .everus-reasons-library-heading h3 {
                    font-size: 23px;
                }

                .everus-reasons-form-bottom {
                    align-items: flex-start;
                    flex-direction: column;
                }

                #saveReasonButton {
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(style);

        /* ==================================================
           6. DATE AND DAILY REASON
        ================================================== */

        function getDayOfYear() {
            const now = new Date();

            const startOfYear = new Date(
                now.getFullYear(), 0, 0
            );

            const today = new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate()
            );

            return Math.floor(
                (today - startOfYear) / 86400000
            );
        }

        function updateDailyReason() {
            const allReasons = [
                ...originalReasons,
                ...sharedReasons.map(reason => ({
                    title: reason.title,
                    text: reason.body
                }))
            ];

            if (!allReasons.length) return;

            const dayOfYear = getDayOfYear();

            const reasonIndex =
                (dayOfYear - 1) % allReasons.length;

            const selectedReason = allReasons[reasonIndex];

            const now = new Date();

            const formattedDate = now.toLocaleDateString("en-KE", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });

            titleElement.textContent = selectedReason.title;
            textElement.textContent = selectedReason.text;

            if (numberElement) {
                numberElement.textContent =
                    String(reasonIndex + 1).padStart(2, "0");
            }

            if (dayElement) {
                dayElement.textContent =
                    `REASON ${String(reasonIndex + 1).padStart(2, "0")}`;
            }

            if (dateElement) {
                dateElement.textContent = formattedDate;
            }

            if (dailyCard) {
                dailyCard.classList.add("reason-is-visible");
            }
        }

        /* ==================================================
           7. FORM ELEMENTS
        ================================================== */

        const form = document.getElementById("addReasonForm");
        const reasonTitleInput = document.getElementById("newReasonTitle");
        const reasonTextInput = document.getElementById("newReasonText");
        const saveButton = document.getElementById("saveReasonButton");
        const formMessage = document.getElementById("reasonFormMessage");
        const characterCount = document.getElementById("reasonCharacterCount");
        const reasonsList = document.getElementById("sharedReasonsList");
        const reasonCount = document.getElementById("sharedReasonCount");

        reasonTextInput.addEventListener("input", () => {
            characterCount.textContent =
                `${reasonTextInput.value.length} / 1500`;
        });

        function showFormMessage(message, isError = false) {
            formMessage.textContent = message;
            formMessage.style.color = isError ? "#a13d54" : "#593b48";
        }

        /* ==================================================
           8. DISPLAY SHARED REASONS
        ================================================== */

        function createReasonCard(reason) {
            const card = document.createElement("article");
            card.className = "everus-reason-item";

            const title = document.createElement("h4");
            title.textContent = reason.title;

            const body = document.createElement("p");
            body.textContent = reason.body;

            const meta = document.createElement("div");
            meta.className = "everus-reason-meta";

            const isOwner = reason.created_by === currentUserId;

            meta.textContent = isOwner
                ? "Added by you"
                : "Added by your partner";

            card.append(title, body, meta);

            if (isOwner) {
                const actions = document.createElement("div");
                actions.className = "everus-reason-actions";

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "everus-reason-action";
                editButton.textContent = "Edit";

                editButton.addEventListener("click", () => {
                    editReason(reason);
                });

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "everus-reason-action delete";
                deleteButton.textContent = "Delete";

                deleteButton.addEventListener("click", () => {
                    deleteReason(reason);
                });

                actions.append(editButton, deleteButton);
                card.appendChild(actions);
            }

            return card;
        }

        function renderReasons() {
            reasonsList.replaceChildren();

            reasonCount.textContent =
                `${sharedReasons.length} ${sharedReasons.length === 1 ? "reason" : "reasons"}`;

            if (sharedReasons.length === 0) {
                const empty = document.createElement("div");
                empty.className = "everus-reasons-empty";
                empty.textContent =
                    "Your shared collection is waiting for its first personal reason. Add one above.";
                reasonsList.appendChild(empty);
                return;
            }

            sharedReasons.forEach(reason => {
                reasonsList.appendChild(createReasonCard(reason));
            });
        }

        /* ==================================================
           9. LOAD REASONS FROM SUPABASE
        ================================================== */

        async function loadReasons() {
            const { data, error } = await supabase
                .from("love_reasons")
                .select("id, couple_id, title, body, created_by, created_at, updated_at")
                .eq("couple_id", coupleId)
                .order("created_at", { ascending: true })
                .order("id", { ascending: true });

            if (error) {
                console.error("EverUs Reasons load error:", error);

                reasonsList.innerHTML = "";

                const errorMessage = document.createElement("div");
                errorMessage.className = "everus-reasons-error";
                errorMessage.textContent =
                    "We couldn't load your shared reasons. Please refresh the page and try again.";

                reasonsList.appendChild(errorMessage);
                return;
            }

            sharedReasons = data || [];

            renderReasons();
            updateDailyReason();
        }

        /* ==================================================
           10. ADD A REASON
        ================================================== */

        form.addEventListener("submit", async event => {
            event.preventDefault();

            if (isSaving) return;

            const title = reasonTitleInput.value.trim();
            const body = reasonTextInput.value.trim();

            if (title.length < 3) {
                showFormMessage(
                    "Please write a slightly longer reason title.",
                    true
                );
                return;
            }

            if (body.length < 3) {
                showFormMessage(
                    "Please add a little more to your reason.",
                    true
                );
                return;
            }

            if (title.length > 180 || body.length > 1500) {
                showFormMessage(
                    "Your reason is longer than the allowed limit.",
                    true
                );
                return;
            }

            isSaving = true;
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

            const { error } = await supabase
                .from("love_reasons")
                .insert({
                    couple_id: coupleId,
                    title,
                    body,
                    created_by: currentUserId
                });

            isSaving = false;
            saveButton.disabled = false;
            saveButton.textContent = "Add to our reasons";

            if (error) {
                console.error("EverUs Reasons save error:", error);

                showFormMessage(
                    "Your reason could not be saved. Please try again.",
                    true
                );
                return;
            }

            form.reset();
            characterCount.textContent = "0 / 1500";

            showFormMessage("Your reason has been added to our collection.");

            await loadReasons();
        });

        /* ==================================================
           11. EDIT YOUR OWN REASON
        ================================================== */

        async function editReason(reason) {
            if (reason.created_by !== currentUserId) {
                return;
            }

            const newTitle = window.prompt(
                "Edit your reason title:",
                reason.title
            );

            if (newTitle === null) return;

            const newBody = window.prompt(
                "Edit your reason message:",
                reason.body
            );

            if (newBody === null) return;

            const title = newTitle.trim();
            const body = newBody.trim();

            if (title.length < 3 || title.length > 180) {
                window.alert("The title must be between 3 and 180 characters.");
                return;
            }

            if (body.length < 3 || body.length > 1500) {
                window.alert("The message must be between 3 and 1500 characters.");
                return;
            }

            const { error } = await supabase
                .from("love_reasons")
                .update({
                    title,
                    body,
                    updated_at: new Date().toISOString()
                })
                .eq("id", reason.id)
                .eq("couple_id", coupleId)
                .eq("created_by", currentUserId);

            if (error) {
                console.error("EverUs Reasons update error:", error);
                window.alert("Your reason could not be updated. Please try again.");
                return;
            }

            await loadReasons();
        }

        /* ==================================================
           12. DELETE YOUR OWN REASON
        ================================================== */

        async function deleteReason(reason) {
            if (reason.created_by !== currentUserId) {
                return;
            }

            const confirmed = window.confirm(
                "Are you sure you want to remove this reason from your shared collection?"
            );

            if (!confirmed) return;

            const { error } = await supabase
                .from("love_reasons")
                .delete()
                .eq("id", reason.id)
                .eq("couple_id", coupleId)
                .eq("created_by", currentUserId);

            if (error) {
                console.error("EverUs Reasons delete error:", error);
                window.alert("Your reason could not be deleted. Please try again.");
                return;
            }

            await loadReasons();
        }

        /* ==================================================
           13. REALTIME SHARED UPDATES
        ================================================== */

        const reasonsChannel = supabase
            .channel(`everus-reasons-${coupleId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "love_reasons",
                    filter: `couple_id=eq.${coupleId}`
                },
                async () => {
                    await loadReasons();
                }
            )
            .subscribe(status => {
                if (status === "CHANNEL_ERROR") {
                    console.error("EverUs Reasons realtime connection failed.");
                }
            });

        /* ==================================================
           14. INITIAL PAGE LOAD
        ================================================== */

        updateDailyReason();
        await loadReasons();

        console.log("EverUs Reasons is connected to Supabase.");

        // Keep the realtime channel alive for this page.
        window.everUsReasonsChannel = reasonsChannel;

    } catch (error) {
        console.error("EverUs Reasons initialization error:", error);
    }
});
