
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const $ = id => document.getElementById(id);

    const el = {
        mode: $("ticModeSection"),
        soloButton: $("ticSoloButton"),
        multiplayerButton: $("ticMultiplayerButton"),
        setup: $("ticSetup"),
        difficulty: document.querySelectorAll('input[name="ticDifficulty"]'),
        backToModes: $("ticBackToModes"),
        startSolo: $("ticStartSolo"),
        lobby: $("ticLobby"),
        backFromLobby: $("ticBackFromLobby"),
        multiplayerInfo: $("ticMultiplayerInfo"),

        game: $("ticGame"),
        gameMode: $("ticGameMode"),
        instruction: $("ticInstruction"),
        exitGame: $("ticExitGame"),

        xCard: $("ticXCard"),
        oCard: $("ticOCard"),
        xName: $("ticXName"),
        oName: $("ticOName"),
        xScore: $("ticXScore"),
        oScore: $("ticOScore"),

        turnIndicator: $("ticTurnIndicator"),
        turnText: $("ticTurnText"),
        board: $("ticBoard"),
        gameMessage: $("ticGameMessage"),
        restartRound: $("ticRestartRound"),

        result: $("ticResult"),
        resultSymbol: $("ticResultSymbol"),
        resultTitle: $("ticResultTitle"),
        resultMessage: $("ticResultMessage"),
        resultXScore: $("ticResultXScore"),
        resultOScore: $("ticResultOScore"),
        playAgain: $("ticPlayAgain"),
        returnHome: $("ticReturnHome"),

        exitModal: $("ticExitModal"),
        exitBackdrop: $("ticExitBackdrop"),
        cancelExit: $("ticCancelExit"),
        confirmExit: $("ticConfirmExit")
    };

    const GAME_TYPE = "tic-tac-toe";
    const STORAGE_KEY = "everus_tictactoe_stage_progress";
    const POLL_INTERVAL = 2500;

    const stages = ["easy", "medium", "hard"];

    const stageSettings = {
        easy: { depth: 3, mistakeChance: 0.38, name: "Easy" },
        medium: { depth: 5, mistakeChance: 0.18, name: "Medium" },
        hard: { depth: 9, mistakeChance: 0.08, name: "Hard" }
    };

    let mode = "solo";
    let difficulty = "easy";
    let unlockedStage = loadProgress();

    let board = Array(9).fill("");
    let currentPlayer = "X";
    let scores = { X: 0, O: 0 };

    let roundFinished = false;
    let computerThinking = false;

    // Supabase multiplayer state
    let supabase = null;
    let user = null;
    let coupleId = null;
    let membership = null;

    let roomId = null;
    let roomState = null;
    let players = [];

    let channel = null;
    let pollTimer = null;
    let busy = false;
    let saving = false;
    let initialised = false;

    /* =====================================================
       GENERAL HELPERS
    ===================================================== */

    function setText(element, value) {
        if (element) element.textContent = String(value ?? "");
    }

    function show(section) {
        [
            el.mode,
            el.setup,
            el.lobby,
            el.game,
            el.result
        ].forEach(item => {
            if (!item) return;

            const active = item === section;

            item.classList.toggle("hidden", !active);
            item.classList.toggle("active", active);
            item.hidden = !active;

            if (active) {
                item.style.removeProperty("display");
            } else {
                item.style.setProperty("display", "none", "important");
            }
        });
    }

    function loadProgress() {
        try {
            const saved = Number(localStorage.getItem(STORAGE_KEY));

            return Number.isInteger(saved) && saved >= 0 && saved <= 2
                ? saved
                : 0;
        } catch {
            return 0;
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(STORAGE_KEY, String(unlockedStage));
        } catch {
            // Solo mode remains playable without local storage.
        }
    }

    function selectedDifficulty() {
        const selected = [...el.difficulty].find(input => input.checked);
        return selected ? selected.value : "easy";
    }

    function showSetup() {
        mode = "solo";
        updateStageOptions();
        setDifficulty(stages[unlockedStage]);
        show(el.setup);
    }

    function showLobby() {
        mode = "couple";
        show(el.lobby);
    }

    function showLobbyMessage(message) {
        const paragraph = el.lobby?.querySelector(".tic-lobby-card > p");
        if (paragraph) paragraph.textContent = message;
    }

    function showLobbyButton(message) {
        if (el.multiplayerInfo) el.multiplayerInfo.textContent = message;
    }

    /* =====================================================
       SOLO DIFFICULTY
    ===================================================== */

    function updateStageOptions() {
        el.difficulty.forEach(input => {
            const index = stages.indexOf(input.value);
            const label = input.closest("label");

            input.disabled = index > unlockedStage;

            if (label) {
                label.classList.toggle("locked", input.disabled);

                const existing = label.querySelector(".tic-lock-note");
                if (existing) existing.remove();

                if (input.disabled) {
                    const note = document.createElement("small");
                    note.className = "tic-lock-note";
                    note.textContent = "Win the previous stage to unlock";
                    label.appendChild(note);
                }
            }
        });

        const progress = $("ticStageProgress");

        if (progress) {
            progress.textContent =
                unlockedStage === 0
                    ? "Easy unlocked · Win to unlock Medium."
                    : unlockedStage === 1
                        ? "Easy and Medium unlocked · Win Medium to unlock Hard."
                        : "All three stages unlocked.";
        }
    }

    function setDifficulty(value) {
        const index = stages.indexOf(value);

        if (index < 0 || index > unlockedStage) return;

        difficulty = value;

        el.difficulty.forEach(input => {
            input.checked = input.value === value;
        });
    }

    /* =====================================================
       AUTHENTICATION
    ===================================================== */

    async function waitForAuth() {
        if (window.everUsAuthReady) {
            const ready = await window.everUsAuthReady;

            if (ready === false) {
                throw new Error("Please sign in before playing together.");
            }
        }

        supabase = window.everUsSupabase;

        if (!supabase) {
            throw new Error("Supabase has not loaded. Refresh the page and try again.");
        }

        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        if (!data?.user?.id) {
            throw new Error("Your login session has expired. Please sign in again.");
        }

        user = data.user;

        const { data: member, error: memberError } = await supabase
            .from("couple_members")
            .select("couple_id,user_id,display_name")
            .eq("user_id", user.id)
            .maybeSingle();

        if (memberError) throw memberError;

        if (!member?.couple_id) {
            throw new Error("Your account is not connected to an EverUs couple.");
        }

        membership = member;
        coupleId = member.couple_id;

        window.everUsCurrentUser = user;
        window.everUsMembership = member;
        window.everUsCoupleId = coupleId;
    }

    /* =====================================================
       MULTIPLAYER PLAYER INFORMATION
    ===================================================== */

    async function loadPlayers() {
        const { data, error } = await supabase
            .from("game_players")
            .select("user_id,player_number")
            .eq("room_id", roomId)
            .order("player_number");

        if (error) throw error;

        const ids = (data || []).map(player => player.user_id);

        if (!ids.length) {
            players = [];
            return;
        }

        const { data: members, error: membersError } = await supabase
            .from("couple_members")
            .select("user_id,display_name")
            .eq("couple_id", coupleId)
            .in("user_id", ids);

        if (membersError) throw membersError;

        players = (data || []).map(player => {
            const member = members?.find(
                item => item.user_id === player.user_id
            );

            return {
                ...player,
                display_name:
                    member?.display_name ||
                    (player.user_id === user.id ? "You" : "Partner")
            };
        });
    }

    function getMyPlayer() {
        return players.find(player => player.user_id === user?.id) || null;
    }

    function getPlayerBySymbol(symbol) {
        const number = symbol === "X" ? 1 : 2;

        return players.find(player =>
            Number(player.player_number) === number
        ) || null;
    }

    function getSymbolForUser(userId) {
        const player = players.find(item => item.user_id === userId);

        if (!player) return null;

        return Number(player.player_number) === 1 ? "X" : "O";
    }

    function getPlayerName(symbol) {
        const player = getPlayerBySymbol(symbol);

        return player?.display_name ||
            (symbol === "X" ? "Simon" : "Leslie");
    }

    function isMyTurn() {
        return Boolean(
            user?.id &&
            roomState?.current_turn_user_id &&
            roomState.current_turn_user_id === user.id
        );
    }

    /* =====================================================
       SOLO GAME
    ===================================================== */

    function startSolo() {
        mode = "solo";
        difficulty = selectedDifficulty();

        const index = stages.indexOf(difficulty);

        if (index < 0 || index > unlockedStage) {
            difficulty = stages[unlockedStage];
        }

        scores = { X: 0, O: 0 };
        startRound();
    }

    function startRound() {
        board = Array(9).fill("");
        currentPlayer = "X";
        roundFinished = false;
        computerThinking = false;
        busy = false;

        show(el.game);

        el.gameMode.textContent =
            mode === "solo"
                ? "SOLO PRACTICE · " + stageSettings[difficulty].name.toUpperCase()
                : "SIMON & LESLIE · ONLINE";

        el.instruction.textContent =
            mode === "solo"
                ? "You are X. The computer is O."
                : "Simon is X. Leslie is O. Take turns on your own devices.";

        el.xName.textContent = mode === "solo" ? "You · X" : "Simon · X";
        el.oName.textContent = mode === "solo" ? "Computer · O" : "Leslie · O";

        renderBoard();
        updateScores();
        updateTurn();
    }

    function updateScores() {
        setText(el.xScore, scores.X);
        setText(el.oScore, scores.O);
    }

    function updateTurn() {
        const playerName =
            currentPlayer === "X"
                ? (mode === "solo" ? "Your turn" : "Simon's turn")
                : (mode === "solo" ? "Computer's turn" : "Leslie's turn");

        setText(el.turnText, playerName);

        if (el.turnIndicator) {
            el.turnIndicator.dataset.player = currentPlayer;
        }

        el.xCard?.classList.toggle("active", currentPlayer === "X");
        el.oCard?.classList.toggle("active", currentPlayer === "O");

        setText(
            el.gameMessage,
            mode === "solo" && currentPlayer === "O"
                ? "The computer is thinking..."
                : playerName + " — choose a square."
        );
    }

    /* =====================================================
       BOARD DISPLAY
    ===================================================== */

    function renderBoard() {
        if (!el.board) return;

        const cells = el.board.querySelectorAll(".tic-cell");

        cells.forEach((cell, index) => {
            const value = board[index] || "";

            cell.textContent = value;

            const multiplayerWaiting =
                mode === "couple" &&
                roomState?.phase !== "playing";

            const partnerTurn =
                mode === "couple" &&
                roomState?.phase === "playing" &&
                !isMyTurn();

            cell.disabled = Boolean(
                value ||
                roundFinished ||
                computerThinking ||
                busy ||
                multiplayerWaiting ||
                partnerTurn
            );

            cell.classList.toggle("tic-x", value === "X");
            cell.classList.toggle("tic-o", value === "O");
            cell.classList.toggle("taken", Boolean(value));

            cell.setAttribute(
                "aria-label",
                value
                    ? `Square ${index + 1}: ${value}`
                    : `Empty square ${index + 1}`
            );
        });
    }

    /* =====================================================
       WINNING AND DRAW RULES
    ===================================================== */

    function winningMark(position) {
        const lines = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],
            [0, 4, 8],
            [2, 4, 6]
        ];

        return lines.find(line =>
            position[line[0]] &&
            position[line[0]] === position[line[1]] &&
            position[line[1]] === position[line[2]]
        ) || null;
    }

    function availableMoves(position) {
        return position
            .map((value, index) => value === "" ? index : -1)
            .filter(index => index !== -1);
    }

    function winningMove(position, player) {
        for (const index of availableMoves(position)) {
            const copy = [...position];
            copy[index] = player;

            if (winningMark(copy)) return index;
        }

        return null;
    }

    /* =====================================================
       COMPUTER AI
    ===================================================== */

    function minimax(position, player, depth, alpha, beta) {
        const line = winningMark(position);

        if (line) {
            const winner = position[line[0]];
            return winner === "O" ? 10 + depth : -10 - depth;
        }

        const moves = availableMoves(position);

        if (!moves.length) return 0;
        if (depth <= 0) return evaluatePosition(position);

        if (player === "O") {
            let best = -Infinity;

            for (const move of moves) {
                position[move] = "O";

                best = Math.max(
                    best,
                    minimax(position, "X", depth - 1, alpha, beta)
                );

                position[move] = "";
                alpha = Math.max(alpha, best);

                if (beta <= alpha) break;
            }

            return best;
        }

        let best = Infinity;

        for (const move of moves) {
            position[move] = "X";

            best = Math.min(
                best,
                minimax(position, "O", depth - 1, alpha, beta)
            );

            position[move] = "";
            beta = Math.min(beta, best);

            if (beta <= alpha) break;
        }

        return best;
    }

    function evaluatePosition(position) {
        const lines = [
            [0, 1, 2], [3, 4, 5], [0, 3, 6],
            [1, 4, 7], [2, 5, 8], [0, 4, 8],
            [2, 4, 6]
        ];

        let score = 0;

        lines.forEach(line => {
            const x = line.filter(i => position[i] === "X").length;
            const o = line.filter(i => position[i] === "O").length;

            if (x && o) return;

            if (o === 2) score += 5;
            else if (o === 1) score += 1;

            if (x === 2) score -= 5;
            else if (x === 1) score -= 1;
        });

        if (position[4] === "O") score += 2;
        if (position[4] === "X") score -= 2;

        return score;
    }

    function chooseComputerMove() {
        const settings = stageSettings[difficulty];
        const moves = availableMoves(board);

        if (!moves.length) return null;

        const win = winningMove(board, "O");
        if (win !== null) return win;

        const block = winningMove(board, "X");

        if (block !== null && Math.random() >= settings.mistakeChance) {
            return block;
        }

        const ranked = moves.map(move => {
            const copy = [...board];
            copy[move] = "O";

            return {
                move,
                score: minimax(
                    copy,
                    "X",
                    settings.depth,
                    -Infinity,
                    Infinity
                )
            };
        });

        ranked.sort((a, b) => b.score - a.score);

        const count = settings.mistakeChance > 0.25
            ? 4
            : settings.mistakeChance > 0.1 ? 3 : 2;

        const candidates = ranked.slice(0, Math.min(ranked.length, count));
        const weights = candidates.map((item, index) => candidates.length - index);

        const total = weights.reduce((sum, weight) => sum + weight, 0);
        let random = Math.random() * total;

        for (let i = 0; i < candidates.length; i++) {
            random -= weights[i];

            if (random <= 0) return candidates[i].move;
        }

        return candidates[0].move;
    }

    /* =====================================================
       SOLO MOVES
    ===================================================== */

    function handleCellClick(event) {
        const cell = event.target.closest(".tic-cell");

        if (!cell || !el.board.contains(cell)) return;

        const index = Number(cell.dataset.cell);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index > 8 ||
            board[index] ||
            roundFinished ||
            computerThinking ||
            busy
        ) return;

        if (mode === "solo") {
            if (currentPlayer !== "X") return;
            makeSoloMove(index);
        } else {
            makeOnlineMove(index);
        }
    }

    function makeSoloMove(index) {
        if (roundFinished || board[index]) return;

        board[index] = currentPlayer;

        const line = winningMark(board);

        if (line) {
            renderBoard();
            finishSoloRound(currentPlayer, line);
            return;
        }

        if (availableMoves(board).length === 0) {
            renderBoard();
            finishSoloRound("draw");
            return;
        }

        currentPlayer = currentPlayer === "X" ? "O" : "X";

        renderBoard();
        updateTurn();

        if (currentPlayer === "O") {
            computerThinking = true;
            renderBoard();

            window.setTimeout(() => {
                if (
                    roundFinished ||
                    mode !== "solo" ||
                    currentPlayer !== "O"
                ) {
                    computerThinking = false;
                    renderBoard();
                    return;
                }

                const move = chooseComputerMove();
                computerThinking = false;

                if (move !== null) makeSoloMove(move);
            }, 550);
        }
    }

    /* =====================================================
       SOLO RESULTS
    ===================================================== */

    function finishSoloRound(winner, line) {
        roundFinished = true;

        // Only the winner receives a point.
        // A draw awards no points.
        if (winner === "X" || winner === "O") {
            scores[winner]++;
        }

        updateScores();
        renderBoard();

        if (line) {
            line.forEach(index => {
                const cell = el.board.querySelector(
                    `[data-cell="${index}"]`
                );

                cell?.classList.add("winning-cell");
            });
        }

        if (winner === "draw") {
            el.resultSymbol.textContent = "=";
            el.resultTitle.textContent = "It's a draw!";
            el.resultMessage.textContent =
                "A well-fought round! It's a draw, so neither player receives a point.";
        } else if (winner === "X") {
            el.resultSymbol.textContent = "X";
            el.resultTitle.textContent = "You win!";
            el.resultMessage.textContent = "Excellent play. You earned a point.";
            completeStage();
        } else {
            el.resultSymbol.textContent = "O";
            el.resultTitle.textContent = "Computer wins this round";
            el.resultMessage.textContent =
                "The computer earned a point. Try another strategy.";
        }

        el.resultXScore.textContent = scores.X;
        el.resultOScore.textContent = scores.O;

        show(el.result);
    }

    function completeStage() {
        const completedIndex = stages.indexOf(difficulty);

        if (completedIndex !== unlockedStage) return;

        if (completedIndex < 2) {
            unlockedStage = completedIndex + 1;
            saveProgress();

            el.resultMessage.textContent =
                `You won ${stageSettings[difficulty].name}! ` +
                `${stageSettings[stages[unlockedStage]].name} is now unlocked.`;
        } else {
            unlockedStage = 0;
            saveProgress();

            el.resultMessage.textContent =
                "Amazing! You completed all three stages. The challenge has restarted from Easy.";
        }

        updateStageOptions();
    }

    /* =====================================================
       CREATE OR FIND MULTIPLAYER ROOM
    ===================================================== */

    async function findUnfinishedRoom() {
        const { data, error } = await supabase
            .from("game_rooms")
            .select("*")
            .eq("couple_id", coupleId)
            .eq("game_type", GAME_TYPE)
            .in("status", ["waiting", "active"])
            .order("updated_at", { ascending: false })
            .limit(10);

        if (error) throw error;

        for (const room of data || []) {
            if (
                room.state?.phase === "completed" ||
                room.state?.phase === "cancelled"
            ) continue;

            const { data: player, error: playerError } = await supabase
                .from("game_players")
                .select("user_id")
                .eq("room_id", room.id)
                .eq("user_id", user.id)
                .maybeSingle();

            if (playerError) throw playerError;

            if (player) {
                roomId = room.id;
                roomState = room.state || {};

                await loadPlayers();

                return true;
            }
        }

        return false;
    }

    async function createRoom() {
        const initialState = {
            phase: "waiting",
            board: Array(9).fill(""),
            current_turn_user_id: null,
            score_by_user: {
                [user.id]: 0
            },
            winner_id: null,
            winning_line: [],
            last_move: null,
            round_number: 1,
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
        roomState = initialState;

        await loadPlayers();
        await subscribeToRoom();

        renderLobbyWaiting();
    }

    async function joinWaitingRoom() {
        const { data, error } = await supabase
            .from("game_rooms")
            .select("*")
            .eq("couple_id", coupleId)
            .eq("game_type", GAME_TYPE)
            .eq("status", "waiting")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        if (!data) return false;

        const { data: existing, error: existingError } = await supabase
            .from("game_players")
            .select("user_id")
            .eq("room_id", data.id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (existingError) throw existingError;

        roomId = data.id;
        roomState = data.state || {};

        if (!existing) {
            const { error: joinError } = await supabase.rpc(
                "join_game_room",
                { p_room_id: roomId }
            );

            if (joinError) {
                roomId = null;
                roomState = null;
                throw joinError;
            }
        }

        await loadPlayers();

        if (players.length !== 2) {
            renderLobbyWaiting();
            await subscribeToRoom();
            return true;
        }

        const firstPlayer = players.find(
            player => Number(player.player_number) === 1
        );

        if (!firstPlayer) {
            throw new Error("The first player could not be identified.");
        }

        const nextState = {
            ...roomState,
            phase: "playing",
            board: Array(9).fill(""),
            current_turn_user_id: firstPlayer.user_id,
            score_by_user: {
                ...(roomState.score_by_user || {}),
                [user.id]: Number(roomState.score_by_user?.[user.id] || 0),
                [firstPlayer.user_id]: Number(
                    roomState.score_by_user?.[firstPlayer.user_id] || 0
                )
            },
            winner_id: null,
            winning_line: [],
            last_move: null,
            started_at: new Date().toISOString()
        };

        await saveRoomState(nextState);
        await subscribeToRoom();

        return true;
    }

    /* =====================================================
       START MULTIPLAYER
    ===================================================== */

    async function startMultiplayer() {
        try {
            showLobbyButton("Connecting...");
            showLobbyMessage("Connecting to your shared EverUs game...");

            await waitForAuth();

            const resumed = await findUnfinishedRoom();

            if (!resumed) {
                const joined = await joinWaitingRoom();

                if (!joined) {
                    await createRoom();
                }
            } else {
                await subscribeToRoom();
            }

            await refreshRoom();

            startPolling();

            if (roomState?.phase === "completed") {
                renderOnlineResult();
            } else if (roomState?.phase === "waiting") {
                renderLobbyWaiting();
            } else {
                renderOnlineGame();
            }

        } catch (error) {
            console.error("Tic Tac Toe multiplayer:", error);

            show(el.lobby);
            showLobbyButton("Try connecting again");
            showLobbyMessage(
                error.message || "Could not connect to the shared game."
            );
        }
    }

    /* =====================================================
       LOBBY DISPLAY
    ===================================================== */

    function renderLobbyWaiting() {
        show(el.lobby);

        showLobbyButton("Refresh / resume game");

        const own = getMyPlayer();
        const partner = players.find(
            player => player.user_id !== user?.id
        );

        if (partner) {
            showLobbyMessage(
                "Both players are connected. Your game is ready. Press the button to enter."
            );
        } else {
            showLobbyMessage(
                `You are connected as ${own?.display_name || "Player 1"}. ` +
                "Waiting for your partner to join from their device. " +
                "This room will remain available while you wait."
            );
        }
    }

    /* =====================================================
       SAVE SHARED GAME STATE
    ===================================================== */

    async function saveRoomState(nextState) {
        if (saving) {
            throw new Error("A game update is already being saved.");
        }

        saving = true;

        try {
            const { data, error } = await supabase.rpc(
                "update_game_room_state",
                {
                    p_room_id: roomId,
                    p_state: nextState,
                    p_event_type: "state_updated"
                }
            );

            if (error) throw error;

            roomState = data || nextState;
            board = Array.isArray(roomState.board)
                ? [...roomState.board]
                : Array(9).fill("");

        } finally {
            saving = false;
        }
    }

    /* =====================================================
       REFRESH SHARED GAME
    ===================================================== */

    async function refreshRoom() {
        if (!roomId || !supabase || saving) return;

        const { data, error } = await supabase
            .from("game_rooms")
            .select("state,status")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        if (!data?.state) return;

        roomState = data.state;

        await loadPlayers();

        board = Array.isArray(roomState.board)
            ? [...roomState.board]
            : Array(9).fill("");

        if (roomState.phase === "completed") {
            renderOnlineResult();
        } else if (roomState.phase === "waiting") {
            renderLobbyWaiting();
        } else {
            renderOnlineGame();
        }
    }

    /* =====================================================
       REALTIME SUBSCRIPTION
    ===================================================== */

    async function subscribeToRoom() {
        if (!roomId) return;

        if (channel) {
            await supabase.removeChannel(channel);
            channel = null;
        }

        channel = supabase
            .channel(`tic-tac-toe-${roomId}`)
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "game_rooms",
                    filter: `id=eq.${roomId}`
                },
                async payload => {
                    if (saving || busy) return;

                    if (payload.new?.state) {
                        roomState = payload.new.state;

                        board = Array.isArray(roomState.board)
                            ? [...roomState.board]
                            : Array(9).fill("");

                        try {
                            await loadPlayers();
                        } catch (error) {
                            console.warn("Could not refresh Tic Tac Toe players:", error);
                        }

                        if (roomState.phase === "completed") {
                            renderOnlineResult();
                        } else if (roomState.phase === "waiting") {
                            renderLobbyWaiting();
                        } else {
                            renderOnlineGame();
                        }
                    }
                }
            )
            .subscribe();
    }

    /* =====================================================
       ONLINE GAME DISPLAY
    ===================================================== */

    function renderOnlineGame() {
        if (!roomState) return;

        mode = "couple";
        show(el.game);

        board = Array.isArray(roomState.board)
            ? [...roomState.board]
            : Array(9).fill("");

        scores.X = Number(
            roomState.score_by_user?.[getPlayerBySymbol("X")?.user_id] || 0
        );

        scores.O = Number(
            roomState.score_by_user?.[getPlayerBySymbol("O")?.user_id] || 0
        );

        const mySymbol = getSymbolForUser(user.id);

        el.gameMode.textContent = "SIMON & LESLIE · ONLINE";
        el.xName.textContent = getPlayerName("X") + " · X";
        el.oName.textContent = getPlayerName("O") + " · O";

        el.instruction.textContent =
            mySymbol
                ? `You are ${mySymbol}. Your moves are shared live.`
                : "Waiting for player information...";

        updateScores();

        const turnSymbol = roomState.current_turn_user_id
            ? getSymbolForUser(roomState.current_turn_user_id)
            : null;

        if (turnSymbol) {
            currentPlayer = turnSymbol;
        }

        el.xCard?.classList.toggle("active", turnSymbol === "X");
        el.oCard?.classList.toggle("active", turnSymbol === "O");

        if (roomState.phase === "playing") {
            const name = getPlayerName(turnSymbol);

            setText(
                el.turnText,
                isMyTurn() ? "Your turn" : `${name}'s turn`
            );

            if (el.turnIndicator) {
                el.turnIndicator.dataset.player = turnSymbol || "";
            }

            setText(
                el.gameMessage,
                isMyTurn()
                    ? "Your turn. Choose an empty square."
                    : `Waiting for ${name} to make a move.`
            );
        }

        roundFinished = roomState.phase !== "playing";

        renderBoard();
    }

    /* =====================================================
       ONLINE MOVE
    ===================================================== */

    async function makeOnlineMove(index) {
        if (
            busy ||
            !roomState ||
            roomState.phase !== "playing" ||
            !isMyTurn() ||
            board[index]
        ) return;

        busy = true;
        renderBoard();

        try {
            await refreshRoom();

            if (roomState.phase !== "playing") {
                return;
            }

            if (!isMyTurn()) {
                setText(el.gameMessage, "It is now your partner's turn.");
                return;
            }

            if (board[index]) return;

            const nextBoard = [...board];
            const symbol = getSymbolForUser(user.id);

            if (!symbol) {
                throw new Error("Your player position could not be identified.");
            }

            nextBoard[index] = symbol;

            const line = winningMark(nextBoard);
            const isDraw = !line && availableMoves(nextBoard).length === 0;

            const nextScores = {
                ...(roomState.score_by_user || {})
            };

            let phase = "playing";
            let winnerId = null;

            if (line) {
                nextScores[user.id] = Number(nextScores[user.id] || 0) + 1;
                phase = "completed";
                winnerId = user.id;
            } else if (isDraw) {
                // A draw awards no points to either player.
                phase = "completed";
            }

            const opponent = players.find(
                player => player.user_id !== user.id
            );

            const nextState = {
                ...roomState,
                board: nextBoard,
                phase,
                current_turn_user_id: phase === "playing"
                    ? opponent?.user_id || null
                    : null,
                score_by_user: nextScores,
                winner_id: winnerId,
                winning_line: line || [],
                last_move: {
                    user_id: user.id,
                    symbol,
                    cell: index,
                    at: new Date().toISOString()
                },
                round_number: Number(roomState.round_number || 1)
            };

            if (phase === "completed") {
                nextState.completed_at = new Date().toISOString();
            }

            await saveRoomState(nextState);

            if (phase === "completed") {
                renderOnlineResult();
            } else {
                renderOnlineGame();
            }

        } catch (error) {
            console.error("Tic Tac Toe move:", error);
            setText(
                el.gameMessage,
                error.message || "Your move could not be saved. Please try again."
            );

            await refreshRoom().catch(console.error);

        } finally {
            busy = false;
            renderBoard();
        }
    }

    /* =====================================================
       ONLINE RESULT
    ===================================================== */

    function renderOnlineResult() {
        if (!roomState) return;

        mode = "couple";
        roundFinished = true;

        const winnerId = roomState.winner_id || null;
        const winnerSymbol = winnerId ? getSymbolForUser(winnerId) : null;

        const xPlayer = getPlayerBySymbol("X");
        const oPlayer = getPlayerBySymbol("O");

        scores.X = Number(roomState.score_by_user?.[xPlayer?.user_id] || 0);
        scores.O = Number(roomState.score_by_user?.[oPlayer?.user_id] || 0);

        setText(el.resultXScore, scores.X);
        setText(el.resultOScore, scores.O);

        if (!winnerId) {
            el.resultSymbol.textContent = "=";
            el.resultTitle.textContent = "It's a draw!";
            el.resultMessage.textContent =
                "Neither player claimed three in a row. It's a draw, so no points are awarded.";
        } else {
            const winnerName = getPlayerName(winnerSymbol);

            el.resultSymbol.textContent = winnerSymbol;
            el.resultTitle.textContent = `${winnerName} wins!`;
            el.resultMessage.textContent =
                `${winnerName} completed three in a row and earned a point.`;
        }

        show(el.result);
    }

    /* =====================================================
       RESTART / PLAY AGAIN
    ===================================================== */

    async function restartOnlineRound() {
        if (!roomId || !roomState || busy) return;

        busy = true;

        try {
            await refreshRoom();

            if (!roomState || players.length !== 2) {
                throw new Error("Both players must be connected to start another round.");
            }

            const firstPlayer = players.find(
                player => Number(player.player_number) === 1
            );

            if (!firstPlayer) {
                throw new Error("Could not identify the first player.");
            }

            const nextState = {
                ...roomState,
                phase: "playing",
                board: Array(9).fill(""),
                current_turn_user_id: firstPlayer.user_id,
                winner_id: null,
                winning_line: [],
                last_move: null,
                round_number: Number(roomState.round_number || 1) + 1,
                started_at: new Date().toISOString(),
                completed_at: null
            };

            await saveRoomState(nextState);

            roundFinished = false;
            renderOnlineGame();

        } catch (error) {
            console.error("Tic Tac Toe restart:", error);
            setText(
                el.gameMessage,
                error.message || "Could not restart the round."
            );
        } finally {
            busy = false;
            renderBoard();
        }
    }

    function restartCurrentRound() {
        if (mode === "couple") {
            restartOnlineRound();
            return;
        }

        startRound();
    }

    /* =====================================================
       CLEANUP
    ===================================================== */

    function cleanupListeners() {
        if (pollTimer) clearInterval(pollTimer);

        pollTimer = null;

        if (channel && supabase) {
            supabase.removeChannel(channel).catch(console.error);
        }

        channel = null;
    }

    function returnHome() {
        computerThinking = false;
        roundFinished = false;

        // Keep the shared room intact so both players can resume.
        show(el.mode);
    }

    /* =====================================================
       POLLING BACKUP
    ===================================================== */

    function startPolling() {
        if (pollTimer) clearInterval(pollTimer);

        pollTimer = setInterval(() => {
            if (roomId && !busy && !saving) {
                refreshRoom().catch(error => {
                    console.warn("Tic Tac Toe refresh:", error);
                });
            }
        }, POLL_INTERVAL);
    }

    /* =====================================================
       EXIT MODAL
    ===================================================== */

    function requestExit() {
        el.exitModal?.classList.remove("hidden");
    }

    function closeExit() {
        el.exitModal?.classList.add("hidden");
    }

    function confirmExit() {
        closeExit();
        returnHome();
    }

    /* =====================================================
       INITIALISE AND RESUME
    ===================================================== */

    async function initialise() {
        if (initialised) return;
        initialised = true;

        updateStageOptions();
        show(el.mode);

        try {
            if (!window.everUsAuthReady) return;

            const ready = await window.everUsAuthReady;

            if (ready === false) return;

            await waitForAuth();

            const found = await findUnfinishedRoom();

            if (!found) return;

            mode = "couple";

            await subscribeToRoom();
            await refreshRoom();

            startPolling();

        } catch (error) {
            console.warn("Tic Tac Toe resume:", error);
        }
    }

    /* =====================================================
       EVENT LISTENERS
    ===================================================== */

    el.soloButton?.addEventListener("click", showSetup);
    el.multiplayerButton?.addEventListener("click", showLobby);

    el.backToModes?.addEventListener("click", () => show(el.mode));
    el.backFromLobby?.addEventListener("click", () => show(el.mode));

    el.multiplayerInfo?.addEventListener("click", async () => {
        await startMultiplayer();
    });

    el.difficulty.forEach(input => {
        input.addEventListener("change", () => {
            if (input.checked) setDifficulty(input.value);
        });
    });

    el.startSolo?.addEventListener("click", startSolo);

    el.board?.addEventListener("click", handleCellClick);

    el.restartRound?.addEventListener("click", restartCurrentRound);

    el.playAgain?.addEventListener("click", () => {
        if (mode === "couple") {
            restartOnlineRound();
        } else {
            startRound();
        }
    });

    el.returnHome?.addEventListener("click", returnHome);

    el.exitGame?.addEventListener("click", requestExit);
    el.cancelExit?.addEventListener("click", closeExit);
    el.exitBackdrop?.addEventListener("click", closeExit);
    el.confirmExit?.addEventListener("click", confirmExit);

    window.addEventListener("beforeunload", cleanupListeners);

    initialise();
});
