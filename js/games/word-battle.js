
(() => {
    "use strict";

    const $ = id => document.getElementById(id);

    const ui = {
        modeSection: $("wordModeSection"),

        coupleMode: $("wordCoupleMode"),
        computerMode: $("wordComputerMode"),
        onlineMode: $("wordOnlineMode"),

        coupleSetup: $("wordCoupleSetup"),
        computerSetup: $("wordComputerSetup"),
        onlineSetup: $("wordOnlineSetup"),

        roomCode: $("wordRoomCode"),
        createRoom: $("wordCreateRoom"),
        joinRoom: $("wordJoinRoom"),
        onlineFeedback: $("wordOnlineFeedback"),

        secretSection: $("wordSecretSection"),
        secretTitle: $("wordSecretTitle"),
        secretPlayer: $("wordSecretPlayer"),
        secretDescription: $("wordSecretDescription"),
        secretInput: $("wordSecretInput"),
        showSecret: $("wordShowSecret"),
        saveSecret: $("wordSaveSecret"),
        secretFeedback: $("wordSecretFeedback"),

        handoffSection: $("wordHandoffSection"),
        handoffTitle: $("wordHandoffTitle"),
        handoffMessage: $("wordHandoffMessage"),
        handoffContinue: $("wordHandoffContinue"),

        game: $("wordGame"),
        gameModeLabel: $("wordGameModeLabel"),
        exit: $("wordExit"),

        playerOneName: $("wordPlayerOneName"),
        playerTwoName: $("wordPlayerTwoName"),
        playerOneScore: $("wordPlayerOneScore"),
        playerTwoScore: $("wordPlayerTwoScore"),

        turnText: $("wordTurnText"),
        roundLabel: $("wordRoundLabel"),
        scrambled: $("wordHiddenLetters"),
        attempts: $("wordAttemptsRemaining"),
        guess: $("wordGuessInput"),
        guessSubmit: $("wordGuessSubmit"),
        feedback: $("wordFeedback"),
        history: $("wordHistoryList"),
        restart: $("wordRestart"),

        result: $("wordResult"),
        resultIcon: $("wordResultIcon"),
        resultEyebrow: $("wordResultEyebrow"),
        resultTitle: $("wordResultTitle"),
        resultMessage: $("wordResultMessage"),
        revealed: $("wordRevealedSecret"),
        resultP1Name: $("wordResultPlayerOneName"),
        resultP2Name: $("wordResultPlayerTwoName"),
        resultP1Score: $("wordResultPlayerOneScore"),
        resultP2Score: $("wordResultPlayerTwoScore"),
        next: $("wordNextChallenge"),
        playAgain: $("wordPlayAgain"),
        resultHome: $("wordResultHome"),

        final: $("wordFinalResult"),
        finalTitle: $("wordFinalTitle"),
        finalMessage: $("wordFinalMessage"),
        finalSimon: $("wordFinalSimonScore"),
        finalLeslie: $("wordFinalLeslieScore"),
        finalPlayAgain: $("wordFinalPlayAgain"),

        difficulty: $("wordDifficulty"),
        start: $("wordStart"),

        exitModal: $("wordExitModal"),
        exitConfirm: $("wordConfirmExit"),
        exitCancel: $("wordCancelExit")
    };

    const GAME_TYPE = "word-battle";
    const POLL_INTERVAL = 2500;

    const WORD_BANK = {
        easy: [
            "apple", "smile", "heart", "dream", "music",
            "beach", "sweet", "honey", "laugh", "candy",
            "flower", "sunny", "dance", "happy", "light"
        ],
        medium: [
            "forever", "promise", "sunshine", "romance",
            "starlight", "adventure", "beautiful", "together",
            "midnight", "happiness", "special", "amazing"
        ],
        hard: [
            "butterfly", "affection", "connection",
            "serendipity", "unforgettable", "destination",
            "celebration", "everything", "wonderful"
        ]
    };

    const app = {
        db: null,
        user: null,
        membership: null,
        coupleId: null,

        room: null,
        players: [],

        channel: null,
        poll: null,

        busy: false,
        mode: "online",
        computer: null
    };

    // --------------------------------------------------
    // BASIC HELPERS
    // --------------------------------------------------

    function show(element) {
        if (!element) return;

        element.hidden = false;
        element.classList.remove("hidden");
        element.style.removeProperty("display");
    }

    function hide(element) {
        if (!element) return;

        element.hidden = true;
        element.classList.add("hidden");
        element.style.display = "none";
    }

    function setText(element, value) {
        if (element) {
            element.textContent = value ?? "";
        }
    }

    function feedback(element, message, type = "") {
        if (!element) return;

        element.textContent = message || "";
        element.dataset.type = type;

        if (message) {
            show(element);
        } else {
            hide(element);
        }
    }

    function setBusy(value) {
        app.busy = value;

        [
            ui.createRoom,
            ui.joinRoom,
            ui.saveSecret,
            ui.guessSubmit,
            ui.next,
            ui.start
        ].forEach(button => {
            if (button) button.disabled = value;
        });
    }

    function getState() {
        return app.room?.state || {};
    }

    function getRoomCode() {
        return getState().room_code || "";
    }

    function allGameScreens() {
        return [
            ui.secretSection,
            ui.handoffSection,
            ui.game,
            ui.result,
            ui.final
        ];
    }

    function allSetupPanels() {
        return [
            ui.coupleSetup,
            ui.computerSetup,
            ui.onlineSetup
        ];
    }

    // --------------------------------------------------
    // SCREEN NAVIGATION
    // --------------------------------------------------

    function showModeMenu(mode = "online") {
        app.mode = mode;
        app.computer = null;

        allGameScreens().forEach(hide);
        allSetupPanels().forEach(hide);

        show(ui.modeSection);

        show(ui.coupleMode);
        show(ui.computerMode);
        show(ui.onlineMode);

        if (mode === "couple") {
            show(ui.coupleSetup);
        } else if (mode === "computer") {
            show(ui.computerSetup);
        } else {
            show(ui.onlineSetup);
        }

        if (ui.coupleMode) {
            ui.coupleMode.classList.toggle("active", mode === "couple");
        }

        if (ui.computerMode) {
            ui.computerMode.classList.toggle("active", mode === "computer");
        }

        if (ui.onlineMode) {
            ui.onlineMode.classList.toggle("active", mode === "online");
        }

        if (ui.start) {
            ui.start.textContent =
                mode === "computer"
                    ? "Start Practice →"
                    : mode === "couple"
                        ? "Start Couple Challenge →"
                        : "Create / Resume Online Game →";

            show(ui.start);
        }

        feedback(ui.secretFeedback, "");
        feedback(ui.onlineFeedback, "");
    }

    function showGameScreen(target) {
        hide(ui.modeSection);

        allSetupPanels().forEach(hide);
        allGameScreens().forEach(hide);

        show(target);
    }

    // --------------------------------------------------
    // AUTHENTICATION
    // --------------------------------------------------

    async function authenticate() {
        if (
            window.everUsAuthReady &&
            typeof window.everUsAuthReady.then === "function"
        ) {
            const ready = await window.everUsAuthReady;

            if (ready === false) {
                throw new Error(
                    "Your session could not be verified. Please sign in again."
                );
            }
        }

        app.db = window.everUsSupabase;

        if (!app.db) {
            throw new Error(
                "Supabase has not loaded. Refresh the page and try again."
            );
        }

        const { data, error } = await app.db.auth.getUser();

        if (error) throw error;

        if (!data?.user) {
            throw new Error(
                "Please sign in before playing Word Battle."
            );
        }

        app.user = data.user;

        let membership = window.everUsMembership || null;

        if (!membership || membership.user_id !== app.user.id) {
            const { data: member, error: memberError } =
                await app.db
                    .from("couple_members")
                    .select("*")
                    .eq("user_id", app.user.id)
                    .maybeSingle();

            if (memberError) throw memberError;

            membership = member;
        }

        if (!membership?.couple_id) {
            throw new Error(
                "Your account is not connected to an EverUs couple space."
            );
        }

        app.membership = membership;
        app.coupleId = membership.couple_id;
    }

    // --------------------------------------------------
    // PLAYER INFORMATION
    // --------------------------------------------------

    function playerName(userId) {
        const player = app.players.find(
            item => item.user_id === userId
        );

        if (userId === app.user?.id) {
            return (
                app.membership?.display_name ||
                app.user?.user_metadata?.display_name ||
                app.user?.email?.split("@")[0] ||
                "You"
            );
        }

        if (player?.display_name) {
            return player.display_name;
        }

        return player?.player_number === 1
            ? "Player 1"
            : "Player 2";
    }

    function getScore(userId) {
        return Number(getState().scores?.[userId] || 0);
    }

    function makeRoomCode() {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        const bytes = new Uint8Array(6);

        window.crypto.getRandomValues(bytes);

        return Array.from(bytes)
            .map(byte => chars[byte % chars.length])
            .join("");
    }

    // --------------------------------------------------
    // DATABASE ROOM HELPERS
    // --------------------------------------------------

    async function fetchRoom(roomId) {
        const { data: room, error } = await app.db
            .from("game_rooms")
            .select("*")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        const { data: players, error: playerError } =
            await app.db
                .from("game_players")
                .select("*")
                .eq("room_id", roomId)
                .order("player_number");

        if (playerError) throw playerError;

        app.room = room;
        app.players = players || [];

        return room;
    }

    async function findMyUnfinishedRoom() {
        const { data: memberships, error: memberError } =
            await app.db
                .from("game_players")
                .select("room_id")
                .eq("user_id", app.user.id);

        if (memberError) throw memberError;

        const roomIds = [
            ...new Set(
                (memberships || []).map(item => item.room_id)
            )
        ];

        if (!roomIds.length) return null;

        const { data: rooms, error } = await app.db
            .from("game_rooms")
            .select("*")
            .eq("couple_id", app.coupleId)
            .eq("game_type", GAME_TYPE)
            .in("id", roomIds)
            .in("status", ["waiting", "active"])
            .order("updated_at", { ascending: false });

        if (error) throw error;

        return (rooms || []).find(room =>
            !["completed", "cancelled"].includes(
                room.state?.phase
            )
        ) || null;
    }

    async function stopRoomUpdates() {
        if (app.poll) {
            clearInterval(app.poll);
            app.poll = null;
        }

        if (app.channel && app.db) {
            await app.db.removeChannel(app.channel);
            app.channel = null;
        }
    }

    async function startRoomUpdates() {
        await stopRoomUpdates();

        if (!app.room?.id) return;

        const roomId = app.room.id;

        app.channel = app.db
            .channel("word-battle-" + roomId)

            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_rooms",
                    filter: "id=eq." + roomId
                },
                () => refreshRoom()
            )

            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_players",
                    filter: "room_id=eq." + roomId
                },
                () => refreshRoom()
            )

            .subscribe();

        app.poll = setInterval(
            refreshRoom,
            POLL_INTERVAL
        );
    }

    async function refreshRoom() {
        if (!app.room?.id || app.busy) return;

        try {
            const roomId = app.room.id;
            const oldState = JSON.stringify(
                app.room.state || {}
            );
            const oldPlayers = app.players.length;

            await fetchRoom(roomId);

            const newState = JSON.stringify(
                app.room.state || {}
            );

            if (
                oldState !== newState ||
                oldPlayers !== app.players.length
            ) {
                renderRoom();
            }
        } catch (error) {
            console.error(
                "Word Battle room refresh:",
                error
            );
        }
    }

    async function attachRoom(roomId) {
        const { data: currentPlayers, error } =
            await app.db
                .from("game_players")
                .select("*")
                .eq("room_id", roomId)
                .order("player_number");

        if (error) throw error;

        const alreadyJoined = (currentPlayers || []).some(
            player => player.user_id === app.user.id
        );

        if (!alreadyJoined) {
            const { error: joinError } = await app.db.rpc(
                "join_game_room",
                { p_room_id: roomId }
            );

            if (joinError) throw joinError;
        }

        await fetchRoom(roomId);

        if (
            !app.players.some(
                player => player.user_id === app.user.id
            )
        ) {
            throw new Error(
                "You could not join this room. Make sure you are signed in using your own EverUs account."
            );
        }

        await startRoomUpdates();
        renderRoom();
    }

    // --------------------------------------------------
    // CREATE ROOM
    // --------------------------------------------------

    async function createRoom() {
        if (app.busy) return;

        setBusy(true);
        feedback(ui.onlineFeedback, "");
        feedback(ui.secretFeedback, "");

        try {
            await authenticate();

            const existing = await findMyUnfinishedRoom();

            if (existing) {
                await attachRoom(existing.id);
                return;
            }

            const code = makeRoomCode();

            const initialState = {
                phase: "waiting_secret_1",
                room_code: code,
                challenge_index: 0,
                scores: {
                    [app.user.id]: 0
                },
                attempts: 3,
                guesses: [],
                history: []
            };

            const { data: roomId, error } =
                await app.db.rpc(
                    "create_game_room",
                    {
                        p_game_type: GAME_TYPE,
                        p_initial_state: initialState
                    }
                );

            if (error) throw error;

            await fetchRoom(roomId);
            await startRoomUpdates();
            renderRoom();

            if (ui.roomCode) {
                ui.roomCode.value = code;
            }

            feedback(
                ui.secretFeedback,
                "Your room code is " + code +
                ". Share this code with your partner.",
                "success"
            );

        } catch (error) {
            console.error(
                "Word Battle create room:",
                error
            );

            feedback(
                ui.onlineFeedback,
                error.message || "Could not create the game room.",
                "error"
            );

            feedback(
                ui.secretFeedback,
                error.message || "Could not create the game room.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    }

    // --------------------------------------------------
    // JOIN ROOM
    // --------------------------------------------------

    async function joinRoom() {
        if (app.busy) return;

        setBusy(true);
        feedback(ui.onlineFeedback, "");

        try {
            await authenticate();

            const code = (ui.roomCode?.value || "")
                .trim()
                .toUpperCase();

            if (!/^[A-Z0-9]{6}$/.test(code)) {
                throw new Error(
                    "Enter the six-character room code shared by your partner."
                );
            }

            const { data: rooms, error } = await app.db
                .from("game_rooms")
                .select("id,state,status")
                .eq("couple_id", app.coupleId)
                .eq("game_type", GAME_TYPE)
                .contains("state", { room_code: code })
                .in("status", ["waiting", "active"])
                .limit(1);

            if (error) throw error;

            if (!rooms?.length) {
                throw new Error(
                    "No active Word Battle room was found with that code. Check the code and try again."
                );
            }

            await attachRoom(rooms[0].id);

        } catch (error) {
            console.error(
                "Word Battle join room:",
                error
            );

            feedback(
                ui.onlineFeedback,
                error.message || "Could not join the room.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    }

    async function resumeRoom() {
        await authenticate();

        const room = await findMyUnfinishedRoom();

        if (!room) return false;

        await attachRoom(room.id);

        return true;
    }

    // --------------------------------------------------
    // SCOREBOARD
    // --------------------------------------------------

    function renderScores() {
        const firstPlayer = app.players.find(
            player => player.player_number === 1
        ) || app.players[0];

        const secondPlayer = app.players.find(
            player => player.player_number === 2
        ) || app.players[1];

        const firstName = firstPlayer
            ? playerName(firstPlayer.user_id)
            : "Player 1";

        const secondName = secondPlayer
            ? playerName(secondPlayer.user_id)
            : "Player 2";

        setText(ui.playerOneName, firstName);
        setText(ui.playerTwoName, secondName);

        setText(
            ui.playerOneScore,
            firstPlayer ? getScore(firstPlayer.user_id) : 0
        );

        setText(
            ui.playerTwoScore,
            secondPlayer ? getScore(secondPlayer.user_id) : 0
        );

        setText(ui.resultP1Name, firstName);
        setText(ui.resultP2Name, secondName);

        setText(
            ui.resultP1Score,
            firstPlayer ? getScore(firstPlayer.user_id) : 0
        );

        setText(
            ui.resultP2Score,
            secondPlayer ? getScore(secondPlayer.user_id) : 0
        );

        const simon = app.players.find(player =>
            /simon/i.test(playerName(player.user_id))
        );

        const leslie = app.players.find(player =>
            /leslie/i.test(playerName(player.user_id))
        );

        setText(
            ui.finalSimon,
            simon ? getScore(simon.user_id) : 0
        );

        setText(
            ui.finalLeslie,
            leslie ? getScore(leslie.user_id) : 0
        );
    }

    // --------------------------------------------------
    // RENDER ROOM
    // --------------------------------------------------

    function renderRoom() {
        if (!app.room || !app.user) return;

        renderScores();

        const state = getState();

        if (state.phase === "waiting_secret_1") {
            if (app.room.created_by === app.user.id) {
                renderSecretEntry(1);
            } else {
                renderWaiting(
                    "Your partner is preparing the first secret word. The scrambled letters will appear here when ready."
                );
            }

            return;
        }

        if (state.phase === "playing") {
            if (state.guesser_id === app.user.id) {
                renderGuessing();
            } else if (state.owner_id === app.user.id) {
                renderOwnerWaiting();
            } else {
                renderWaiting(
                    "Waiting for the current player."
                );
            }

            return;
        }

        if (state.phase === "round_result") {
            renderRoundResult();
            return;
        }

        if (state.phase === "completed") {
            renderFinalResult();
            return;
        }

        renderWaiting(
            "Waiting for your partner to join the game."
        );
    }

    // --------------------------------------------------
    // SECRET WORD SCREEN
    // --------------------------------------------------

    function renderSecretEntry(roundNumber) {
        showGameScreen(ui.secretSection);

        setText(
            ui.secretTitle,
            roundNumber === 1
                ? "Create your secret word"
                : "Your turn to create a word"
        );

        setText(
            ui.secretPlayer,
            "Your turn, " +
            (app.membership?.display_name || "player")
        );

        setText(
            ui.secretDescription,
            "Enter a word with 4–12 letters. Your partner will only see the scrambled letters."
        );

        if (ui.secretInput) {
            ui.secretInput.value = "";
            ui.secretInput.type =
                ui.showSecret?.checked ? "text" : "password";
            ui.secretInput.disabled = false;
        }

        if (ui.saveSecret) {
            ui.saveSecret.disabled = false;
            ui.saveSecret.textContent = "Scramble & Send Word";
        }

        const code = getRoomCode();

        feedback(
            ui.secretFeedback,
            code
                ? "Your room code is " + code +
                  ". Share it with your partner."
                : "Choose a word between 4 and 12 letters.",
            "success"
        );
    }

    // --------------------------------------------------
    // WAITING SCREEN
    // --------------------------------------------------

    function renderWaiting(message) {
        showGameScreen(ui.handoffSection);

        setText(
            ui.handoffTitle,
            "Waiting for your partner"
        );

        setText(ui.handoffMessage, message);

        hide(ui.handoffContinue);
    }

    async function renderOwnerWaiting() {
        showGameScreen(ui.handoffSection);

        setText(
            ui.handoffTitle,
            "Your partner is guessing"
        );

        setText(
            ui.handoffMessage,
            "Your partner can see the scrambled letters and has three attempts. You will see the result when the challenge ends."
        );

        hide(ui.handoffContinue);

        const roomId = app.room?.id;
        const word = await getMySecret();

        if (
            word &&
            app.room?.id === roomId &&
            getState().phase === "playing" &&
            getState().owner_id === app.user.id
        ) {
            setText(
                ui.handoffMessage,
                "Your secret word is " +
                word.toUpperCase() +
                ". Your partner is trying to guess it."
            );
        }
    }

    // --------------------------------------------------
    // GUESSING SCREEN
    // --------------------------------------------------

    function renderGuessing() {
        const state = getState();

        showGameScreen(ui.game);

        setText(
            ui.gameModeLabel,
            "ONLINE WORD BATTLE"
        );

        setText(
            ui.turnText,
            "Your turn — unscramble the word"
        );

        setText(
            ui.roundLabel,
            "Challenge " +
            (Number(state.challenge_index || 0) + 1) +
            " of 2"
        );

        setText(
            ui.scrambled,
            String(state.scrambled_letters || "")
                .split("")
                .join(" ")
        );

        setText(
            ui.attempts,
            Math.max(0, Number(state.attempts ?? 3)) +
            " attempts remaining"
        );

        feedback(
            ui.feedback,
            "Type the complete original word. A correct guess earns you 1 point.",
            ""
        );

        // IMPORTANT:
        // The database expects the complete word, not one letter.
        if (ui.guess) {
            ui.guess.disabled = false;
            ui.guess.maxLength = 12;
            ui.guess.value = "";
            ui.guess.placeholder = "Enter the complete word...";
            ui.guess.type = "text";
            ui.guess.autocomplete = "off";
        }

        if (ui.guessSubmit) {
            ui.guessSubmit.disabled = false;
            ui.guessSubmit.textContent = "Submit Guess";
        }

        renderGuessHistory(state.guesses || []);
    }

    function renderGuessHistory(guesses) {
        if (!ui.history) return;

        ui.history.replaceChildren();

        if (!guesses.length) {
            const empty = document.createElement("p");
            empty.textContent = "No guesses submitted yet.";
            ui.history.appendChild(empty);
            return;
        }

        guesses.forEach(item => {
            const entry = document.createElement("p");

            entry.textContent =
                String(item.guess || "").toUpperCase() +
                (item.correct
                    ? " — Correct"
                    : " — Incorrect");

            ui.history.appendChild(entry);
        });
    }

    // --------------------------------------------------
    // PRIVATE WORD RETRIEVAL
    // --------------------------------------------------

    async function getMySecret() {
        if (!app.room?.id) return "";

        const { data, error } = await app.db.rpc(
            "word_battle_get_my_secret",
            { p_room_id: app.room.id }
        );

        if (error) {
            console.warn(
                "Private word retrieval:",
                error.message
            );

            return "";
        }

        return data || "";
    }

    // --------------------------------------------------
    // ROUND RESULTS
    // --------------------------------------------------

    function renderRoundResult() {
        const state = getState();

        showGameScreen(ui.result);
        renderScores();

        const word =
            state.revealed_word ||
            state.secret_word ||
            state.original_word ||
            state.word ||
            "";

        setText(
            ui.resultEyebrow,
            "CHALLENGE " +
            (Number(state.challenge_index || 0) + 1)
        );

        setText(
            ui.resultTitle,
            state.last_correct
                ? "Correct guess!"
                : "Challenge complete"
        );

        setText(
            ui.resultMessage,
            state.last_correct
                ? playerName(state.guesser_id) +
                  " guessed correctly and earned 1 point."
                : "The attempts ran out. Neither player receives a point."
        );

        setText(
            ui.revealed,
            word
                ? "The original word was: " +
                  String(word).toUpperCase()
                : "The secret word has been revealed."
        );

        const canCreateNextWord =
            Number(state.challenge_index || 0) === 0 &&
            state.guesser_id === app.user.id;

        if (ui.next) {
            if (canCreateNextWord) {
                show(ui.next);
                ui.next.disabled = false;
                ui.next.textContent = "Create Your Word →";
            } else {
                hide(ui.next);
            }
        }

        hide(ui.playAgain);
        show(ui.resultHome);
    }

    // --------------------------------------------------
    // FINAL RESULTS
    // --------------------------------------------------

    function renderFinalResult() {
        showGameScreen(ui.final);
        renderScores();

        const playerOne = app.players.find(
            player => player.player_number === 1
        );

        const playerTwo = app.players.find(
            player => player.player_number === 2
        );

        const scoreOne = playerOne
            ? getScore(playerOne.user_id)
            : 0;

        const scoreTwo = playerTwo
            ? getScore(playerTwo.user_id)
            : 0;

        if (scoreOne === scoreTwo) {
            setText(ui.finalTitle, "It's a tie!");

            setText(
                ui.finalMessage,
                "You both completed the Word Battle with the same score."
            );
        } else {
            const winner = scoreOne > scoreTwo
                ? playerOne
                : playerTwo;

            setText(
                ui.finalTitle,
                "Word Battle complete!"
            );

            setText(
                ui.finalMessage,
                playerName(winner.user_id) +
                " wins this Word Battle!"
            );
        }
    }

    // --------------------------------------------------
    // SUBMIT SECRET WORD
    // --------------------------------------------------

    async function submitSecret() {
        if (app.busy || !app.room) return;

        const word = (ui.secretInput?.value || "")
            .trim()
            .toLowerCase();

        if (!/^[a-z]{4,12}$/.test(word)) {
            feedback(
                ui.secretFeedback,
                "Enter one word using 4–12 letters. Do not use spaces or numbers.",
                "error"
            );

            return;
        }

        setBusy(true);

        try {
            const { data, error } = await app.db.rpc(
                "word_battle_submit_secret",
                {
                    p_room_id: app.room.id,
                    p_word: word
                }
            );

            if (error) throw error;

            if (data && typeof data === "object") {
                app.room.state = data;
            }

            const roomId = app.room.id;

            await fetchRoom(roomId);
            renderRoom();

        } catch (error) {
            console.error(
                "Word Battle submit secret:",
                error
            );

            feedback(
                ui.secretFeedback,
                error.message ||
                "Could not submit your secret word.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    }

    // --------------------------------------------------
    // SUBMIT COMPLETE WORD GUESS
    // --------------------------------------------------

    async function submitGuess() {
        if (app.busy || !app.room) return;

        const guess = (ui.guess?.value || "")
            .trim()
            .toLowerCase();

        if (!/^[a-z]{4,12}$/.test(guess)) {
            feedback(
                ui.feedback,
                "Enter the complete word using 4–12 letters.",
                "error"
            );

            return;
        }

        setBusy(true);

        try {
            const { data, error } = await app.db.rpc(
                "word_battle_submit_guess",
                {
                    p_room_id: app.room.id,
                    p_guess: guess
                }
            );

            if (error) throw error;

            if (data && typeof data === "object") {
                app.room.state = data;
            }

            const roomId = app.room.id;

            await fetchRoom(roomId);
            renderRoom();

        } catch (error) {
            console.error(
                "Word Battle submit guess:",
                error
            );

            feedback(
                ui.feedback,
                error.message ||
                "Could not submit your guess.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    }

    // --------------------------------------------------
    // START SECOND CHALLENGE
    // --------------------------------------------------

    function nextChallenge() {
        if (app.busy || !app.room) return;

        const state = getState();

        if (
            state.phase !== "round_result" ||
            Number(state.challenge_index || 0) !== 0 ||
            state.guesser_id !== app.user.id
        ) {
            return;
        }

        renderSecretEntry(2);
    }

    // --------------------------------------------------
    // COMPUTER PRACTICE MODE
    // --------------------------------------------------

    function randomWord(difficulty) {
        const list = WORD_BANK[difficulty] || WORD_BANK.easy;

        return list[
            Math.floor(Math.random() * list.length)
        ];
    }

    function scrambleWord(word) {
        const letters = word.split("");

        for (let i = letters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [letters[i], letters[j]] =
                [letters[j], letters[i]];
        }

        if (
            letters.join("") === word &&
            letters.length > 1
        ) {
            [letters[0], letters[1]] =
                [letters[1], letters[0]];
        }

        return letters.join("");
    }

    function startComputerGame() {
        const difficulty = ui.difficulty?.value || "easy";
        const word = randomWord(difficulty);

        app.mode = "computer";

        app.computer = {
            word,
            scrambled: scrambleWord(word),
            attempts: 3,
            score: 0,
            history: []
        };

        renderComputerGame();
    }

    function renderComputerGame() {
        if (!app.computer) return;

        showGameScreen(ui.game);

        setText(
            ui.gameModeLabel,
            "PLAY AGAINST COMPUTER"
        );

        setText(
            ui.turnText,
            "Unscramble the computer's word"
        );

        setText(ui.roundLabel, "Practice round");

        setText(
            ui.scrambled,
            app.computer.scrambled.split("").join(" ")
        );

        setText(
            ui.attempts,
            app.computer.attempts +
            " attempts remaining"
        );

        feedback(
            ui.feedback,
            "Type the complete word. A correct answer earns you 1 practice point.",
            ""
        );

        if (ui.guess) {
            ui.guess.value = "";
            ui.guess.disabled = false;
            ui.guess.maxLength = 12;
            ui.guess.placeholder = "Enter the complete word...";
            ui.guess.type = "text";
        }

        if (ui.guessSubmit) {
            ui.guessSubmit.disabled = false;
            ui.guessSubmit.textContent = "Submit Guess";
        }

        renderGuessHistory(app.computer.history);
    }

    function submitComputerGuess() {
        if (!app.computer) return;

        const guess = (ui.guess?.value || "")
            .trim()
            .toLowerCase();

        if (!/^[a-z]{4,12}$/.test(guess)) {
            feedback(
                ui.feedback,
                "Enter the complete word using 4–12 letters.",
                "error"
            );

            return;
        }

        const computer = app.computer;
        const correct = guess === computer.word;

        computer.history.push({
            guess,
            correct
        });

        if (correct) {
            computer.score++;

            showGameScreen(ui.result);

            setText(ui.resultTitle, "Correct guess!");

            setText(
                ui.resultMessage,
                "You earned 1 practice point."
            );

            setText(
                ui.revealed,
                "The word was: " +
                computer.word.toUpperCase()
            );

            hide(ui.next);
            show(ui.playAgain);
            show(ui.resultHome);

            return;
        }

        computer.attempts--;

        if (computer.attempts <= 0) {
            showGameScreen(ui.result);

            setText(
                ui.resultTitle,
                "Out of attempts"
            );

            setText(
                ui.resultMessage,
                "No point was awarded this round."
            );

            setText(
                ui.revealed,
                "The word was: " +
                computer.word.toUpperCase()
            );

            hide(ui.next);
            show(ui.playAgain);
            show(ui.resultHome);

        } else {
            feedback(
                ui.feedback,
                "Not quite. Try again — " +
                computer.attempts +
                " attempts remaining.",
                "error"
            );

            setText(
                ui.attempts,
                computer.attempts +
                " attempts remaining"
            );

            if (ui.guess) {
                ui.guess.value = "";
            }
        }

        renderGuessHistory(computer.history);
    }

    // --------------------------------------------------
    // RETURN TO MENU
    // --------------------------------------------------

    async function returnHome() {
        await stopRoomUpdates();

        app.room = null;
        app.players = [];
        app.computer = null;

        if (ui.roomCode) {
            ui.roomCode.value = "";
        }

        if (ui.secretInput) {
            ui.secretInput.value = "";
        }

        if (ui.guess) {
            ui.guess.value = "";
        }

        hide(ui.exitModal);

        showModeMenu("online");
    }

    // --------------------------------------------------
    // EVENT LISTENERS
    // --------------------------------------------------

    function bindEvents() {
        ui.coupleMode?.addEventListener("click", () => {
            showModeMenu("couple");
        });

        ui.computerMode?.addEventListener("click", () => {
            showModeMenu("computer");
        });

        ui.onlineMode?.addEventListener("click", () => {
            showModeMenu("online");
        });

        ui.createRoom?.addEventListener(
            "click",
            createRoom
        );

        ui.joinRoom?.addEventListener(
            "click",
            joinRoom
        );

        ui.start?.addEventListener("click", () => {
            if (app.mode === "computer") {
                startComputerGame();
            } else {
                createRoom();
            }
        });

        ui.saveSecret?.addEventListener(
            "click",
            submitSecret
        );

        ui.showSecret?.addEventListener("change", () => {
            if (ui.secretInput) {
                ui.secretInput.type =
                    ui.showSecret.checked
                        ? "text"
                        : "password";
            }
        });

        ui.guessSubmit?.addEventListener("click", () => {
            if (app.mode === "computer" && app.computer) {
                submitComputerGuess();
            } else {
                submitGuess();
            }
        });

        ui.guess?.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();

                if (app.mode === "computer" && app.computer) {
                    submitComputerGuess();
                } else {
                    submitGuess();
                }
            }
        });

        ui.next?.addEventListener(
            "click",
            nextChallenge
        );

        ui.playAgain?.addEventListener("click", () => {
            if (app.computer) {
                startComputerGame();
            } else {
                returnHome();
            }
        });

        ui.resultHome?.addEventListener(
            "click",
            returnHome
        );

        ui.finalPlayAgain?.addEventListener(
            "click",
            returnHome
        );

        ui.restart?.addEventListener(
            "click",
            returnHome
        );

        ui.exit?.addEventListener("click", () => {
            show(ui.exitModal);
        });

        ui.exitCancel?.addEventListener("click", () => {
            hide(ui.exitModal);
        });

        $("wordExitBackdrop")?.addEventListener(
            "click",
            () => hide(ui.exitModal)
        );

        ui.exitConfirm?.addEventListener(
            "click",
            returnHome
        );

        ui.handoffContinue?.addEventListener(
            "click",
            renderRoom
        );

        ui.roomCode?.addEventListener("input", () => {
            ui.roomCode.value = ui.roomCode.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 6);
        });
    }

    // --------------------------------------------------
    // INITIALISATION
    // --------------------------------------------------

    async function initialise() {
        bindEvents();

        // The mode menu is visible until a game is restored
        // or the user creates/joins a room.
        showModeMenu("online");

        try {
            await authenticate();

            const restored = await resumeRoom();

            if (restored) {
                console.info(
                    "EverUs Word Battle: unfinished game restored."
                );
            }

        } catch (error) {
            console.error(
                "EverUs Word Battle initialisation:",
                error
            );

            feedback(
                ui.onlineFeedback,
                error.message ||
                "Word Battle could not connect. Refresh and try again.",
                "error"
            );
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialise,
            { once: true }
        );
    } else {
        initialise();
    }

})();
