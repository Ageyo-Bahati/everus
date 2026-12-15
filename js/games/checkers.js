
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* =========================================
     EVERUS CHECKERS
     Supabase Multiplayer + Computer Practice
     ========================================= */

  const $ = id => document.getElementById(id);

  const el = {
    setup: $("checkersSetup"),
    game: $("checkersGame"),
    result: $("checkersResult"),
    localMode: $("checkersLocalMode"),
    computerMode: $("checkersComputerMode"),
    difficultyPanel: $("checkersDifficulty"),
    start: $("checkersStart"),
    gameModeLabel: $("checkersGameModeLabel"),
    board: $("checkersBoard"),
    message: $("checkersMessage"),
    turnText: $("checkersTurnText"),
    turnPanel: $("checkersTurnPanel"),
    redCard: $("checkersRedCard"),
    blackCard: $("checkersBlackCard"),
    redScore: $("checkersRedScore"),
    blackScore: $("checkersBlackScore"),
    exit: $("checkersExit"),
    newGame: $("checkersNewGame"),
    restart: $("checkersRestart"),
    resultIcon: $("checkersResultIcon"),
    resultTitle: $("checkersResultTitle"),
    resultMessage: $("checkersResultMessage"),
    resultRedScore: $("checkersResultRedScore"),
    resultBlackScore: $("checkersResultBlackScore"),
    playAgain: $("checkersPlayAgain"),
    resultHome: $("checkersResultHome"),
    exitModal: $("checkersExitModal"),
    exitBackdrop: $("checkersExitBackdrop"),
    cancelExit: $("checkersCancelExit"),
    confirmExit: $("checkersConfirmExit")
  };

  const required = [
    "setup", "game", "board", "localMode", "computerMode",
    "start", "message", "turnText", "redScore", "blackScore"
  ];

  if (required.some(key => !el[key])) {
    console.error("Checkers: Required HTML elements are missing.");
    return;
  }

  const SIZE = 8;
  const GAME_TYPE = "checkers";
  const POLL_INTERVAL = 2500;

  const DIFFICULTIES = {
    easy: { name: "Easy", depth: 2, mistakeChance: 0.48, tolerance: 100 },
    medium: { name: "Medium", depth: 3, mistakeChance: 0.24, tolerance: 55 },
    hard: { name: "Hard", depth: 4, mistakeChance: 0.08, tolerance: 25 }
  };

  let selectedDifficulty = "easy";
  let gameMode = "local";
  let board = [];
  let currentPlayer = "red";
  let selectedSquare = null;
  let legalMoves = [];
  let forcedPiece = null;

  let gameActive = false;
  let computerThinking = false;
  let computerTimer = null;

  let redPoints = 0;
  let blackPoints = 0;

  // Supabase multiplayer state.
  let supabase = null;
  let currentUser = null;
  let coupleId = null;
  let roomId = null;
  let playerNumber = null;
  let redUserId = null;
  let blackUserId = null;
  let roomState = null;
  let roomChannel = null;
  let pollTimer = null;
  let saving = false;
  let lastAppliedState = null;
  let onlineReady = false;
  let loadingRoom = false;

  /* =========================================
     GENERAL HELPERS
     ========================================= */

  const cloneBoard = source =>
    source.map(row => row.map(piece => piece ? { ...piece } : null));

  const inside = (r, c) =>
    r >= 0 && r < SIZE && c >= 0 && c < SIZE;

  const sameSquare = (a, b) =>
    !!a && !!b && a.r === b.r && a.c === b.c;

  const opponent = color =>
    color === "red" ? "black" : "red";

  function getDifficulty() {
    const selected = document.querySelector(
      'input[name="checkersDifficulty"]:checked'
    );

    if (selected && DIFFICULTIES[selected.value]) {
      selectedDifficulty = selected.value;
    }

    return DIFFICULTIES[selectedDifficulty];
  }

  function setMessage(message) {
    el.message.textContent = message;
  }

  function clearComputerTimer() {
    if (computerTimer) {
      clearTimeout(computerTimer);
      computerTimer = null;
    }
    computerThinking = false;
  }

  function showGame() {
    el.setup.classList.add("hidden");
    el.result.classList.add("hidden");
    el.game.classList.remove("hidden");
  }

  function showSetup() {
    el.game.classList.add("hidden");
    el.result.classList.add("hidden");
    el.setup.classList.remove("hidden");
  }

  /* =========================================
     BOARD CREATION
     ========================================= */

  function createInitialBoard() {
    const next = Array.from(
      { length: SIZE },
      () => Array(SIZE).fill(null)
    );

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < SIZE; c++) {
        if ((r + c) % 2 === 1) {
          next[r][c] = { color: "black", king: false };
        }
      }
    }

    for (let r = 5; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if ((r + c) % 2 === 1) {
          next[r][c] = { color: "red", king: false };
        }
      }
    }

    return next;
  }

  function validBoard(candidate) {
    if (!Array.isArray(candidate) || candidate.length !== SIZE) {
      return false;
    }

    return candidate.every(row =>
      Array.isArray(row) &&
      row.length === SIZE &&
      row.every(piece =>
        piece === null ||
        (
          piece &&
          (piece.color === "red" || piece.color === "black") &&
          typeof piece.king === "boolean"
        )
      )
    );
  }

  /* =========================================
     CHECKERS MOVEMENT RULES
     ========================================= */

  function directions(piece) {
    if (piece.king) {
      return [
        [-1, -1], [-1, 1],
        [1, -1], [1, 1]
      ];
    }

    return piece.color === "red"
      ? [[-1, -1], [-1, 1]]
      : [[1, -1], [1, 1]];
  }

  function getCaptureSteps(position, r, c) {
    const piece = position[r][c];
    if (!piece) return [];

    const steps = [];

    for (const [dr, dc] of directions(piece)) {
      const middleR = r + dr;
      const middleC = c + dc;
      const targetR = r + dr * 2;
      const targetC = c + dc * 2;

      if (!inside(targetR, targetC)) continue;

      const middle = position[middleR][middleC];

      if (
        middle &&
        middle.color !== piece.color &&
        !position[targetR][targetC]
      ) {
        steps.push({
          from: { r, c },
          to: { r: targetR, c: targetC },
          captured: { r: middleR, c: middleC }
        });
      }
    }

    return steps;
  }

  function getSimpleSteps(position, r, c) {
    const piece = position[r][c];
    if (!piece) return [];

    const steps = [];

    for (const [dr, dc] of directions(piece)) {
      const targetR = r + dr;
      const targetC = c + dc;

      if (
        inside(targetR, targetC) &&
        !position[targetR][targetC]
      ) {
        steps.push({
          from: { r, c },
          to: { r: targetR, c: targetC },
          captured: null
        });
      }
    }

    return steps;
  }

  function getAllCaptures(position, color) {
    const captures = [];

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const piece = position[r][c];

        if (piece && piece.color === color) {
          captures.push(...getCaptureSteps(position, r, c));
        }
      }
    }

    return captures;
  }

  function getLegalSteps(position, color, r, c, forced) {
    const piece = position[r][c];

    if (!piece || piece.color !== color) return [];

    if (forced && !sameSquare(forced, { r, c })) {
      return [];
    }

    const captures = getAllCaptures(position, color);

    if (captures.length) {
      return getCaptureSteps(position, r, c);
    }

    if (forced) return [];

    return getSimpleSteps(position, r, c);
  }

  function promoteIfNeeded(position, r, c) {
    const piece = position[r][c];

    if (!piece || piece.king) return false;

    if (
      (piece.color === "red" && r === 0) ||
      (piece.color === "black" && r === 7)
    ) {
      piece.king = true;
      return true;
    }

    return false;
  }

  function applyStep(position, step) {
    const piece = position[step.from.r][step.from.c];

    position[step.from.r][step.from.c] = null;
    position[step.to.r][step.to.c] = piece;

    if (step.captured) {
      position[step.captured.r][step.captured.c] = null;
    }

    const promoted = promoteIfNeeded(
      position,
      step.to.r,
      step.to.c
    );

    return { promoted };
  }

  /* =========================================
     COMPUTER MOVE GENERATION
     ========================================= */

  function getCompleteTurnMoves(position, color) {
    const captures = getAllCaptures(position, color);

    if (captures.length) {
      const completeMoves = [];

      function extendCapture(currentBoard, r, c, path, taken) {
        const nextCaptures = getCaptureSteps(currentBoard, r, c);

        if (!nextCaptures.length) {
          completeMoves.push({
            path: [...path],
            captures: [...taken]
          });
          return;
        }

        for (const step of nextCaptures) {
          const nextBoard = cloneBoard(currentBoard);
          const result = applyStep(nextBoard, step);

          const nextPath = [
            ...path,
            { r: step.to.r, c: step.to.c }
          ];

          const nextTaken = [...taken, step.captured];

          if (result.promoted) {
            completeMoves.push({
              path: nextPath,
              captures: nextTaken
            });
          } else {
            extendCapture(
              nextBoard,
              step.to.r,
              step.to.c,
              nextPath,
              nextTaken
            );
          }
        }
      }

      for (const first of captures) {
        const nextBoard = cloneBoard(position);
        const result = applyStep(nextBoard, first);

        const path = [
          { r: first.from.r, c: first.from.c },
          { r: first.to.r, c: first.to.c }
        ];

        const taken = [first.captured];

        if (result.promoted) {
          completeMoves.push({ path, captures: taken });
        } else {
          extendCapture(
            nextBoard,
            first.to.r,
            first.to.c,
            path,
            taken
          );
        }
      }

      return completeMoves;
    }

    const moves = [];

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const piece = position[r][c];

        if (!piece || piece.color !== color) continue;

        for (const step of getSimpleSteps(position, r, c)) {
          moves.push({
            path: [
              { r, c },
              { r: step.to.r, c: step.to.c }
            ],
            captures: []
          });
        }
      }
    }

    return moves;
  }

  function applyCompleteMove(position, move) {
    const next = cloneBoard(position);
    const start = move.path[0];
    const piece = next[start.r][start.c];

    next[start.r][start.c] = null;

    for (const captured of move.captures) {
      next[captured.r][captured.c] = null;
    }

    const end = move.path[move.path.length - 1];

    next[end.r][end.c] = piece;
    promoteIfNeeded(next, end.r, end.c);

    return next;
  }

  /* =========================================
     COMPUTER STRATEGY
     ========================================= */

  function evaluateBoard(position, perspective) {
    let score = 0;

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const piece = position[r][c];
        if (!piece) continue;

        let value = piece.king ? 180 : 100;

        if (!piece.king) {
          const progress = piece.color === "red" ? 7 - r : r;
          value += progress * 5;
        }

        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          value += 5;
        }

        let friendlyNeighbours = 0;

        for (const [dr, dc] of directions(piece)) {
          const nr = r + dr;
          const nc = c + dc;

          if (!inside(nr, nc)) continue;

          const neighbour = position[nr][nc];

          if (neighbour && neighbour.color === piece.color) {
            friendlyNeighbours++;
          }
        }

        value += friendlyNeighbours * 2;

        score += piece.color === perspective ? value : -value;
      }
    }

    return score;
  }

  function minimax(position, color, depth, alpha, beta, ply) {
    const moves = getCompleteTurnMoves(position, color);

    if (!moves.length) {
      return { score: -100000 + ply, move: null };
    }

    if (depth === 0) {
      return { score: evaluateBoard(position, color), move: null };
    }

    let bestScore = -Infinity;
    let bestMove = null;

    for (const move of moves) {
      const nextBoard = applyCompleteMove(position, move);

      const result = minimax(
        nextBoard,
        opponent(color),
        depth - 1,
        -beta,
        -alpha,
        ply + 1
      );

      const score = -result.score;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }

      alpha = Math.max(alpha, score);

      if (alpha >= beta) break;
    }

    return { score: bestScore, move: bestMove };
  }

  function chooseComputerMove() {
    const moves = getCompleteTurnMoves(board, "black");
    if (!moves.length) return null;

    const level = getDifficulty();

    const result = minimax(
      board,
      "black",
      level.depth,
      -Infinity,
      Infinity,
      0
    );

    if (!result.move) return moves[0];

    if (
      moves.length > 1 &&
      Math.random() < level.mistakeChance
    ) {
      const scored = moves.map(move => {
        const nextBoard = applyCompleteMove(board, move);

        const response = minimax(
          nextBoard,
          "red",
          Math.max(1, level.depth - 1),
          -Infinity,
          Infinity,
          0
        );

        return { move, score: -response.score };
      });

      scored.sort((a, b) => b.score - a.score);

      const alternatives = scored.filter(
        item => item.score >= scored[0].score - level.tolerance
      );

      if (alternatives.length > 1) {
        return alternatives[
          Math.floor(Math.random() * alternatives.length)
        ].move;
      }
    }

    return result.move;
  }

  /* =========================================
     SUPABASE INITIALIZATION
     ========================================= */

  async function initializeOnline() {
    if (onlineReady) return true;

    if (!window.everUsAuthReady) {
      throw new Error("EverUs authentication is not ready.");
    }

    const authenticated = await window.everUsAuthReady;

    if (!authenticated) {
      throw new Error("Please sign in to EverUs again.");
    }

    supabase = window.everUsSupabase;

    if (!supabase) {
      throw new Error("Supabase has not loaded.");
    }

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      throw new Error("Your session could not be verified. Please sign in again.");
    }

    currentUser = authData.user;

    const { data: membership, error: memberError } = await supabase
      .from("couple_members")
      .select("couple_id, user_id, display_name")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (memberError || !membership) {
      throw new Error("Your EverUs couple membership could not be found.");
    }

    coupleId = membership.couple_id;
    onlineReady = true;

    return true;
  }

  function initialRoomState(userId) {
    return {
      version: 1,
      phase: "waiting",
      board: createInitialBoard(),
      currentPlayer: "red",
      current_player_id: userId,
      red_user_id: userId,
      black_user_id: null,
      scores: { red: 0, black: 0 },
      forcedPiece: null,
      lastMove: null,
      winner: null,
      updated_at: new Date().toISOString()
    };
  }

  function normalizeRoomState(state) {
    if (!state || typeof state !== "object") {
      return null;
    }

    if (!validBoard(state.board)) {
      return null;
    }

    if (!["red", "black"].includes(state.currentPlayer)) {
      return null;
    }

    if (!["waiting", "playing", "completed"].includes(state.phase)) {
      return null;
    }

    return {
      version: 1,
      phase: state.phase,
      board: cloneBoard(state.board),
      currentPlayer: state.currentPlayer,
      current_player_id: state.current_player_id || null,
      red_user_id: state.red_user_id || null,
      black_user_id: state.black_user_id || null,
      scores: {
        red: Number(state.scores?.red) || 0,
        black: Number(state.scores?.black) || 0
      },
      forcedPiece: state.forcedPiece || null,
      lastMove: state.lastMove || null,
      winner: state.winner || null,
      updated_at: state.updated_at || null
    };
  }

  function applyRoomState(state) {
    const normalized = normalizeRoomState(state);
    if (!normalized) return false;

    roomState = normalized;
    board = cloneBoard(normalized.board);
    currentPlayer = normalized.currentPlayer;
    redUserId = normalized.red_user_id;
    blackUserId = normalized.black_user_id;
    redPoints = normalized.scores.red;
    blackPoints = normalized.scores.black;
    forcedPiece = normalized.forcedPiece
      ? { ...normalized.forcedPiece }
      : null;

    selectedSquare = null;
    legalMoves = [];
    gameActive = normalized.phase === "playing";

    lastAppliedState = JSON.stringify(normalized);

    renderBoard();
    updateScores();
    updateTurnDisplay();

    if (normalized.phase === "waiting") {
      setMessage("Waiting for your partner to join. Your match will begin when both players are connected.");
      return true;
    }

    if (normalized.phase === "completed") {
      showOnlineResult(normalized.winner);
      return true;
    }

    if (!gameActive) return true;

    if (isMyOnlineTurn()) {
      setMessage(
        forcedPiece
          ? "Continue your capture with the same piece."
          : "Your turn. Select one of your pieces."
      );
    } else {
      setMessage(
        `${currentPlayer === "red" ? "HUBBY" : "WIFEY"} is playing. Waiting for your partner's move...`
      );
    }

    return true;
  }

  function myOnlineColor() {
    if (!currentUser) return null;
    if (redUserId === currentUser.id) return "red";
    if (blackUserId === currentUser.id) return "black";
    return null;
  }

  function isMyOnlineTurn() {
    return (
      gameMode === "local" &&
      !!currentUser &&
      !!roomId &&
      roomState?.phase === "playing" &&
      roomState.current_player_id === currentUser.id &&
      myOnlineColor() === roomState.currentPlayer
    );
  }

  /* =========================================
     ROOM STATE SAVING
     ========================================= */

  async function saveOnlineState(nextState, eventType = "state_updated") {
    if (!roomId || !supabase || saving) {
      throw new Error("The game is not ready to save a move.");
    }

    saving = true;

    try {
      nextState.updated_at = new Date().toISOString();

      const { data, error } = await supabase.rpc(
        "update_game_room_state",
        {
          p_room_id: roomId,
          p_state: nextState,
          p_event_type: eventType
        }
      );

      if (error) throw error;

      const returnedState =
        data && typeof data === "object" && data.state
          ? data.state
          : data;

      const normalized = normalizeRoomState(returnedState);

      if (normalized) {
        applyRoomState(normalized);
      } else {
        applyRoomState(nextState);
      }

      return true;
    } finally {
      saving = false;
    }
  }

  function makeStateFromCurrent() {
    return {
      version: 1,
      phase: roomState?.phase || "playing",
      board: cloneBoard(board),
      currentPlayer,
      current_player_id: roomState?.current_player_id || currentUser?.id,
      red_user_id: redUserId,
      black_user_id: blackUserId,
      scores: {
        red: redPoints,
        black: blackPoints
      },
      forcedPiece: forcedPiece ? { ...forcedPiece } : null,
      lastMove: roomState?.lastMove || null,
      winner: null,
      updated_at: new Date().toISOString()
    };
  }

  /* =========================================
     ROOM DISCOVERY AND RESUMING
     ========================================= */

  async function findExistingRoom() {
    const { data: rooms, error } = await supabase
      .from("game_rooms")
      .select("id, status, state, created_at, updated_at")
      .eq("couple_id", coupleId)
      .eq("game_type", GAME_TYPE)
      .in("status", ["waiting", "active"])
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    for (const room of rooms || []) {
      const state = normalizeRoomState(room.state);

      if (!state || state.phase === "completed") continue;

      const { data: players, error: playersError } = await supabase
        .from("game_players")
        .select("user_id, player_number")
        .eq("room_id", room.id);

      if (playersError) throw playersError;

      const mine = (players || []).find(
        player => player.user_id === currentUser.id
      );

      if (mine) {
        return { room, players, playerNumber: mine.player_number };
      }

      if ((players || []).length < 2) {
        return { room, players, playerNumber: null };
      }
    }

    return null;
  }

  async function createNewRoom() {
    const state = initialRoomState(currentUser.id);

    const { data, error } = await supabase.rpc(
      "create_game_room",
      {
        p_game_type: GAME_TYPE,
        p_initial_state: state
      }
    );

    if (error) throw error;

    const newId = typeof data === "string"
      ? data
      : data?.id || data?.room_id;

    if (!newId) {
      throw new Error("Supabase did not return the new game room ID.");
    }

    roomId = newId;
    playerNumber = 1;

    applyRoomState(state);

    await loadRoomPlayers();

    subscribeToRoom();

    setMessage("Your Checkers room is ready. Waiting for Leslie to join from her device.");

    return true;
  }

  async function loadRoomPlayers() {
    const { data, error } = await supabase
      .from("game_players")
      .select("user_id, player_number")
      .eq("room_id", roomId);

    if (error) throw error;

    const redPlayer = (data || []).find(p => p.player_number === 1);
    const blackPlayer = (data || []).find(p => p.player_number === 2);

    redUserId = redPlayer?.user_id || redUserId;
    blackUserId = blackPlayer?.user_id || blackUserId;

    if (roomState) {
      roomState.red_user_id = redUserId;
      roomState.black_user_id = blackUserId;
    }
  }

  async function joinRoom(found) {
    roomId = found.room.id;

    const { data: joinedNumber, error: joinError } =
      await supabase.rpc("join_game_room", {
        p_room_id: roomId
      });

    if (joinError) throw joinError;

    playerNumber = Number(joinedNumber);

    await loadRoomPlayers();

    const latest = normalizeRoomState(found.room.state);

    if (!latest) {
      throw new Error("The saved Checkers board could not be read.");
    }

    roomState = latest;
    redUserId = latest.red_user_id || redUserId;
    blackUserId = latest.black_user_id || blackUserId;

    if (playerNumber === 1) {
      redUserId = currentUser.id;
    } else if (playerNumber === 2) {
      blackUserId = currentUser.id;
    }

    // Only the second player starts the shared game.
    if (found.players.length < 2 || latest.phase === "waiting") {
      if (!redUserId || !blackUserId) {
        await loadRoomPlayers();
      }

      if (redUserId && blackUserId) {
        const started = {
          ...latest,
          phase: "playing",
          board: cloneBoard(latest.board),
          currentPlayer: "red",
          current_player_id: redUserId,
          red_user_id: redUserId,
          black_user_id: blackUserId,
          scores: latest.scores || { red: 0, black: 0 },
          forcedPiece: null,
          winner: null,
          updated_at: new Date().toISOString()
        };

        await saveOnlineState(started, "state_updated");
      }
    } else {
      latest.red_user_id = redUserId;
      latest.black_user_id = blackUserId;
      applyRoomState(latest);
    }

    await loadRoomPlayers();
    subscribeToRoom();

    return true;
  }

  async function resumeOrCreateRoom() {
    if (loadingRoom) return;

    loadingRoom = true;

    try {
      await initializeOnline();

      const found = await findExistingRoom();

      if (found) {
        if (found.playerNumber === null) {
          await joinRoom(found);
        } else {
          roomId = found.room.id;
          playerNumber = found.playerNumber;

          const { data: room, error } = await supabase
            .from("game_rooms")
            .select("id, state, status")
            .eq("id", roomId)
            .single();

          if (error) throw error;

          const state = normalizeRoomState(room.state);

          if (!state) {
            throw new Error("The saved Checkers game is invalid.");
          }

          roomState = state;
          await loadRoomPlayers();

          state.red_user_id = redUserId;
          state.black_user_id = blackUserId;

          applyRoomState(state);
          subscribeToRoom();
        }
      } else {
        await createNewRoom();
      }

      showGame();

      if (el.gameModeLabel) {
        el.gameModeLabel.textContent = "SIMON & LESLIE · ONLINE";
      }
    } catch (error) {
      console.error("Checkers room error:", error);
      setMessage(error.message || "Could not connect to the Checkers room.");
      alert(error.message || "Could not connect to the Checkers room.");
    } finally {
      loadingRoom = false;
    }
  }

  /* =========================================
     REALTIME + RECOVERY POLLING
     ========================================= */

  function stopRoomListeners() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }

    if (roomChannel && supabase) {
      supabase.removeChannel(roomChannel);
      roomChannel = null;
    }
  }

  function subscribeToRoom() {
    stopRoomListeners();

    if (!roomId || !supabase) return;

    roomChannel = supabase
      .channel(`everus-checkers-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_rooms",
          filter: `id=eq.${roomId}`
        },
        payload => {
          const state = normalizeRoomState(payload.new?.state);

          if (!state) return;

          const incoming = JSON.stringify(state);

          if (incoming === lastAppliedState) return;

          applyRoomState(state);
        }
      )
      .subscribe();

    pollTimer = setInterval(refreshRoom, POLL_INTERVAL);
  }

  async function refreshRoom() {
    if (!roomId || !supabase || saving || loadingRoom) return;

    try {
      const { data, error } = await supabase
        .from("game_rooms")
        .select("id, state, status")
        .eq("id", roomId)
        .single();

      if (error) throw error;

      const state = normalizeRoomState(data.state);

      if (!state) return;

      const incoming = JSON.stringify(state);

      if (incoming !== lastAppliedState) {
        await loadRoomPlayers();

        state.red_user_id = redUserId;
        state.black_user_id = blackUserId;

        applyRoomState(state);
      }
    } catch (error) {
      console.error("Checkers sync error:", error);
    }
  }

  /* =========================================
     BOARD DISPLAY
     ========================================= */

  function renderBoard() {
    el.board.innerHTML = "";

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const square = document.createElement("button");

        square.type = "button";
        square.className = "checkers-square";
        square.dataset.row = r;
        square.dataset.col = c;

        const dark = (r + c) % 2 === 1;

        square.classList.add(
          dark ? "dark" : "light",
          dark ? "dark-square" : "light-square"
        );

        square.setAttribute(
          "aria-label",
          `Row ${r + 1}, column ${c + 1}`
        );

        if (selectedSquare && sameSquare(selectedSquare, { r, c })) {
          square.classList.add("selected");
        }

        const isLegal = legalMoves.some(
          move => move.to.r === r && move.to.c === c
        );

        if (isLegal) square.classList.add("legal-move");

        const piece = board[r][c];

        if (piece) {
          const pieceElement = document.createElement("span");

          pieceElement.className =
            `checkers-piece ${piece.color} ${piece.color}-piece`;

          if (piece.king) pieceElement.classList.add("king");

          const label = document.createElement("span");
          label.className = "checkers-piece-label";
          label.textContent = piece.color === "red" ? "H" : "W";

          pieceElement.appendChild(label);
          square.appendChild(pieceElement);

          square.setAttribute(
            "aria-label",
            `${piece.color === "red" ? "HUBBY" : "WIFEY"} piece${piece.king ? ", King" : ""}, row ${r + 1}, column ${c + 1}`
          );
        } else if (isLegal) {
          const hint = document.createElement("span");
          hint.className = "checkers-move-hint";
          square.appendChild(hint);
        }

        el.board.appendChild(square);
      }
    }

    updateScores();
  }

  function updateScores() {
    el.redScore.textContent = redPoints;
    el.blackScore.textContent = blackPoints;
  }

  function updateTurnDisplay() {
    const redTurn = currentPlayer === "red";

    if (el.turnText) {
      if (gameMode === "computer") {
        el.turnText.textContent = redTurn
          ? "HUBBY's turn — Red"
          : "Computer's turn — WIFEY's Black";
      } else if (gameMode === "local") {
        if (roomId) {
          if (roomState?.phase === "waiting") {
            el.turnText.textContent = "Waiting for your partner...";
          } else {
            const mine = isMyOnlineTurn();
            el.turnText.textContent = mine
              ? `Your turn — ${redTurn ? "Red" : "Black"}`
              : `Your partner's turn — ${redTurn ? "Red" : "Black"}`;
          }
        } else {
          el.turnText.textContent = redTurn
            ? "HUBBY's turn — Red"
            : "WIFEY's turn — Black";
        }
      }
    }

    if (el.redCard) {
      el.redCard.classList.toggle("active", redTurn);
    }

    if (el.blackCard) {
      el.blackCard.classList.toggle("active", !redTurn);
    }

    if (el.turnPanel) {
      el.turnPanel.classList.toggle(
        "computer-turn",
        gameMode === "computer" && !redTurn
      );
    }
  }

  /* =========================================
     WINNER DETECTION
     ========================================= */

  function countPieces(color) {
    let total = 0;

    for (const row of board) {
      for (const piece of row) {
        if (piece && piece.color === color) total++;
      }
    }

    return total;
  }

  function getWinner() {
    const redCount = countPieces("red");
    const blackCount = countPieces("black");

    if (redCount === 0) return "black";
    if (blackCount === 0) return "red";

    const available = getCompleteTurnMoves(board, currentPlayer);

    if (!available.length) return opponent(currentPlayer);

    return null;
  }

  /* =========================================
     RESULTS
     ========================================= */

  function showResult(winner) {
    gameActive = false;
    clearComputerTimer();

    if (el.resultTitle) {
      el.resultTitle.textContent =
        winner === "red"
          ? "HUBBY wins!"
          : "WIFEY wins!";
    }

    if (el.resultMessage) {
      el.resultMessage.textContent =
        winner === "red"
          ? "HUBBY has won this round. Well played!"
          : "WIFEY has won this round. Well played!";
    }

    if (el.resultIcon) {
      el.resultIcon.textContent = winner === "red" ? "H" : "W";
    }

    if (el.resultRedScore) {
      el.resultRedScore.textContent = redPoints;
    }

    if (el.resultBlackScore) {
      el.resultBlackScore.textContent = blackPoints;
    }

    el.game.classList.add("hidden");
    el.result.classList.remove("hidden");
  }

  function showOnlineResult(winner) {
    if (!winner) return;

    showResult(winner);
  }

  async function finishOnlineRound(winner) {
    if (!roomState || roomState.phase !== "playing") return;

    const next = makeStateFromCurrent();

    next.phase = "completed";
    next.winner = winner;
    next.scores = {
      red: redPoints + (winner === "red" ? 1 : 0),
      black: blackPoints + (winner === "black" ? 1 : 0)
    };

    try {
      await saveOnlineState(next, "game_completed");
      showResult(winner);
    } catch (error) {
      console.error("Could not save Checkers result:", error);
      setMessage("The result could not be saved. Please try again.");
    }
  }

  function finishComputerRound(winner) {
    if (!gameActive) return;

    gameActive = false;
    clearComputerTimer();

    if (winner === "red") redPoints++;
    else blackPoints++;

    updateScores();

    if (el.resultTitle) {
      el.resultTitle.textContent =
        winner === "red" ? "HUBBY wins!" : "The computer wins!";
    }

    if (el.resultMessage) {
      el.resultMessage.textContent =
        winner === "red"
          ? "HUBBY has won this round. Well played!"
          : "The computer has won this round. Try again!";
    }

    if (el.resultIcon) {
      el.resultIcon.textContent = winner === "red" ? "H" : "W";
    }

    if (el.resultRedScore) el.resultRedScore.textContent = redPoints;
    if (el.resultBlackScore) el.resultBlackScore.textContent = blackPoints;

    el.game.classList.add("hidden");
    el.result.classList.remove("hidden");
  }

  /* =========================================
     CHECK GAME END
     ========================================= */

  async function checkForWinner() {
    const winner = getWinner();

    if (!winner) return false;

    if (gameMode === "computer") {
      finishComputerRound(winner);
    } else if (roomId) {
      await finishOnlineRound(winner);
    } else {
      gameActive = false;
      showResult(winner);
    }

    return true;
  }

  /* =========================================
     ONLINE MOVE HANDLING
     ========================================= */

  async function makeOnlineMove(move) {
    if (
      !isMyOnlineTurn() ||
      saving ||
      !gameActive ||
      roomState?.phase !== "playing"
    ) {
      return;
    }

    const movingPiece = board[move.from.r][move.from.c];

    if (!movingPiece || movingPiece.color !== currentPlayer) return;

    const nextBoard = cloneBoard(board);
    const result = applyStep(nextBoard, move);

    let nextForcedPiece = null;
    let nextPlayer = currentPlayer;
    let nextUserId = currentUser.id;

    if (move.captured && !result.promoted) {
      const further = getCaptureSteps(
        nextBoard,
        move.to.r,
        move.to.c
      );

      if (further.length) {
        nextForcedPiece = {
          r: move.to.r,
          c: move.to.c
        };
      }
    }

    if (!nextForcedPiece) {
      nextPlayer = opponent(currentPlayer);
      nextUserId = nextPlayer === "red" ? redUserId : blackUserId;
    }

    const next = {
      ...makeStateFromCurrent(),
      phase: "playing",
      board: nextBoard,
      currentPlayer: nextPlayer,
      current_player_id: nextUserId,
      red_user_id: redUserId,
      black_user_id: blackUserId,
      forcedPiece: nextForcedPiece,
      lastMove: {
        from: move.from,
        to: move.to,
        captured: move.captured || null,
        promoted: result.promoted,
        by: currentUser.id,
        at: new Date().toISOString()
      },
      winner: null
    };

    // Update locally only after the database confirms the move.
    setMessage("Saving your move...");

    try {
      await saveOnlineState(next, "state_updated");

      const winner = getWinner();

      if (winner) {
        await finishOnlineRound(winner);
        return;
      }

      if (nextForcedPiece) {
        setMessage("You must continue capturing with the same piece.");
      } else {
        setMessage("Move saved. Waiting for your partner's turn.");
      }
    } catch (error) {
      console.error("Checkers move error:", error);
      setMessage("Your move could not be saved. Please try again.");
      await refreshRoom();
    }
  }

  /* =========================================
     COMPUTER TURN
     ========================================= */

  function performComputerTurn() {
    if (
      !gameActive ||
      gameMode !== "computer" ||
      currentPlayer !== "black"
    ) {
      return;
    }

    computerThinking = true;
    updateTurnDisplay();

    setMessage(`${getDifficulty().name} computer is thinking...`);

    computerTimer = setTimeout(() => {
      computerTimer = null;

      if (!gameActive || currentPlayer !== "black") {
        computerThinking = false;
        return;
      }

      const move = chooseComputerMove();

      if (!move) {
        finishComputerRound("red");
        return;
      }

      board = applyCompleteMove(board, move);
      computerThinking = false;
      currentPlayer = "red";

      selectedSquare = null;
      legalMoves = [];
      forcedPiece = null;

      renderBoard();

      const winner = getWinner();

      if (winner) {
        finishComputerRound(winner);
        return;
      }

      updateTurnDisplay();

      setMessage(
        move.captures.length
          ? `WIFEY captured ${move.captures.length} HUBBY piece${move.captures.length > 1 ? "s" : ""}. Your turn.`
          : "Your turn, HUBBY. Find your next move."
      );
    }, 650);
  }

  /* =========================================
     HUMAN BOARD INTERACTION
     ========================================= */

  function handleBoardClick(event) {
    const square = event.target.closest(".checkers-square");

    if (!square || !gameActive || computerThinking || saving) return;

    if (gameMode === "local" && !isMyOnlineTurn()) {
      return;
    }

    if (gameMode === "computer" && currentPlayer === "black") {
      return;
    }

    const r = Number(square.dataset.row);
    const c = Number(square.dataset.col);

    if (!inside(r, c)) return;

    const clicked = { r, c };
    const piece = board[r][c];

    const destinationMove = legalMoves.find(
      move => move.to.r === r && move.to.c === c
    );

    if (selectedSquare && destinationMove) {
      if (gameMode === "local" && roomId) {
        makeOnlineMove(destinationMove);
      } else {
        makeHumanMove(destinationMove);
      }
      return;
    }

    if (
      piece &&
      piece.color === currentPlayer &&
      (!forcedPiece || sameSquare(forcedPiece, clicked))
    ) {
      selectPiece(r, c);
      return;
    }

    if (!forcedPiece) {
      selectedSquare = null;
      legalMoves = [];
      renderBoard();

      setMessage("Select one of your pieces to see its available moves.");
    }
  }

  function selectPiece(r, c) {
    const moves = getLegalSteps(
      board,
      currentPlayer,
      r,
      c,
      forcedPiece
    );

    if (!moves.length) {
      setMessage(
        getAllCaptures(board, currentPlayer).length
          ? "A capture is available. You must make a capturing move."
          : "That piece has no available moves. Choose another piece."
      );
      return;
    }

    selectedSquare = { r, c };
    legalMoves = moves;

    renderBoard();

    setMessage(
      moves.some(move => move.captured)
        ? "Capture an opponent's piece."
        : "Choose one of the highlighted squares."
    );
  }

  function makeHumanMove(move) {
    const result = applyStep(board, move);

    selectedSquare = null;
    legalMoves = [];

    if (move.captured && !result.promoted) {
      const furtherCaptures = getCaptureSteps(
        board,
        move.to.r,
        move.to.c
      );

      if (furtherCaptures.length) {
        forcedPiece = { r: move.to.r, c: move.to.c };
        selectedSquare = { ...forcedPiece };
        legalMoves = furtherCaptures;

        renderBoard();
        setMessage("You must continue capturing with this same piece.");
        return;
      }
    }

    forcedPiece = null;
    currentPlayer = opponent(currentPlayer);

    renderBoard();

    const winner = getWinner();

    if (winner) {
      if (gameMode === "computer") {
        finishComputerRound(winner);
      } else {
        gameActive = false;
        showResult(winner);
      }
      return;
    }

    updateTurnDisplay();

    if (gameMode === "computer" && currentPlayer === "black") {
      performComputerTurn();
    } else {
      setMessage(
        currentPlayer === "red"
          ? "HUBBY's turn. Select a red piece."
          : "WIFEY's turn. Select a black piece."
      );
    }
  }

  /* =========================================
     NEW / RESTART ROUND
     ========================================= */

  async function resetOnlineRound(resetScores) {
    if (!roomState || !roomId || !isMyOnlineTurn()) {
      if (roomState?.phase === "completed") {
        // Either partner may start the next round.
      } else {
        setMessage("Wait until it is your turn before restarting the round.");
        return;
      }
    }

    const next = {
      version: 1,
      phase: "playing",
      board: createInitialBoard(),
      currentPlayer: "red",
      current_player_id: redUserId,
      red_user_id: redUserId,
      black_user_id: blackUserId,
      scores: resetScores
        ? { red: 0, black: 0 }
        : { red: redPoints, black: blackPoints },
      forcedPiece: null,
      lastMove: null,
      winner: null,
      updated_at: new Date().toISOString()
    };

    try {
      await saveOnlineState(next, "state_updated");
      showGame();
      setMessage("A new round has started. HUBBY plays Red.");
    } catch (error) {
      console.error(error);
      setMessage("Could not restart the shared round. Please try again.");
    }
  }

  function startPracticeRound(resetScores = false) {
    clearComputerTimer();

    if (resetScores) {
      redPoints = 0;
      blackPoints = 0;
    }

    board = createInitialBoard();
    currentPlayer = "red";
    selectedSquare = null;
    legalMoves = [];
    forcedPiece = null;
    gameActive = true;

    showGame();

    if (el.gameModeLabel) {
      el.gameModeLabel.textContent =
        `HUBBY vs COMPUTER · ${getDifficulty().name.toUpperCase()}`;
    }

    updateTurnDisplay();
    renderBoard();

    setMessage(
      `You are HUBBY (Red). WIFEY's computer pieces are Black. ${getDifficulty().name} level selected. You start.`
    );
  }

  /* =========================================
     MODE SELECTION
     ========================================= */

  function selectMode(mode) {
    gameMode = mode;

    el.localMode.classList.toggle("active", mode === "local");
    el.computerMode.classList.toggle("active", mode === "computer");

    if (el.difficultyPanel) {
      el.difficultyPanel.classList.toggle("hidden", mode !== "computer");
    }

    el.start.textContent = mode === "computer"
      ? "Start Practice Game →"
      : "Start Two-Player Game →";

    const localAction = el.localMode.querySelector(".checkers-mode-action");
    const computerAction = el.computerMode.querySelector(".checkers-mode-action");

    if (localAction) {
      localAction.textContent = mode === "local"
        ? "Selected"
        : "Play together →";
    }

    if (computerAction) {
      computerAction.textContent = mode === "computer"
        ? "Selected"
        : "Play against Computer →";
    }

    setMessage(
      mode === "computer"
        ? "Practice Mode selected. Choose your computer difficulty."
        : "Online two-player mode selected. Simon and Leslie will play on separate devices."
    );
  }

  el.localMode.addEventListener("click", () => selectMode("local"));
  el.computerMode.addEventListener("click", () => selectMode("computer"));

  document.querySelectorAll(
    'input[name="checkersDifficulty"]'
  ).forEach(input => {
    input.addEventListener("change", () => {
      selectedDifficulty = input.value;

      if (gameMode === "computer") {
        setMessage(
          `${getDifficulty().name} difficulty selected.`
        );
      }
    });
  });

  el.start.addEventListener("click", async () => {
    if (gameMode === "computer") {
      stopRoomListeners();
      roomId = null;
      roomState = null;
      playerNumber = null;
      startPracticeRound(true);
      return;
    }

    setMessage("Connecting to your shared Checkers room...");
    await resumeOrCreateRoom();
  });

  el.board.addEventListener("click", handleBoardClick);

  /* =========================================
     GAME CONTROLS
     ========================================= */

  if (el.restart) {
    el.restart.addEventListener("click", async () => {
      if (gameMode === "local" && roomId) {
        if (!window.confirm("Restart the shared round for both players?")) {
          return;
        }

        await resetOnlineRound(false);
        return;
      }

      if (
        gameActive &&
        !window.confirm("Restart this round?")
      ) {
        return;
      }

      startPracticeRound(false);
    });
  }

  if (el.newGame) {
    el.newGame.addEventListener("click", async () => {
      if (gameMode === "local" && roomId) {
        if (!window.confirm("Start a new shared game and reset both scores?")) {
          return;
        }

        await resetOnlineRound(true);
        return;
      }

      if (
        gameActive &&
        !window.confirm("Start a new game and reset the scores?")
      ) {
        return;
      }

      startPracticeRound(true);
    });
  }

  if (el.playAgain) {
    el.playAgain.addEventListener("click", async () => {
      if (gameMode === "local" && roomId) {
        await resetOnlineRound(false);
      } else {
        startPracticeRound(false);
      }
    });
  }

  if (el.resultHome) {
    el.resultHome.addEventListener("click", () => {
      clearComputerTimer();
      showSetup();
    });
  }

  /* =========================================
     EXIT CONFIRMATION
     ========================================= */

  function showExitModal() {
    if (el.exitModal) {
      el.exitModal.classList.remove("hidden");
    } else {
      showSetup();
    }
  }

  function hideExitModal() {
    if (el.exitModal) {
      el.exitModal.classList.add("hidden");
    }
  }

  if (el.exit) {
    el.exit.addEventListener("click", showExitModal);
  }

  if (el.exitBackdrop) {
    el.exitBackdrop.addEventListener("click", hideExitModal);
  }

  if (el.cancelExit) {
    el.cancelExit.addEventListener("click", hideExitModal);
  }

  if (el.confirmExit) {
    el.confirmExit.addEventListener("click", () => {
      hideExitModal();
      clearComputerTimer();
      showSetup();

      // Do not delete or cancel an online room.
      // The players can resume the same saved game later.
      if (gameMode === "local" && roomId) {
        setMessage("Your shared match is saved. You can return to it later.");
      }
    });
  }

  /* =========================================
     PAGE CLEANUP
     ========================================= */

  window.addEventListener("beforeunload", () => {
    clearComputerTimer();
    stopRoomListeners();
  });

  /* =========================================
     INITIAL STATE
     ========================================= */

  selectMode("local");
  updateScores();

  board = createInitialBoard();
  renderBoard();
  updateTurnDisplay();
});
