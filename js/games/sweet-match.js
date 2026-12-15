
(() => {
    "use strict";

    const $ = id => document.getElementById(id);

    const SIZE = 8;
    const TYPES = 6;
    const TURN_SECONDS = 30;
    const GAME_TYPE = "sweet-match";
    const POLL_MS = 2000;

    const SETTINGS = {
        easy: { moves: 30, target: 500 },
        medium: { moves: 25, target: 800 },
        hard: { moves: 20, target: 1100 }
    };

    const CANDIES = ["●", "◆", "♥", "✦", "■", "●"];
    const CANDY_NAMES = [
        "Strawberry", "Blueberry", "Heart",
        "Star", "Grape", "Lemon"
    ];

    const el = {
        mode: $("sweetModeSection"),
        setup: $("sweetSetup"),
        lobby: $("sweetLobby"),
        game: $("sweetGame"),
        complete: $("sweetComplete"),
        gameOver: $("sweetGameOver"),

        board: $("sweetBoard"),
        boardStatus: $("sweetBoardStatus"),
        score: $("sweetScore"),
        moves: $("sweetMoves"),
        level: $("sweetLevel"),
        target: $("sweetTarget"),
        progressText: $("sweetProgressText"),
        progressFill: $("sweetProgressFill"),

        finalScore: $("sweetFinalScore"),
        finalMoves: $("sweetFinalMoves"),
        finalLevel: $("sweetFinalLevel"),
        overScore: $("sweetOverScore"),
        overTarget: $("sweetOverTarget"),

        solo: $("soloModeButton"),
        multiplayer: $("multiplayerModeButton"),
        backModes: $("backToModes"),
        backLobby: $("backFromLobby"),
        startMultiplayer: $("startMultiplayerSetup"),
        start: $("startSweetGame"),
        exit: $("exitSweetGame"),
        restart: $("restartSweetGame"),
        nextLevel: $("nextSweetLevel"),
        replay: $("replaySweetGame"),
        tryAgain: $("trySweetAgain"),
        overHome: $("sweetOverHome")
    };

    let mode = "solo";
    let difficulty = "easy";
    let level = 1;

    let board = [];
    let selected = null;
    let score = 0;
    let movesLeft = 30;
    let target = 500;

    let busy = false;
    let gameEnded = false;

    let supabase = null;
    let user = null;
    let coupleId = null;

    let roomId = null;
    let roomState = null;
    let players = [];

    let channel = null;
    let pollTimer = null;
    let countdownTimer = null;

    let saving = false;
    let handlingTimeout = false;
    let lastTimeoutAttempt = 0;
    let pointerStart = null;
    let suppressClickUntil = 0;
    let initialised = false;

    /* =====================================================
       STYLES
    ===================================================== */

    function addStyles() {
        if ($("sweetMatchExtraStyles")) return;

        const style = document.createElement("style");
        style.id = "sweetMatchExtraStyles";

        style.textContent = `
            #sweetBoard {
                display:grid!important;
                grid-template-columns:repeat(8,minmax(0,1fr));
                gap:clamp(3px,1vw,8px);
                width:100%;
                max-width:540px;
                margin:18px auto;
                padding:12px;
                border-radius:22px;
                background:linear-gradient(145deg,#fff0f5,#f2eaff);
                border:1px solid #f0d7e7;
                box-shadow:0 12px 35px rgba(130,75,111,.12);
                box-sizing:border-box;
                touch-action:none;
                user-select:none;
                -webkit-user-select:none;
            }

            .sweet-cell {
                aspect-ratio:1;
                min-width:0;
                display:grid;
                place-items:center;
                border:1px solid rgba(255,255,255,.9);
                border-radius:13px;
                padding:0;
                cursor:grab;
                touch-action:none;
                user-select:none;
                -webkit-user-select:none;
                font-size:clamp(15px,3.8vw,27px);
                font-weight:800;
                color:white;
                text-shadow:0 2px 4px rgba(60,30,60,.18);
                box-shadow:inset 0 2px 5px rgba(255,255,255,.45),
                    0 3px 5px rgba(100,65,100,.09);
                transition:transform .15s ease,filter .15s ease;
            }

            .sweet-cell:active { cursor:grabbing; }
            .sweet-cell:hover { filter:brightness(1.06); }

            .sweet-cell.selected {
                outline:3px solid #a85b91;
                outline-offset:1px;
                transform:scale(.91);
                box-shadow:0 0 0 5px rgba(210,135,183,.2);
            }

            .sweet-cell.candy-0 { background:linear-gradient(145deg,#ff9ab8,#ed5e91); }
            .sweet-cell.candy-1 { background:linear-gradient(145deg,#9b9dff,#6668d8); }
            .sweet-cell.candy-2 { background:linear-gradient(145deg,#ff9fb5,#e95d83); }
            .sweet-cell.candy-3 { background:linear-gradient(145deg,#ffd77d,#e8a63e); }
            .sweet-cell.candy-4 { background:linear-gradient(145deg,#c39af0,#9566ce); }
            .sweet-cell.candy-5 { background:linear-gradient(145deg,#a6dfb3,#56ae7c); }

            .sweet-cell:disabled {
                cursor:default;
                opacity:.9;
            }

            .sweet-multiplayer-panel {
                width:min(100%,540px);
                margin:14px auto;
                padding:16px;
                border-radius:20px;
                background:linear-gradient(135deg,#fff5f8,#f7f0ff);
                border:1px solid #f0d9e8;
                box-shadow:0 8px 24px rgba(125,75,110,.08);
                box-sizing:border-box;
            }

            .sweet-player-row {
                display:flex;
                justify-content:space-between;
                gap:12px;
                flex-wrap:wrap;
            }

            .sweet-player {
                flex:1;
                min-width:100px;
                padding:11px;
                border-radius:14px;
                background:rgba(255,255,255,.8);
                border:1px solid #f0dce8;
                text-align:center;
            }

            .sweet-player.active {
                border:2px solid #d77eaa;
                background:#fff0f6;
                box-shadow:0 0 0 4px rgba(215,126,170,.12);
            }

            .sweet-player-name {
                font-size:12px;
                color:#89647b;
                margin-bottom:4px;
            }

            .sweet-player-score {
                font-size:22px;
                font-weight:800;
                color:#68405f;
            }

            .sweet-turn-message {
                margin-top:12px;
                text-align:center;
                font-weight:700;
                color:#754665;
            }

            .sweet-timer-wrap {
                margin-top:15px;
                padding:13px 15px;
                border-radius:16px;
                background:#fff;
                border:1px solid #f0dce8;
            }

            .sweet-timer-heading {
                display:flex;
                justify-content:space-between;
                align-items:center;
                margin-bottom:8px;
                color:#805b75;
                font-size:12px;
                font-weight:700;
            }

            .sweet-timer-number {
                font-size:23px;
                font-weight:900;
                color:#a64e82;
                font-variant-numeric:tabular-nums;
            }

            .sweet-timer-track {
                height:9px;
                overflow:hidden;
                border-radius:20px;
                background:#f5e6ee;
            }

            .sweet-timer-fill {
                height:100%;
                width:100%;
                border-radius:inherit;
                background:linear-gradient(90deg,#e9a5c5,#b987e6);
                transition:width .25s linear;
            }

            .sweet-timer-wrap.warning {
                background:#fff1f1;
                border-color:#f2b5bd;
            }

            .sweet-timer-wrap.warning .sweet-timer-number {
                color:#d34e60;
                animation:sweetPulse .8s infinite alternate;
            }

            .sweet-timer-wrap.warning .sweet-timer-fill {
                background:linear-gradient(90deg,#f5a1a1,#dc536d);
            }

            @keyframes sweetPulse {
                from { transform:scale(1); }
                to { transform:scale(1.09); }
            }

            .sweet-status-note {
                text-align:center;
                color:#896b82;
                font-size:13px;
                margin:9px 0 2px;
            }

            @media(max-width:420px) {
                #sweetBoard {
                    padding:7px;
                    gap:3px;
                    border-radius:15px;
                }

                .sweet-cell { border-radius:8px; }
                .sweet-multiplayer-panel { padding:11px; }
            }
        `;

        document.head.appendChild(style);
    }

    /* =====================================================
       SECTION DISPLAY
    ===================================================== */

    function showSection(section) {
        const sections = [
            el.mode, el.setup, el.lobby,
            el.game, el.complete, el.gameOver
        ];

        sections.forEach(item => {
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

            item.setAttribute("aria-hidden", String(!active));
        });
    }

    function setText(element, value) {
        if (element) element.textContent = String(value);
    }

    /* =====================================================
       BOARD ENGINE
    ===================================================== */

    function randomCandy() {
        return Math.floor(Math.random() * TYPES);
    }

    function createBoard() {
        const result = [];

        for (let r = 0; r < SIZE; r++) {
            result[r] = [];

            for (let c = 0; c < SIZE; c++) {
                let candy;
                let attempts = 0;

                do {
                    candy = randomCandy();
                    attempts++;
                } while (
                    attempts < 30 &&
                    (
                        (c >= 2 &&
                            result[r][c - 1] === candy &&
                            result[r][c - 2] === candy) ||
                        (r >= 2 &&
                            result[r - 1][c] === candy &&
                            result[r - 2][c] === candy)
                    )
                );

                result[r][c] = candy;
            }
        }

        return result;
    }

    function findMatches(grid) {
        const matched = new Set();

        for (let r = 0; r < SIZE; r++) {
            let start = 0;

            while (start < SIZE) {
                const candy = grid[r][start];
                let end = start + 1;

                while (end < SIZE && grid[r][end] === candy) end++;

                if (candy !== null && end - start >= 3) {
                    for (let c = start; c < end; c++) {
                        matched.add(`${r},${c}`);
                    }
                }

                start = end;
            }
        }

        for (let c = 0; c < SIZE; c++) {
            let start = 0;

            while (start < SIZE) {
                const candy = grid[start][c];
                let end = start + 1;

                while (end < SIZE && grid[end][c] === candy) end++;

                if (candy !== null && end - start >= 3) {
                    for (let r = start; r < end; r++) {
                        matched.add(`${r},${c}`);
                    }
                }

                start = end;
            }
        }

        return matched;
    }

    function collapseBoard(grid, matched) {
        const next = grid.map(row => [...row]);

        matched.forEach(position => {
            const [r, c] = position.split(",").map(Number);
            next[r][c] = null;
        });

        for (let c = 0; c < SIZE; c++) {
            const remaining = [];

            for (let r = SIZE - 1; r >= 0; r--) {
                if (next[r][c] !== null) remaining.push(next[r][c]);
            }

            for (let r = SIZE - 1; r >= 0; r--) {
                next[r][c] = remaining[SIZE - 1 - r] ?? randomCandy();
            }
        }

        return next;
    }

    function resolveCascades(grid) {
        let next = grid.map(row => [...row]);
        let gained = 0;
        let chain = 0;

        while (chain < 15) {
            const matches = findMatches(next);
            if (!matches.size) break;

            chain++;
            gained += matches.size * 60 * chain;
            next = collapseBoard(next, matches);
        }

        return { board: next, gained };
    }

    function hasPossibleMove(grid) {
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                for (const [dr, dc] of [[0, 1], [1, 0]]) {
                    const nr = r + dr;
                    const nc = c + dc;

                    if (nr >= SIZE || nc >= SIZE) continue;

                    const copy = grid.map(row => [...row]);

                    [copy[r][c], copy[nr][nc]] =
                        [copy[nr][nc], copy[r][c]];

                    if (findMatches(copy).size) return true;
                }
            }
        }

        return false;
    }

    function makePlayableBoard() {
        let result = createBoard();
        let attempts = 0;

        while (!hasPossibleMove(result) && attempts < 20) {
            result = createBoard();
            attempts++;
        }

        return result;
    }

    function validBoard(value) {
        return Array.isArray(value) &&
            value.length === SIZE &&
            value.every(row =>
                Array.isArray(row) &&
                row.length === SIZE &&
                row.every(candy =>
                    Number.isInteger(candy) &&
                    candy >= 0 &&
                    candy < TYPES
                )
            );
    }

    /* =====================================================
       AUTHENTICATION
    ===================================================== */

    async function waitForAuth() {
        if (window.everUsAuthReady) {
            const ready = await window.everUsAuthReady;

            if (ready === false) {
                throw new Error("Please sign in to play multiplayer.");
            }
        }

        supabase = window.everUsSupabase;

        if (!supabase) {
            throw new Error("Supabase has not loaded. Please refresh the page.");
        }

        // Verify the real Supabase session, not a stale window variable.
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        if (!data?.user?.id) {
            throw new Error("Your login session has expired. Please sign in again.");
        }

        user = data.user;

        const { data: membership, error: membershipError } = await supabase
            .from("couple_members")
            .select("couple_id,display_name")
            .eq("user_id", user.id)
            .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership?.couple_id) {
            throw new Error("Your account is not connected to an EverUs couple.");
        }

        coupleId = membership.couple_id;

        window.everUsCurrentUser = user;
        window.everUsCoupleId = coupleId;
        window.everUsMembership = membership;

        console.log("Sweet Match user verified:", {
            user_id: user.id,
            display_name: membership.display_name,
            couple_id: coupleId
        });
    }

    /* =====================================================
       PLAYER INFORMATION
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

        const { data: members, error: memberError } = await supabase
            .from("couple_members")
            .select("user_id,display_name")
            .eq("couple_id", coupleId)
            .in("user_id", ids);

        if (memberError) throw memberError;

        players = (data || []).map(player => ({
            ...player,
            display_name:
                members?.find(member => member.user_id === player.user_id)?.display_name ||
                (player.user_id === user?.id ? "You" : "Player")
        }));
    }

    function getPartnerId() {
        return players.find(player =>
            player.user_id !== user?.id
        )?.user_id || null;
    }

    function getPlayerName(id) {
        return players.find(player =>
            player.user_id === id
        )?.display_name ||
            (id === user?.id ? "You" : "Your partner");
    }

    function getMyScore() {
        return Number(roomState?.score_by_user?.[user?.id] || 0);
    }

    function isMyTurn() {
        return Boolean(
            user?.id &&
            roomState?.current_turn_user_id &&
            String(roomState.current_turn_user_id) === String(user.id)
        );
    }

    /* =====================================================
       BOARD RENDERING
    ===================================================== */

    function renderBoard() {
        if (!el.board || !validBoard(board)) return;

        el.board.innerHTML = "";

        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const candy = board[r][c];
                const button = document.createElement("button");

                button.type = "button";

                button.className =
                    `sweet-cell candy-${candy}` +
                    (selected?.r === r && selected?.c === c ? " selected" : "");

                button.textContent = CANDIES[candy] || "●";
                button.setAttribute("aria-label", CANDY_NAMES[candy] || "Sweet tile");

                button.dataset.row = r;
                button.dataset.col = c;

                const opponentTurn =
                    mode === "multiplayer" &&
                    roomState &&
                    !isMyTurn();

                const waiting =
                    mode === "multiplayer" &&
                    roomState?.phase !== "playing";

                button.disabled =
                    busy || gameEnded || opponentTurn || waiting;

                button.addEventListener("click", () => {
                    if (Date.now() < suppressClickUntil) return;
                    handleCellClick(r, c);
                });

                el.board.appendChild(button);
            }
        }
    }

    function areAdjacent(a, b) {
        return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
    }

    async function handleCellClick(r, c) {
        if (busy || gameEnded) return;

        if (mode === "multiplayer") {
            if (!roomState || roomState.phase !== "playing") return;

            if (!isMyTurn()) {
                setText(el.boardStatus, "It's your partner's turn.");
                return;
            }

            if (secondsRemaining() <= 0) {
                await checkTimeout();
                return;
            }
        }

        if (!selected) {
            selected = { r, c };
            renderBoard();
            return;
        }

        const destination = { r, c };

        if (selected.r === r && selected.c === c) {
            selected = null;
            renderBoard();
            return;
        }

        if (!areAdjacent(selected, destination)) {
            selected = destination;
            renderBoard();
            return;
        }

        await attemptSwap(selected, destination);
    }

    /* =====================================================
       SWIPE CONTROLS
    ===================================================== */

    function installSwipeControls() {
        if (!el.board || el.board.dataset.swipeReady === "yes") return;

        el.board.dataset.swipeReady = "yes";

        el.board.addEventListener("pointerdown", event => {
            const cell = event.target.closest(".sweet-cell");
            if (!cell || cell.disabled) return;

            pointerStart = {
                r: Number(cell.dataset.row),
                c: Number(cell.dataset.col),
                x: event.clientX,
                y: event.clientY
            };
        });

        el.board.addEventListener("pointerup", async event => {
            if (!pointerStart) return;

            const start = pointerStart;
            pointerStart = null;

            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;

            if (Math.hypot(dx, dy) < 12) return;

            suppressClickUntil = Date.now() + 500;

            const targetElement = document.elementFromPoint(
                event.clientX,
                event.clientY
            );

            const targetCell = targetElement?.closest(".sweet-cell");

            let destination = null;

            if (targetCell && el.board.contains(targetCell)) {
                destination = {
                    r: Number(targetCell.dataset.row),
                    c: Number(targetCell.dataset.col)
                };
            } else {
                const horizontal = Math.abs(dx) > Math.abs(dy);

                destination = {
                    r: start.r + (horizontal ? 0 : Math.sign(dy)),
                    c: start.c + (horizontal ? Math.sign(dx) : 0)
                };
            }

            if (
                !destination ||
                destination.r < 0 || destination.r >= SIZE ||
                destination.c < 0 || destination.c >= SIZE ||
                !areAdjacent(start, destination)
            ) return;

            selected = null;
            await attemptSwap(start, destination);
        });

        el.board.addEventListener("pointercancel", () => {
            pointerStart = null;
        });
    }

    /* =====================================================
       SWAP ENGINE
    ===================================================== */

    async function attemptSwap(a, b) {
        if (busy || gameEnded) return;

        if (mode === "multiplayer") {
            if (
                !roomState ||
                roomState.phase !== "playing" ||
                !isMyTurn()
            ) return;

            if (secondsRemaining() <= 0) {
                await checkTimeout();
                return;
            }
        }

        busy = true;

        const next = board.map(row => [...row]);

        [next[a.r][a.c], next[b.r][b.c]] =
            [next[b.r][b.c], next[a.r][a.c]];

        const matches = findMatches(next);

        if (!matches.size) {
            selected = null;
            busy = false;
            renderBoard();
            setText(el.boardStatus, "No match! Try another swap.");
            return;
        }

        const result = resolveCascades(next);
        selected = null;

        if (mode === "solo") {
            board = result.board;
            score += result.gained;
            movesLeft--;

            busy = false;

            if (!hasPossibleMove(board)) board = makePlayableBoard();

            renderSolo();

            if (score >= target) finishSolo(true);
            else if (movesLeft <= 0) finishSolo(false);

            return;
        }

        try {
            // Confirm the turn is still ours immediately before saving.
            await refreshRoom();

            if (!isMyTurn() || roomState.phase !== "playing") {
                throw new Error("The turn has changed. Please wait for your turn.");
            }

            if (secondsRemaining() <= 0) {
                throw new Error("Your turn has expired.");
            }

            const scores = { ...(roomState.score_by_user || {}) };

            scores[user.id] =
                Number(scores[user.id] || 0) + result.gained;

            const remaining = Math.max(
                0,
                Number(roomState.turns_left || 0) - 1
            );

            const partnerId = getPartnerId();

            if (!partnerId) {
                throw new Error("Waiting for your partner to join.");
            }

            let phase = "playing";
            let winnerId = null;

            if (scores[user.id] >= Number(roomState.target)) {
                phase = "completed";
                winnerId = user.id;
            } else if (remaining <= 0) {
                phase = "completed";

                const mine = Number(scores[user.id] || 0);
                const theirs = Number(scores[partnerId] || 0);

                winnerId = mine === theirs
                    ? null
                    : mine > theirs ? user.id : partnerId;
            }

            const now = Date.now();

            const nextState = {
                ...roomState,
                board: result.board,
                score_by_user: scores,
                turns_left: remaining,
                turn_number: Number(roomState.turn_number || 0) + 1,
                current_turn_user_id: partnerId,
                turn_deadline_at: phase === "playing"
                    ? new Date(now + TURN_SECONDS * 1000).toISOString()
                    : null,
                phase,
                winner_id: winnerId,
                last_action: {
                    type: "match",
                    by: user.id,
                    points: result.gained,
                    at: new Date(now).toISOString()
                }
            };

            await saveRoomState(nextState);

            setText(el.boardStatus, `You scored ${result.gained} points!`);

        } catch (error) {
            console.error("Sweet Match move:", error);
            setText(el.boardStatus, error.message || "Could not save your move.");

        } finally {
            busy = false;
            renderMultiplayer();
        }
    }

    /* =====================================================
       SOLO MODE
    ===================================================== */

    function startSolo() {
        mode = "solo";
        level = 1;
        startSoloLevel();
    }

    function startSoloLevel() {
        const settings = SETTINGS[difficulty];

        board = makePlayableBoard();
        score = 0;
        movesLeft = Math.max(12, settings.moves - (level - 1));
        target = settings.target + (level - 1) * 350;

        selected = null;
        gameEnded = false;
        busy = false;

        showSection(el.game);
        renderSolo();

        setText(el.boardStatus, "Match three or more sweet treats!");
    }

    function renderSolo() {
        setText(el.score, score);
        setText(el.moves, movesLeft);
        setText(el.level, level);
        setText(el.target, target);

        const percent = Math.min(100, Math.round(score / target * 100));

        setText(el.progressText, `${percent}%`);

        if (el.progressFill) el.progressFill.style.width = `${percent}%`;

        renderBoard();
    }

    function finishSolo(won) {
        gameEnded = true;
        busy = false;
        renderBoard();

        if (won) {
            setText(el.finalScore, score);
            setText(el.finalMoves, movesLeft);
            setText(el.finalLevel, level);
            showSection(el.complete);
        } else {
            setText(el.overScore, score);
            setText(el.overTarget, target);
            showSection(el.gameOver);
        }
    }

    /* =====================================================
       FIND EXISTING ROOM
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

            const { data: membership, error: membershipError } = await supabase
                .from("game_players")
                .select("user_id")
                .eq("room_id", room.id)
                .eq("user_id", user.id)
                .maybeSingle();

            if (membershipError) throw membershipError;

            if (membership) {
                roomId = room.id;
                roomState = room.state || {};

                await loadPlayers();

                return true;
            }
        }

        return false;
    }

    /* =====================================================
       LOAD PLAYERS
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

        const { data: members, error: memberError } = await supabase
            .from("couple_members")
            .select("user_id,display_name")
            .eq("couple_id", coupleId)
            .in("user_id", ids);

        if (memberError) throw memberError;

        players = (data || []).map(player => ({
            ...player,
            display_name:
                members?.find(member => member.user_id === player.user_id)?.display_name ||
                (player.user_id === user.id ? "You" : "Player")
        }));
    }

    /* =====================================================
       CREATE ROOM
    ===================================================== */

    async function createRoom() {
        const settings = SETTINGS[difficulty];

        const initialState = {
            phase: "waiting",
            difficulty,
            level: 1,
            board: makePlayableBoard(),
            score_by_user: { [user.id]: 0 },
            turns_left: settings.moves * 2,
            target: settings.target,
            turn_number: 0,
            current_turn_user_id: user.id,
            turn_deadline_at: null,
            winner_id: null,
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
    }

    /* =====================================================
       JOIN PARTNER'S ROOM
    ===================================================== */

    async function joinExistingRoom() {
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

        // Make sure this user is not already a player.
        const { data: existingPlayer, error: playerError } = await supabase
            .from("game_players")
            .select("user_id")
            .eq("room_id", data.id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (playerError) throw playerError;

        if (existingPlayer) {
            roomId = data.id;
            roomState = data.state;
            await loadPlayers();
            await subscribeToRoom();
            return true;
        }

        roomId = data.id;
        roomState = data.state;

        const { error: joinError } = await supabase.rpc(
            "join_game_room",
            { p_room_id: roomId }
        );

        if (joinError) {
            roomId = null;
            roomState = null;
            return false;
        }

        await loadPlayers();

        if (players.length !== 2) {
            throw new Error("Your partner has not joined the game yet.");
        }

        const firstPlayer = [...players].sort(
            (a, b) => a.player_number - b.player_number
        )[0];

        const scores = {
            ...(roomState.score_by_user || {}),
            [user.id]: Number(roomState.score_by_user?.[user.id] || 0)
        };

        const now = Date.now();

        await saveRoomState({
            ...roomState,
            phase: "playing",
            score_by_user: scores,
            current_turn_user_id: firstPlayer.user_id,
            turn_deadline_at: new Date(now + TURN_SECONDS * 1000).toISOString(),
            last_action: {
                type: "game_started",
                by: user.id,
                at: new Date(now).toISOString()
            }
        });

        await subscribeToRoom();

        return true;
    }

    /* =====================================================
       START MULTIPLAYER
    ===================================================== */

    async function startMultiplayer() {
        try {
            await waitForAuth();

            showSection(el.game);
            setText(el.boardStatus, "Connecting to your shared game...");

            const resumed = await findUnfinishedRoom();

            if (!resumed) {
                const joined = await joinExistingRoom();

                if (!joined) {
                    await createRoom();
                }
            } else {
                // Existing player: resume, never join the same room again.
                await subscribeToRoom();
            }

            await refreshRoom();

            showSection(el.game);
            renderMultiplayer();

            startPolling();
            startCountdown();

        } catch (error) {
            console.error("Sweet Match multiplayer:", error);

            setText(
                el.boardStatus,
                error.message || "Could not connect to your game."
            );

            showSection(el.lobby);
        }
    }

    /* =====================================================
       SAVE SHARED STATE
    ===================================================== */

    async function saveRoomState(nextState) {
        if (saving) throw new Error("A move is already being saved.");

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

            if (validBoard(roomState.board)) {
                board = roomState.board;
            }

            renderMultiplayer();

        } finally {
            saving = false;
        }
    }

    /* =====================================================
       REFRESH ROOM
    ===================================================== */

    async function refreshRoom() {
        if (!roomId || !supabase) return;

        const { data, error } = await supabase
            .from("game_rooms")
            .select("state,status")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        if (data?.state && !saving) {
            roomState = data.state;

            if (validBoard(roomState.board)) {
                board = roomState.board;
            }

            await loadPlayers();

            if (roomState.phase === "completed") {
                finishMultiplayer();
            } else {
                renderMultiplayer();
            }
        }
    }

    /* =====================================================
       REALTIME
    ===================================================== */

    async function subscribeToRoom() {
        if (!roomId) return;

        if (channel) {
            await supabase.removeChannel(channel);
            channel = null;
        }

        channel = supabase
            .channel(`sweet-match-${roomId}`)
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "game_rooms",
                    filter: `id=eq.${roomId}`
                },
                async payload => {
                    if (saving) return;

                    if (payload.new?.state) {
                        roomState = payload.new.state;

                        if (validBoard(roomState.board)) {
                            board = roomState.board;
                        }

                        try {
                            await loadPlayers();
                        } catch (error) {
                            console.warn("Player refresh failed:", error);
                        }

                        if (roomState.phase === "completed") {
                            finishMultiplayer();
                        } else {
                            renderMultiplayer();
                        }
                    }
                }
            )
            .subscribe();
    }

    /* =====================================================
       30-SECOND TIMER
    ===================================================== */

    function secondsRemaining() {
        const deadline = roomState?.turn_deadline_at;

        if (!deadline) return 0;

        return Math.max(
            0,
            Math.ceil((new Date(deadline).getTime() - Date.now()) / 1000)
        );
    }

    async function checkTimeout() {
        if (
            handlingTimeout ||
            saving ||
            busy ||
            !roomId ||
            !roomState ||
            roomState.phase !== "playing" ||
            secondsRemaining() > 0
        ) return;

        if (Date.now() - lastTimeoutAttempt < 1000) return;

        lastTimeoutAttempt = Date.now();
        handlingTimeout = true;

        try {
            const { data, error } = await supabase.rpc(
                "expire_sweet_match_turn",
                { p_room_id: roomId }
            );

            if (error) throw error;

            if (data && typeof data === "object") {
                roomState = data;

                if (validBoard(roomState.board)) {
                    board = roomState.board;
                }

                renderMultiplayer();
            } else {
                await refreshRoom();
            }

        } catch (error) {
            console.error("Sweet Match timeout:", error);
        } finally {
            handlingTimeout = false;
        }
    }

    function startCountdown() {
        if (countdownTimer) clearInterval(countdownTimer);

        countdownTimer = setInterval(() => {
            if (
                mode !== "multiplayer" ||
                !roomState ||
                roomState.phase !== "playing"
            ) return;

            updateTimerDisplay();

            if (secondsRemaining() <= 0) {
                checkTimeout();
            }
        }, 250);
    }

    function updateTimerDisplay() {
        const timer = $("sweetTimerNumber");
        const fill = $("sweetTimerFill");
        const wrap = $("sweetTimerWrap");

        if (!timer || !fill || !wrap) return;

        const seconds = secondsRemaining();

        timer.textContent = `${seconds}s`;

        fill.style.width =
            `${Math.max(0, seconds / TURN_SECONDS * 100)}%`;

        wrap.classList.toggle("warning", seconds <= 10);
    }

    /* =====================================================
       MULTIPLAYER PANEL
    ===================================================== */

    function ensureMultiplayerPanel() {
        if ($("sweetMultiplayerPanel")) return;

        const panel = document.createElement("div");

        panel.id = "sweetMultiplayerPanel";
        panel.className = "sweet-multiplayer-panel";

        panel.innerHTML = `
            <div class="sweet-player-row">
                <div class="sweet-player" id="sweetPlayerOne">
                    <div class="sweet-player-name" id="sweetPlayerOneName">Player 1</div>
                    <div class="sweet-player-score" id="sweetPlayerOneScore">0</div>
                </div>

                <div class="sweet-player" id="sweetPlayerTwo">
                    <div class="sweet-player-name" id="sweetPlayerTwoName">Player 2</div>
                    <div class="sweet-player-score" id="sweetPlayerTwoScore">0</div>
                </div>
            </div>

            <div class="sweet-turn-message" id="sweetTurnMessage">
                Waiting for your partner...
            </div>

            <div class="sweet-timer-wrap" id="sweetTimerWrap">
                <div class="sweet-timer-heading">
                    <span>TIME LEFT FOR THIS TURN</span>
                    <span class="sweet-timer-number" id="sweetTimerNumber">30s</span>
                </div>

                <div class="sweet-timer-track">
                    <div class="sweet-timer-fill" id="sweetTimerFill"></div>
                </div>
            </div>

            <div class="sweet-status-note" id="sweetTimeoutNote">
                Make a match before time runs out!
            </div>
        `;

        if (el.board?.parentElement) {
            el.board.parentElement.insertBefore(panel, el.board);
        }
    }

    /* =====================================================
       MULTIPLAYER DISPLAY
    ===================================================== */

    function renderMultiplayer() {
        if (!roomState) return;

        if (validBoard(roomState.board)) {
            board = roomState.board;
        }

        ensureMultiplayerPanel();

        const ordered = [...players].sort(
            (a, b) => a.player_number - b.player_number
        );

        ordered.forEach((player, index) => {
            const number = index + 1;

            setText($(`sweetPlayer${number}Name`), player.display_name);

            setText(
                $(`sweetPlayer${number}Score`),
                Number(roomState.score_by_user?.[player.user_id] || 0)
            );

            const card = $(`sweetPlayer${number}`);

            if (card) {
                card.classList.toggle(
                    "active",
                    roomState.current_turn_user_id === player.user_id &&
                    roomState.phase === "playing"
                );
            }
        });

        if (roomState.phase === "waiting") {
            setText($("sweetTurnMessage"), "Waiting for your partner to join...");
            setText($("sweetTimeoutNote"), "Your game starts when both players are ready.");
            setText(el.boardStatus, "Waiting for your partner...");

        } else if (roomState.phase === "completed") {
            finishMultiplayer();
            return;

        } else {
            const myTurn = isMyTurn();
            const currentName = getPlayerName(roomState.current_turn_user_id);

            setText(
                $("sweetTurnMessage"),
                myTurn ? "It's your turn! Make a match!" : `${currentName} is playing...`
            );

            const action = roomState.last_action;

            if (action?.type === "timeout") {
                setText(
                    $("sweetTimeoutNote"),
                    `${getPlayerName(action.by)} ran out of time. The turn has passed!`
                );
            } else {
                setText(
                    $("sweetTimeoutNote"),
                    myTurn
                        ? "You have 30 seconds to make your move."
                        : "Your partner has 30 seconds to make a move."
                );
            }

            setText(
                el.boardStatus,
                myTurn
                    ? "Swap neighbouring tiles to match three or more."
                    : `${currentName} is playing. Your turn is next.`
            );

            updateTimerDisplay();
        }

        setText(el.score, getMyScore());
        setText(el.moves, roomState.turns_left ?? 0);
        setText(el.level, roomState.level || 1);
        setText(el.target, roomState.target ?? 0);

        const highestScore = Math.max(
            ...Object.values(roomState.score_by_user || {}).map(Number),
            0
        );

        const percent = roomState.target
            ? Math.min(100, Math.round(highestScore / roomState.target * 100))
            : 0;

        setText(el.progressText, `${percent}%`);

        if (el.progressFill) {
            el.progressFill.style.width = `${percent}%`;
        }

        renderBoard();
    }

    /* =====================================================
       MULTIPLAYER COMPLETION
    ===================================================== */

    function finishMultiplayer() {
        gameEnded = true;

        if (countdownTimer) clearInterval(countdownTimer);
        if (pollTimer) clearInterval(pollTimer);

        countdownTimer = null;
        pollTimer = null;

        const winner = roomState.winner_id;
        const winnerName = winner ? getPlayerName(winner) : null;

        setText(el.finalScore, getMyScore());
        setText(el.finalMoves, roomState.turns_left ?? 0);
        setText(el.finalLevel, roomState.level || 1);

        showSection(el.complete);

        const heading = el.complete?.querySelector("h1, h2, .completion-title");

        if (heading) {
            heading.textContent = winnerName
                ? `${winnerName} wins Sweet Match!`
                : "It's a sweet tie!";
        }

        const message = el.complete?.querySelector(
            ".completion-message, .success-message, p"
        );

        if (message) {
            message.textContent = winnerName
                ? `${winnerName} won your shared candy challenge.`
                : "You both finished with the same score. Well played!";
        }
    }

    /* =====================================================
       POLLING BACKUP
    ===================================================== */

    function startPolling() {
        if (pollTimer) clearInterval(pollTimer);

        pollTimer = setInterval(() => {
            if (roomId && !busy && !saving) {
                refreshRoom().catch(error => {
                    console.warn("Sweet Match refresh:", error);
                });
            }
        }, POLL_MS);
    }

    /* =====================================================
       CLEANUP
    ===================================================== */

    function cleanupRoomListeners() {
        if (pollTimer) clearInterval(pollTimer);
        if (countdownTimer) clearInterval(countdownTimer);

        pollTimer = null;
        countdownTimer = null;

        if (channel && supabase) {
            supabase.removeChannel(channel).catch(console.error);
        }

        channel = null;
    }

    /* =====================================================
       BUTTONS
    ===================================================== */

    el.solo?.addEventListener("click", () => {
        mode = "solo";
        showSection(el.setup);
    });

    el.multiplayer?.addEventListener("click", () => {
        mode = "multiplayer";
        showSection(el.lobby);
    });

    el.backModes?.addEventListener("click", () => showSection(el.mode));
    el.backLobby?.addEventListener("click", () => showSection(el.mode));

    el.startMultiplayer?.addEventListener("click", () => {
        mode = "multiplayer";
        showSection(el.setup);
    });

    el.start?.addEventListener("click", async () => {
        const selectedDifficulty =
            document.querySelector('input[name="sweetDifficulty"]:checked') ||
            document.querySelector('input[name="difficulty"]:checked');

        if (
            selectedDifficulty?.value &&
            SETTINGS[selectedDifficulty.value]
        ) {
            difficulty = selectedDifficulty.value;
        }

        if (mode === "multiplayer") {
            gameEnded = false;
            await startMultiplayer();
        } else {
            startSolo();
        }
    });

    el.exit?.addEventListener("click", () => {
        cleanupRoomListeners();

        roomId = null;
        roomState = null;
        players = [];
        gameEnded = false;

        showSection(el.mode);
    });

    el.restart?.addEventListener("click", () => {
        if (mode === "multiplayer") {
            setText(el.boardStatus, "A shared match cannot be restarted from one device.");
            return;
        }

        startSoloLevel();
    });

    el.nextLevel?.addEventListener("click", () => {
        if (mode !== "solo") return;
        level++;
        startSoloLevel();
    });

    el.replay?.addEventListener("click", () => {
        if (mode === "multiplayer") {
            cleanupRoomListeners();
            roomId = null;
            roomState = null;
            players = [];
            showSection(el.mode);
            return;
        }

        level = 1;
        startSoloLevel();
    });

    el.tryAgain?.addEventListener("click", () => {
        if (mode === "multiplayer") {
            cleanupRoomListeners();
            roomId = null;
            roomState = null;
            players = [];
            showSection(el.mode);
            return;
        }

        startSoloLevel();
    });

    el.overHome?.addEventListener("click", () => {
        cleanupRoomListeners();

        roomId = null;
        roomState = null;
        players = [];
        gameEnded = false;

        showSection(el.mode);
    });

    /* =====================================================
       RESUME EXISTING ROOM
    ===================================================== */

    async function initialise() {
        if (initialised) return;
        initialised = true;

        addStyles();
        installSwipeControls();
        showSection(el.mode);

        try {
            if (!window.everUsAuthReady) return;

            const ready = await window.everUsAuthReady;
            if (ready === false) return;

            await waitForAuth();

            const found = await findUnfinishedRoom();

            if (!found) return;

            mode = "multiplayer";
            gameEnded = false;

            await subscribeToRoom();
            await refreshRoom();

            if (roomState?.phase === "completed") return;

            showSection(el.game);
            renderMultiplayer();

            startPolling();
            startCountdown();

        } catch (error) {
            console.warn("Sweet Match resume:", error);
        }
    }

    /* =====================================================
       START
    ===================================================== */

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialise, { once: true });
    } else {
        initialise();
    }

})();
