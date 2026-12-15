
/* =========================================================
   EVERUS — TRUTH OR DARE
   SIMON ♥ LESLIE
   SUPABASE MULTIPLAYER ENGINE

   SENDER:
   - Chooses Truth or Dare
   - Sends challenge to partner

   RECIPIENT:
   - Receives challenge on own device
   - Answers Truth or completes/passes Dare
   - Earns points for completing the challenge

   BOTH:
   - See submitted response
   - See live scores
   - Continue with reversed turns
   - Resume unfinished game after login
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const $ = id => document.getElementById(id);
    const supabase = window.everUsSupabase;
    const GAME_TYPE = "truth-or-dare";

    const el = {
        setupScreen: $("setupScreen"),
        gameScreen: $("gameScreen"),
        completeScreen: $("completeScreen"),

        startGame: $("startGame"),
        endGame: $("endGame"),
        playAgain: $("playAgain"),

        modeButtons: document.querySelectorAll(".td-mode-card"),
        difficultyInputs: document.querySelectorAll(
            'input[name="difficulty"]'
        ),

        currentPlayer: $("currentPlayer"),
        roundNumber: $("roundNumber"),

        simonScore: $("simonScore"),
        leslieScore: $("leslieScore"),

        challengeType: $("challengeType"),
        challengeTitle: $("challengeTitle"),
        challengeText: $("challengeText"),

        chooseTruth: $("chooseTruth"),
        chooseDare: $("chooseDare"),

        responseArea: $("responseArea"),
        playerResponse: $("playerResponse"),
        responseLabel: $("responseLabel"),
        submitResponse: $("submitResponse"),

        dareCompletion: $("dareCompletion"),
        darePassed: $("darePassed"),
        dareCompleted: $("dareCompleted"),

        feedbackArea: $("feedbackArea"),
        feedbackMessage: $("feedbackMessage"),
        nextTurn: $("nextTurn"),

        finalSimonScore: $("finalSimonScore"),
        finalLeslieScore: $("finalLeslieScore"),

        rulesModal: $("rulesModal"),
        openRules: $("openRules"),
        closeRules: $("closeRules"),
        closeRulesBackdrop: $("closeRulesBackdrop"),
        understoodRules: $("understoodRules")
    };

    /* =====================================================
       1. AUTHENTICATION AND ROOM STATE
    ===================================================== */

    let currentUser = null;
    let membership = null;
    let coupleId = null;

    let roomId = null;
    let roomState = null;
    let roomPlayers = [];
    let channel = null;

    let isSaving = false;
    let isJoining = false;
    let isStarting = false;
    let isRendering = false;

    let game = {
        mode: "both",
        difficulty: "sweet"
    };

    const difficultySettings = {
        sweet: { name: "Sweet", points: 1 },
        playful: { name: "Playful", points: 2 },
        bold: { name: "Bold", points: 3 }
    };

    /* =====================================================
       2. CHALLENGE BANK
    ===================================================== */

    const themes = [
        "your relationship",
        "your first meeting",
        "your favourite memories",
        "your romantic moments",
        "your future together",
        "your communication",
        "your personalities",
        "your little habits",
        "your private jokes",
        "your dates together",
        "your dreams",
        "your affection",
        "your adventures",
        "your trust",
        "your friendship",
        "your favourite things",
        "your everyday life",
        "your chemistry",
        "your love story",
        "your sweetest moments",
        "your funniest moments",
        "your shared experiences",
        "your future home",
        "your favourite conversations",
        "your special traditions",
        "your relationship goals",
        "your surprises",
        "your favourite qualities",
        "your emotional connection",
        "your romantic imagination",
        "your favourite places",
        "your celebrations",
        "your music and memories",
        "your inside jokes",
        "your bucket list",
        "your ideal date",
        "your little disagreements",
        "your favourite compliments",
        "your special dates",
        "your biggest adventures",
        "your favourite messages",
        "your shared dreams",
        "your personality differences",
        "your favourite gifts",
        "your favourite photographs",
        "your comfort moments",
        "your relationship milestones",
        "your favourite surprises",
        "your reasons to smile",
        "your story so far"
    ];

    const truthTemplates = [
        "What is one thing about {theme} that makes you smile?",
        "What is your favourite memory involving {theme}?",
        "What would you change about {theme} if you could?",
        "What is something you have never admitted about {theme}?",
        "What makes {theme} special to you?",
        "What is the funniest thing you remember about {theme}?",
        "What is one thing you wish we did more often involving {theme}?",
        "What is your biggest wish concerning {theme}?",
        "What is something you find adorable about {theme}?",
        "What is one detail about {theme} that you will never forget?",
        "When did you last think deeply about {theme}?",
        "What is something unexpected about {theme}?",
        "What is your favourite part of {theme}?",
        "What is something you appreciate but rarely mention about {theme}?",
        "What is one thing you would love to experience again involving {theme}?",
        "What makes you feel happiest about {theme}?",
        "What is something you secretly hope happens with {theme}?",
        "What is the most memorable moment connected to {theme}?",
        "What is one thing that always reminds you of {theme}?",
        "What is something you would never want to lose about {theme}?",
        "What is your most unexpected opinion about {theme}?",
        "What would make {theme} even more exciting?",
        "What is one thing you have learned through {theme}?",
        "What is something that makes you feel closer through {theme}?",
        "What is one question you have about {theme}?",
        "What is something you would like us to try involving {theme}?",
        "What is one thing you find difficult about {theme}?",
        "What is your happiest thought about {theme}?",
        "What is something you wish I knew about {theme}?",
        "What is a little detail about {theme} that matters to you?",
        "What is one thing you would do differently involving {theme}?",
        "What is something that makes {theme} unforgettable?",
        "What is one thing you are grateful for about {theme}?",
        "What is your dream version of {theme}?",
        "What is something you would love to surprise me with involving {theme}?",
        "What is the most romantic thought you have about {theme}?",
        "What is something you find funny about {theme}?",
        "What is one thing that makes you feel appreciated through {theme}?",
        "What is something you would like to tell me about {theme}?",
        "What is one thing you would proudly tell someone about {theme}?",
        "What is something you have been meaning to say about {theme}?",
        "What is one way {theme} has changed you?",
        "What is something you hope never changes about {theme}?",
        "What is one thing you would like to celebrate about {theme}?",
        "What is something you find exciting about {theme}?",
        "What is your most personal memory involving {theme}?",
        "What is one thing you want us to remember about {theme}?",
        "What would your younger self think about {theme}?",
        "What is something you want to understand better about {theme}?",
        "What makes you feel closest to me when it comes to {theme}?"
    ];

    const dareTemplates = [
        "Give me your most genuine compliment about {theme}.",
        "Describe {theme} using only three words.",
        "Make up a romantic nickname inspired by {theme}.",
        "Tell me a short story about {theme} in a dramatic voice.",
        "Give me a ten-second speech about why {theme} matters.",
        "Create a funny song about {theme}.",
        "Describe your dream version of {theme}.",
        "Send me a sweet message about {theme}.",
        "Act out your favourite moment involving {theme}.",
        "Make me laugh using something about {theme}.",
        "Give me your best impression of me talking about {theme}.",
        "Say something romantic without using the word love.",
        "Create a movie title inspired by {theme}.",
        "Give me a creative compliment about {theme}.",
        "Describe {theme} like you are announcing breaking news.",
        "Make up a silly award for {theme}.",
        "Tell me why {theme} deserves a celebration.",
        "Invent a new tradition involving {theme}.",
        "Describe {theme} as if it were a beautiful movie scene.",
        "Give me a dramatic explanation of {theme}.",
        "Make a promise about {theme}.",
        "Create a funny advertisement about {theme}.",
        "Tell me a joke inspired by {theme}.",
        "Give me three reasons to appreciate {theme}.",
        "Act out how you feel when you think about {theme}.",
        "Write a tiny poem about {theme}.",
        "Give me a cute voice note about {theme}.",
        "Create a secret code name for {theme}.",
        "Describe {theme} as if you were writing a love letter.",
        "Tell me what song would represent {theme} and why.",
        "Give me your best five-second dance inspired by {theme}.",
        "Make up a funny headline about {theme}.",
        "Tell me something sweet while maintaining eye contact.",
        "Create a fictional holiday celebrating {theme}.",
        "Give me a motivational speech about {theme}.",
        "Describe {theme} without using its usual name.",
        "Invent a romantic challenge involving {theme}.",
        "Give me a reason to smile about {theme}.",
        "Make a funny face representing {theme}.",
        "Tell me a compliment you have never said before.",
        "Give me a creative toast celebrating {theme}.",
        "Make up a playful rhyme about {theme}.",
        "Describe your ideal day involving {theme}.",
        "Give me a cute three-line message about {theme}.",
        "Pretend you are a news reporter covering {theme}.",
        "Share one thing you would love to experience about {theme}.",
        "Create a secret handshake or gesture inspired by {theme}.",
        "Give me your most confident smile and explain it.",
        "Make a short dramatic confession about {theme}.",
        "Invent a new game involving {theme}."
    ];

    const specialTruths = {
        sweet: [
            "What little thing do I do that makes your day better?",
            "When do you feel most loved by me?",
            "What is your favourite picture of us?",
            "What would your perfect evening together look like?",
            "What is one thing about me that makes you feel safe?",
            "What is your favourite memory of us laughing?",
            "What is one compliment you wish I heard more often?",
            "What is your favourite way to receive affection?",
            "What is one little thing you miss when we are apart?",
            "What is one thing you hope we always do together?",
            "What was your first impression of me?",
            "What is your favourite thing about my personality?",
            "What is a moment when you felt especially close to me?",
            "What is something about us that makes you proud?",
            "What is your favourite way for us to spend a quiet day?"
        ],
        playful: [
            "What is the funniest habit I have?",
            "If we entered a talent show, what would our act be?",
            "Which one of us would survive longer on a deserted island?",
            "What silly nickname would you give me?",
            "If I were a cartoon character, who would I be?",
            "What is the most ridiculous thing we could do on a date?",
            "Who is more likely to start laughing at the wrong time?",
            "If we switched personalities for a day, what would happen?",
            "What is one harmless secret you have kept from me?",
            "What would our reality show be called?",
            "Which one of us is more dramatic?",
            "What is the funniest thing you have imagined us doing?",
            "If we had a couple's theme song, what would it sound like?",
            "What silly competition should we have?",
            "What is something I do that makes you laugh uncontrollably?"
        ],
        bold: [
            "What is something you have wanted to ask me but felt shy about?",
            "What is one romantic experience you would love us to try?",
            "What makes you feel most desired and appreciated?",
            "What is one boundary you want us always to respect?",
            "What is something you want more of in our relationship?",
            "What is one fear you have about our future?",
            "What is something personal you find difficult to talk about?",
            "What is one thing you wish I understood without you explaining?",
            "What makes you feel emotionally vulnerable with me?",
            "What is one dream you have not shared with me yet?",
            "What is one way I could make you feel more valued?",
            "What is something you want us to be braver about together?",
            "What is one romantic surprise you secretly want?",
            "What is something you want to improve about our communication?",
            "What is one truth about your feelings that you want me to hear?"
        ]
    };

    const specialDares = {
        sweet: [
            "Give me your warmest smile for ten seconds.",
            "Tell me five things you appreciate about me.",
            "Send me a message that I can read whenever I miss you.",
            "Describe your favourite memory of us in a sweet voice.",
            "Give me a virtual hug for at least ten seconds.",
            "Tell me three reasons you are happy we met.",
            "Make up a cute nickname for me.",
            "Say something romantic while looking directly at me.",
            "Describe our perfect anniversary.",
            "Give me a sincere compliment.",
            "Tell me what you would write in a card for me.",
            "Make a promise for our next date.",
            "Tell me one thing you want us to do together soon.",
            "Create a tiny love poem for me.",
            "Say one thing you never want me to forget."
        ],
        playful: [
            "Do your funniest impression of me.",
            "Make me laugh without touching me.",
            "Sing a romantic song in the most ridiculous voice possible.",
            "Give me a dramatic movie-style confession.",
            "Dance for fifteen seconds without music.",
            "Invent a ridiculous couple's handshake.",
            "Speak in a funny accent for the next round.",
            "Pretend you are proposing to me using an imaginary object.",
            "Give me a funny award and explain why I deserve it.",
            "Make up a silly commercial about our relationship.",
            "Do your best celebrity impression.",
            "Create a ridiculous couple's slogan.",
            "Describe me like a sports commentator.",
            "Make up a new word that describes us.",
            "Tell me a joke and commit to making me laugh."
        ],
        bold: [
            "Tell me one thing you find irresistibly attractive about me.",
            "Give me your most heartfelt romantic confession.",
            "Describe your dream romantic date in detail.",
            "Tell me something you have been too shy to say.",
            "Give me a sincere kiss, if we are together and both comfortable.",
            "Tell me how you would plan a surprise romantic evening.",
            "Share one romantic fantasy that you feel comfortable discussing.",
            "Look into my eyes and tell me what you feel.",
            "Tell me one thing you want us to experience together.",
            "Give me a bold but respectful compliment.",
            "Describe the moment you knew I was special to you.",
            "Tell me one thing that makes our connection unique.",
            "Share a romantic wish for our future.",
            "Tell me what makes you feel closest to me.",
            "Make a heartfelt promise that you genuinely intend to keep."
        ]
    };

    const challengeBank = [];

    function buildChallengeBank() {
        ["truth", "dare"].forEach(type => {
            const templates = type === "truth"
                ? truthTemplates
                : dareTemplates;

            templates.forEach((template, templateIndex) => {
                themes.forEach((theme, themeIndex) => {
                    const difficulty = ["sweet", "playful", "bold"][
                        (templateIndex + themeIndex) % 3
                    ];

                    challengeBank.push({
                        id: `${type}-${templateIndex}-${themeIndex}`,
                        type,
                        difficulty,
                        text: template.replaceAll("{theme}", theme),
                        category: theme,
                        special: false
                    });
                });
            });
        });

        Object.keys(difficultySettings).forEach(difficulty => {
            specialTruths[difficulty].forEach((text, index) => {
                challengeBank.push({
                    id: `special-truth-${difficulty}-${index}`,
                    type: "truth",
                    difficulty,
                    text,
                    category: "Our Relationship",
                    special: true
                });
            });

            specialDares[difficulty].forEach((text, index) => {
                challengeBank.push({
                    id: `special-dare-${difficulty}-${index}`,
                    type: "dare",
                    difficulty,
                    text,
                    category: "Our Relationship",
                    special: true
                });
            });
        });
    }

    buildChallengeBank();

    /* =====================================================
       3. GENERAL HELPERS
    ===================================================== */

    function show(element) {
        if (!element) return;
        element.classList.remove("hidden");
        element.hidden = false;
    }

    function hide(element) {
        if (!element) return;
        element.classList.add("hidden");
        element.hidden = true;
    }

    function setText(element, value) {
        if (element) element.textContent = value ?? "";
    }

    function getMyPlayer() {
        return roomPlayers.find(player =>
            player.user_id === currentUser?.id
        );
    }

    function getPlayerByNumber(number) {
        return roomPlayers.find(player =>
            Number(player.player_number) === Number(number)
        );
    }

    function getPlayerName(userId) {
        const player = roomPlayers.find(item =>
            item.user_id === userId
        );

        return player?.display_name ||
            (userId === currentUser?.id
                ? membership?.display_name
                : "Your partner");
    }

    function getCurrentPlayerId() {
        return roomState?.current_player_id || null;
    }

    // The current player is the sender/challenger.
    function isMyTurn() {
        return Boolean(
            roomState &&
            currentUser &&
            roomState.current_player_id === currentUser.id
        );
    }

    function isChallengeRecipient() {
        return Boolean(
            roomState?.current_challenge &&
            currentUser &&
            roomState.current_challenge.recipient_id === currentUser.id
        );
    }

    function getPoints() {
        return difficultySettings[
            roomState?.difficulty || "sweet"
        ].points;
    }

    function setStatus(message) {
        let status = $("tdConnectionStatus");

        if (!status) {
            status = document.createElement("div");
            status.id = "tdConnectionStatus";
            status.className = "td-connection-status";
            status.setAttribute("role", "status");

            const container = document.querySelector(".td-container");
            container?.prepend(status);
        }

        status.textContent = message;
    }

    function setBusy(button, busy, originalText) {
        if (!button) return;

        button.disabled = busy;

        if (busy) {
            button.dataset.originalText = button.textContent;
            button.textContent = "Please wait...";
        } else if (button.dataset.originalText) {
            button.textContent = originalText ||
                button.dataset.originalText;
            delete button.dataset.originalText;
        }
    }

    function updateScores() {
        if (!roomState) return;

        const scores = roomState.scores || {};

        const first = getPlayerByNumber(1);
        const second = getPlayerByNumber(2);

        const simon = roomPlayers.find(player =>
            (player.display_name || "").toLowerCase() === "simon"
        );

        const leslie = roomPlayers.find(player =>
            (player.display_name || "").toLowerCase() === "leslie"
        );

        const simonId = simon?.user_id ||
            (first?.display_name === "Simon" ? first.user_id : null);

        const leslieId = leslie?.user_id ||
            (second?.display_name === "Leslie" ? second.user_id : null);

        setText(el.simonScore, scores[simonId] || 0);
        setText(el.leslieScore, scores[leslieId] || 0);

        setText(el.finalSimonScore, scores[simonId] || 0);
        setText(el.finalLeslieScore, scores[leslieId] || 0);
    }

    function updatePlayerLabels() {
        const first = getPlayerByNumber(1);
        const second = getPlayerByNumber(2);

        const cards = document.querySelectorAll(".td-score-card");

        if (cards[0]) {
            const label = cards[0].querySelector("span");
            if (label) label.textContent =
                first?.display_name || "Player One";
        }

        if (cards[1]) {
            const label = cards[1].querySelector("span");
            if (label) label.textContent =
                second?.display_name || "Player Two";
        }

        const finalScores = document.querySelectorAll(
            ".td-final-scores > div"
        );

        if (finalScores[0]) {
            const label = finalScores[0].querySelector("span");
            if (label) label.textContent =
                first?.display_name || "Player One";
        }

        if (finalScores[1]) {
            const label = finalScores[1].querySelector("span");
            if (label) label.textContent =
                second?.display_name || "Player Two";
        }
    }

    function resetPanels() {
        hide(el.responseArea);
        hide(el.dareCompletion);
        hide(el.feedbackArea);

        if (el.playerResponse) {
            el.playerResponse.value = "";
        }

        if (el.submitResponse) {
            el.submitResponse.disabled = false;
        }

        if (el.dareCompleted) {
            el.dareCompleted.disabled = false;
        }

        if (el.darePassed) {
            el.darePassed.disabled = false;
        }
    }

    function updateRound() {
        setText(el.roundNumber, roomState?.round || 1);
    }

    /* =====================================================
       4. SUPABASE ROOM FUNCTIONS
    ===================================================== */

    async function loadRoomPlayers() {
        if (!roomId) return;

        const { data, error } = await supabase
            .from("game_players")
            .select("user_id, player_number, joined_at")
            .eq("room_id", roomId)
            .order("player_number");

        if (error) throw error;

        const ids = (data || []).map(player => player.user_id);

        let members = [];

        if (ids.length) {
            const { data: memberData, error: memberError } =
                await supabase
                    .from("couple_members")
                    .select("user_id, display_name")
                    .eq("couple_id", coupleId)
                    .in("user_id", ids);

            if (memberError) throw memberError;
            members = memberData || [];
        }

        roomPlayers = (data || []).map(player => ({
            ...player,
            display_name:
                members.find(member =>
                    member.user_id === player.user_id
                )?.display_name ||
                (player.user_id === currentUser.id
                    ? membership.display_name
                    : "Your partner")
        }));

        updatePlayerLabels();
    }

    async function loadRoomState() {
        if (!roomId) return;

        const { data, error } = await supabase
            .from("game_rooms")
            .select("id, couple_id, game_type, status, state, created_by, updated_at")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        if (data.game_type !== GAME_TYPE) {
            throw new Error("This is not a Truth or Dare room.");
        }

        roomState = data.state || {};
        return data;
    }

    async function saveRoomState(nextState, eventType = "state_updated") {
        if (!roomId || isSaving) return false;

        isSaving = true;

        try {
            const { data, error } = await supabase.rpc(
                "update_game_room_state",
                {
                    p_room_id: roomId,
                    p_state: nextState,
                    p_event_type: eventType
                }
            );

            if (error) throw error;

            roomState = data || nextState;
            renderGame();
            return true;

        } catch (error) {
            console.error("Truth or Dare save failed:", error);
            setStatus("Could not save the game. " + error.message);
            return false;

        } finally {
            isSaving = false;
        }
    }

    async function createRoom() {
        const selectedMode = document.querySelector(
            ".td-mode-card.active"
        );

        const selectedDifficulty = document.querySelector(
            'input[name="difficulty"]:checked'
        );

        const initialState = {
            game: GAME_TYPE,
            phase: "waiting",
            mode: selectedMode?.dataset.mode || "both",
            difficulty: selectedDifficulty?.value || "sweet",
            round: 1,
            current_player_id: null,
            scores: {},
            current_challenge: null,
            used_challenges: [],
            history: [],
            completed: 0,
            passed: 0,
            feedback: null,
            created_at: new Date().toISOString()
        };

        const { data, error } = await supabase.rpc(
            "create_game_room",
            {
                p_game_type: GAME_TYPE,
                p_initial_state: initialState
            }
        );

        if (error) throw error;

        roomId = data;

        await loadRoomState();
        await loadRoomPlayers();

        subscribeToRoom();

        setStatus(
            "Your game room is ready. Waiting for your partner to join..."
        );

        renderGame();
    }

    async function joinRoom(id) {
        if (isJoining) return false;

        isJoining = true;

        try {
            const { error } = await supabase.rpc(
                "join_game_room",
                { p_room_id: id }
            );

            if (error) throw error;

            roomId = id;

            await loadRoomState();
            await loadRoomPlayers();

            subscribeToRoom();

            setStatus("You have joined your shared game room.");

            await beginGameIfReady();

            return true;

        } catch (error) {
            console.error("Truth or Dare room join failed:", error);
            return false;

        } finally {
            isJoining = false;
        }
    }

    async function beginGameIfReady() {
        if (!roomId || !roomState || isStarting) return;

        await loadRoomPlayers();

        if (roomPlayers.length < 2) {
            setStatus(
                "Waiting for your partner to join. Your game will continue automatically."
            );
            return;
        }

        if (roomState.phase !== "waiting") {
            renderGame();
            return;
        }

        isStarting = true;

        try {
            const firstPlayer = getPlayerByNumber(1);
            const secondPlayer = getPlayerByNumber(2);

            if (!firstPlayer || !secondPlayer) return;

            const nextState = {
                ...roomState,
                phase: "playing",
                current_player_id: firstPlayer.user_id,
                round: 1,
                scores: {
                    [firstPlayer.user_id]: 0,
                    [secondPlayer.user_id]: 0
                },
                started_at: new Date().toISOString()
            };

            await saveRoomState(nextState, "state_updated");

        } catch (error) {
            console.error("Could not start shared game:", error);
            setStatus("The game could not start. " + error.message);

        } finally {
            isStarting = false;
        }
    }

    /* =====================================================
       5. AUTOMATIC GAME RECOVERY
    ===================================================== */

    async function resumeUnfinishedRoom() {
        try {
            setStatus("Checking for your unfinished game...");

            const { data: rooms, error } = await supabase
                .from("game_rooms")
                .select("id, couple_id, game_type, status, state, created_by, updated_at")
                .eq("couple_id", coupleId)
                .eq("game_type", GAME_TYPE)
                .in("status", ["waiting", "active"])
                .order("updated_at", { ascending: false })
                .limit(20);

            if (error) throw error;

            for (const candidate of rooms || []) {
                const state = candidate.state || {};

                if (
                    state.game !== GAME_TYPE ||
                    state.phase === "completed" ||
                    state.phase === "cancelled"
                ) {
                    continue;
                }

                const { data: players, error: playersError } =
                    await supabase
                        .from("game_players")
                        .select("user_id, player_number")
                        .eq("room_id", candidate.id);

                if (playersError) throw playersError;

                const alreadyJoined = (players || []).some(
                    player => player.user_id === currentUser.id
                );

                if (alreadyJoined) {
                    roomId = candidate.id;

                    await loadRoomState();
                    await loadRoomPlayers();

                    subscribeToRoom();

                    if (roomState.phase === "waiting") {
                        await beginGameIfReady();
                    }

                    setStatus("Your previous game has been restored.");
                    renderGame();
                    return true;
                }

                if (
                    players?.length === 1 &&
                    candidate.created_by !== currentUser.id
                ) {
                    const joined = await joinRoom(candidate.id);

                    if (joined) {
                        setStatus(
                            "You have rejoined your partner's unfinished game."
                        );
                        return true;
                    }
                }
            }

            setStatus(
                "No unfinished Truth or Dare game was found. You can start a new one."
            );

            return false;

        } catch (error) {
            console.error("Game recovery failed:", error);
            setStatus("Could not check for an unfinished game: " + error.message);
            return false;
        }
    }

    /* =====================================================
       6. REALTIME CONNECTION
    ===================================================== */

    function subscribeToRoom() {
        if (!roomId || !supabase) return;

        if (channel) {
            supabase.removeChannel(channel);
            channel = null;
        }

        const subscribedRoomId = roomId;

        channel = supabase
            .channel("truth-or-dare-" + subscribedRoomId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_rooms",
                    filter: "id=eq." + subscribedRoomId
                },
                async payload => {
                    if (roomId !== subscribedRoomId) return;

                    if (payload.new?.state) {
                        roomState = payload.new.state;
                        await loadRoomPlayers();

                        if (roomState.phase === "waiting") {
                            await beginGameIfReady();
                        } else {
                            renderGame();
                        }
                    }
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_players",
                    filter: "room_id=eq." + subscribedRoomId
                },
                async () => {
                    if (roomId !== subscribedRoomId) return;

                    await loadRoomPlayers();
                    await loadRoomState();

                    if (roomState.phase === "waiting") {
                        await beginGameIfReady();
                    } else {
                        renderGame();
                    }
                }
            )
            .subscribe(status => {
                if (status === "SUBSCRIBED") {
                    setStatus("Connected. Your game is syncing live.");
                }
            });
    }

    /* =====================================================
       7. GAME DISPLAY
    ===================================================== */

    function renderGame() {
        if (!roomState || isRendering) return;

        isRendering = true;

        try {
            game.mode = roomState.mode || "both";
            game.difficulty = roomState.difficulty || "sweet";

            updateScores();
            updateRound();
            updatePlayerLabels();

            if (roomState.phase === "waiting") {
                show(el.setupScreen);
                hide(el.gameScreen);
                hide(el.completeScreen);

                if (el.startGame) {
                    el.startGame.disabled = true;
                    el.startGame.textContent = "Waiting for partner...";
                }

                setStatus(
                    "Your room is ready. Ask your partner to open Truth or Dare. They will join this same game automatically."
                );

                return;
            }

            if (el.startGame) {
                el.startGame.disabled = false;
                el.startGame.textContent = "Start Playing";
            }

            if (roomState.phase === "completed") {
                hide(el.setupScreen);
                hide(el.gameScreen);
                show(el.completeScreen);

                const resultText =
                    el.completeScreen.querySelector("p");

                if (resultText) {
                    const first = getPlayerByNumber(1);
                    const second = getPlayerByNumber(2);
                    const scores = roomState.scores || {};

                    const firstScore =
                        Number(scores[first?.user_id] || 0);

                    const secondScore =
                        Number(scores[second?.user_id] || 0);

                    let result = "It's a tie! You are both winners.";

                    if (firstScore > secondScore) {
                        result =
                            `${first?.display_name || "Player One"} wins this round!`;
                    } else if (secondScore > firstScore) {
                        result =
                            `${second?.display_name || "Player Two"} wins this round!`;
                    }

                    resultText.textContent =
                        `${result} You completed ${roomState.completed || 0} challenges and passed ${roomState.passed || 0}.`;
                }

                return;
            }

            hide(el.setupScreen);
            hide(el.completeScreen);
            show(el.gameScreen);

            const currentId = getCurrentPlayerId();
            const currentName = getPlayerName(currentId);
            const myTurn = isMyTurn();
            const challenge = roomState.current_challenge;
            const amRecipient = isChallengeRecipient();

            setText(
                el.currentPlayer,
                myTurn
                    ? "Your turn to send a challenge"
                    : `${currentName}'s Turn`
            );

            if (!challenge) {
                resetPanels();

                setText(el.challengeType, "YOUR CHALLENGE");
                setText(
                    el.challengeTitle,
                    myTurn
                        ? "Choose Truth or Dare"
                        : `${currentName} is choosing...`
                );

                setText(
                    el.challengeText,
                    myTurn
                        ? "Choose a challenge to send to your partner."
                        : `Waiting for ${currentName} to send you a challenge...`
                );

                show(el.chooseTruth);
                show(el.chooseDare);

                el.chooseTruth.disabled = !myTurn;
                el.chooseDare.disabled = !myTurn;

                if (roomState.mode === "truth") {
                    hide(el.chooseDare);
                } else if (roomState.mode === "dare") {
                    hide(el.chooseTruth);
                }

                return;
            }

            setText(
                el.challengeType,
                challenge.type === "truth"
                    ? "TRUTH TIME"
                    : "DARE TIME"
            );

            setText(
                el.challengeTitle,
                challenge.type === "truth"
                    ? `${challenge.sender_name} asks you...`
                    : `${challenge.sender_name} dares you to...`
            );

            setText(el.challengeText, challenge.text);

            hide(el.chooseTruth);
            hide(el.chooseDare);

            resetPanels();

            if (challenge.response || challenge.result) {
                let responseMessage;

                if (challenge.type === "truth") {
                    responseMessage =
                        `${challenge.response_by_name} answered:\n\n` +
                        `"${challenge.response}"`;
                } else {
                    responseMessage =
                        challenge.result === "completed"
                            ? `${challenge.result_by_name} completed the dare!`
                            : `${challenge.result_by_name} passed the dare.`;
                }

                setText(el.feedbackMessage, responseMessage);
                show(el.feedbackArea);

                el.nextTurn.disabled = !myTurn;
                el.nextTurn.textContent = myTurn
                    ? "Next Turn"
                    : "Waiting for the sender to continue...";

                return;
            }

            if (challenge.type === "truth") {
                if (amRecipient) {
                    show(el.responseArea);
                    setText(el.responseLabel, "Your answer");

                    el.playerResponse.placeholder =
                        "Write your honest answer here...";

                    el.submitResponse.disabled = false;
                } else {
                    setText(
                        el.challengeText,
                        `${challenge.text}\n\nWaiting for ${challenge.recipient_name} to answer...`
                    );
                }
            } else {
                if (amRecipient) {
                    show(el.dareCompletion);
                    el.dareCompleted.disabled = false;
                    el.darePassed.disabled = false;
                } else {
                    setText(
                        el.challengeText,
                        `${challenge.text}\n\nWaiting for ${challenge.recipient_name} to complete or pass the dare...`
                    );
                }
            }
        } finally {
            isRendering = false;
        }
    }

    /* =====================================================
       8. START A NEW GAME
    ===================================================== */

    async function startGame() {
        if (!currentUser || roomId || isSaving) return;

        setBusy(el.startGame, true);

        try {
            await createRoom();
        } catch (error) {
            console.error("Could not create Truth or Dare room:", error);
            setStatus("Could not create the game: " + error.message);
        } finally {
            setBusy(el.startGame, false, "Start Playing");
        }
    }

    el.startGame.addEventListener("click", startGame);

    /* =====================================================
       9. CHALLENGE SELECTION — SENDER SENDS TO PARTNER
    ===================================================== */

    function getChallenge(type) {
        const used = new Set(roomState.used_challenges || []);

        let available = challengeBank.filter(challenge =>
            challenge.type === type &&
            challenge.difficulty === roomState.difficulty &&
            !used.has(challenge.id)
        );

        if (!available.length) {
            available = challengeBank.filter(challenge =>
                challenge.type === type &&
                challenge.difficulty === roomState.difficulty
            );
        }

        if (!available.length) return null;

        return available[
            Math.floor(Math.random() * available.length)
        ];
    }

    async function selectChallenge(type) {
        if (!roomState || !isMyTurn() || isSaving) return;
        if (roomState.current_challenge) return;

        if (
            (roomState.mode === "truth" && type !== "truth") ||
            (roomState.mode === "dare" && type !== "dare")
        ) {
            return;
        }

        const recipient = roomPlayers.find(player =>
            player.user_id !== currentUser.id
        );

        if (!recipient) {
            setStatus("Waiting for your partner to join.");
            return;
        }

        const challenge = getChallenge(type);
        if (!challenge) return;

        const sentChallenge = {
            ...challenge,
            sender_id: currentUser.id,
            sender_name: getPlayerName(currentUser.id),
            recipient_id: recipient.user_id,
            recipient_name: recipient.display_name,
            sent_at: new Date().toISOString()
        };

        const nextState = {
            ...roomState,
            current_challenge: sentChallenge,
            used_challenges: [
                ...(roomState.used_challenges || []),
                challenge.id
            ],
            history: [
                ...(roomState.history || []),
                {
                    challenge_id: challenge.id,
                    type: challenge.type,
                    text: challenge.text,
                    sender_id: currentUser.id,
                    recipient_id: recipient.user_id,
                    round: roomState.round
                }
            ],
            feedback: null
        };

        await saveRoomState(nextState, "question_started");
    }

    el.chooseTruth.addEventListener("click", () =>
        selectChallenge("truth")
    );

    el.chooseDare.addEventListener("click", () =>
        selectChallenge("dare")
    );

    /* =====================================================
       10. SUBMIT TRUTH — RECIPIENT ANSWERS
    ===================================================== */

    async function submitTruth() {
        const challenge = roomState?.current_challenge;

        if (
            !roomState ||
            !challenge ||
            challenge.type !== "truth" ||
            !isChallengeRecipient() ||
            challenge.response ||
            isSaving
        ) {
            return;
        }

        const answer = el.playerResponse.value.trim();

        if (!answer) {
            el.playerResponse.focus();
            return;
        }

        const scores = { ...(roomState.scores || {}) };
        const points = getPoints();

        // The recipient alone earns the points.
        scores[currentUser.id] =
            Number(scores[currentUser.id] || 0) + points;

        const nextChallenge = {
            ...challenge,
            response: answer,
            response_by: currentUser.id,
            response_by_name: getPlayerName(currentUser.id),
            responded_at: new Date().toISOString()
        };

        const nextState = {
            ...roomState,
            current_challenge: nextChallenge,
            scores,
            completed: Number(roomState.completed || 0) + 1,
            feedback: {
                message:
                    `${getPlayerName(currentUser.id)} answered ` +
                    `${challenge.sender_name}'s Truth. +${points} points!`,
                by: currentUser.id
            }
        };

        await saveRoomState(nextState, "question_completed");
    }

    el.submitResponse.addEventListener("click", submitTruth);

    el.playerResponse.addEventListener("keydown", event => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submitTruth();
        }
    });

    /* =====================================================
       11. DARE RESULT — RECIPIENT COMPLETES OR PASSES
    ===================================================== */

    async function submitDareResult(result) {
        const challenge = roomState?.current_challenge;

        if (
            !roomState ||
            !challenge ||
            challenge.type !== "dare" ||
            !isChallengeRecipient() ||
            challenge.result ||
            isSaving
        ) {
            return;
        }

        const scores = { ...(roomState.scores || {}) };
        const points = getPoints();

        // Completed dare earns difficulty points.
        // Passing earns zero points.
        if (result === "completed") {
            scores[currentUser.id] =
                Number(scores[currentUser.id] || 0) + points;
        }

        const nextChallenge = {
            ...challenge,
            result,
            result_by: currentUser.id,
            result_by_name: getPlayerName(currentUser.id),
            responded_at: new Date().toISOString()
        };

        const nextState = {
            ...roomState,
            current_challenge: nextChallenge,
            scores,
            completed:
                Number(roomState.completed || 0) +
                (result === "completed" ? 1 : 0),
            passed:
                Number(roomState.passed || 0) +
                (result === "passed" ? 1 : 0),
            feedback: {
                message: result === "completed"
                    ? `${getPlayerName(currentUser.id)} completed ${challenge.sender_name}'s Dare! +${points} points!`
                    : `${getPlayerName(currentUser.id)} passed ${challenge.sender_name}'s Dare. No points awarded.`,
                by: currentUser.id
            }
        };

        await saveRoomState(nextState, "question_completed");
    }

    el.dareCompleted.addEventListener("click", () =>
        submitDareResult("completed")
    );

    el.darePassed.addEventListener("click", () =>
        submitDareResult("passed")
    );

    /* =====================================================
       12. NEXT TURN — RECIPIENT BECOMES SENDER
    ===================================================== */

    async function nextTurn() {
        if (
            !roomState ||
            !isMyTurn() ||
            !roomState.feedback ||
            !roomState.current_challenge ||
            isSaving
        ) {
            return;
        }

        const previousChallenge = roomState.current_challenge;

        const nextSender = roomPlayers.find(player =>
            player.user_id === previousChallenge.recipient_id
        );

        if (!nextSender) {
            setStatus("Your partner is not available.");
            return;
        }

        const nextState = {
            ...roomState,
            current_player_id: nextSender.user_id,
            round: Number(roomState.round || 1) + 1,
            current_challenge: null,
            feedback: null
        };

        await saveRoomState(nextState, "question_started");
    }

    el.nextTurn.addEventListener("click", nextTurn);

    /* =====================================================
       13. END GAME
    ===================================================== */

    async function endGame() {
        if (
            !roomState ||
            !isMyTurn() ||
            !confirm("End this game for both of you?")
        ) {
            return;
        }

        const nextState = {
            ...roomState,
            phase: "completed",
            completed_at: new Date().toISOString()
        };

        const saved = await saveRoomState(
            nextState,
            "game_completed"
        );

        if (saved) renderGame();
    }

    el.endGame.addEventListener("click", endGame);

    /* =====================================================
       14. PLAY AGAIN
    ===================================================== */

    function playAgain() {
        if (!confirm("Start a new Truth or Dare game together?")) {
            return;
        }

        if (channel) {
            supabase.removeChannel(channel);
            channel = null;
        }

        roomId = null;
        roomState = null;
        roomPlayers = [];

        resetPanels();

        hide(el.gameScreen);
        hide(el.completeScreen);
        show(el.setupScreen);

        game.mode = "both";
        game.difficulty = "sweet";

        el.modeButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.mode === "both"
            );
        });

        el.difficultyInputs.forEach(input => {
            input.checked = input.value === "sweet";
        });

        if (el.startGame) {
            el.startGame.disabled = false;
            el.startGame.textContent = "Start Playing";
        }

        setStatus("Ready to create a new shared game.");
    }

    el.playAgain.addEventListener("click", playAgain);

    /* =====================================================
       15. RULES MODAL
    ===================================================== */

    function openRules() {
        show(el.rulesModal);
        document.body.classList.add("td-modal-open");
    }

    function closeRules() {
        hide(el.rulesModal);
        document.body.classList.remove("td-modal-open");
    }

    el.openRules.addEventListener("click", openRules);
    el.closeRules.addEventListener("click", closeRules);
    el.closeRulesBackdrop.addEventListener("click", closeRules);
    el.understoodRules.addEventListener("click", closeRules);

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            !el.rulesModal.classList.contains("hidden")
        ) {
            closeRules();
        }
    });

    /* =====================================================
       16. INITIALIZE
    ===================================================== */

    async function initialize() {
        try {
            if (!supabase) {
                throw new Error("Supabase connection is unavailable.");
            }

            if (!window.everUsAuthReady) {
                throw new Error("Authentication is not ready.");
            }

            await window.everUsAuthReady;

            currentUser = window.everUsCurrentUser;
            membership = window.everUsMembership;
            coupleId = window.everUsCoupleId;

            if (!currentUser || !membership || !coupleId) {
                throw new Error(
                    "Your couple account could not be verified."
                );
            }

            hide(el.gameScreen);
            hide(el.completeScreen);
            hide(el.rulesModal);
            show(el.setupScreen);

            setStatus(
                "Connected to EverUs. Checking your game..."
            );

            const resumed = await resumeUnfinishedRoom();

            if (!resumed) {
                setStatus(
                    "Ready. Start a game and your partner can join from their own device."
                );
            }

            console.log("EverUs Truth or Dare connected.");
            console.log(
                "Authenticated player:",
                membership.display_name
            );
            console.log("Couple ID:", coupleId);
            console.log(
                "Available challenges:",
                challengeBank.length
            );

        } catch (error) {
            console.error(
                "Truth or Dare initialization failed:",
                error
            );

            setStatus(
                "Could not connect the game: " + error.message
            );
        }
    }

    initialize();
});
