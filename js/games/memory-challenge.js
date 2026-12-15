
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* =========================================
     EVERUS — MEMORY CHALLENGE
     Solo + Supabase Multiplayer
  ========================================= */

  const $ = (selector) => document.querySelector(selector);

  const setup = $("#memorySetup");
  const game = $("#memoryGame");
  const complete = $("#memoryComplete");

  const startButton = $("#startMemoryGame");
  const restartButton = $("#restartMemoryGame");
  const exitButton = $("#exitMemoryGame");

  const exitModal = $("#memoryExitModal");
  const cancelExit = $("#cancelMemoryExit");
  const confirmExit = $("#confirmMemoryExit");
  const exitBackdrop = $("#memoryExitBackdrop");

  const cardGrid = $("#memoryCardGrid");

  const movesDisplay = $("#memoryMoves");
  const matchesDisplay = $("#memoryMatches");
  const timerDisplay = $("#memoryTimer");
  const instruction = $("#memoryInstruction");

  const finalMoves = $("#finalMemoryMoves");
  const finalTime = $("#finalMemoryTime");
  const finalPairs = $("#finalMemoryPairs");

  const playAgainButton = $("#playMemoryAgain");
  const changeDifficultyButton = $("#backToMemorySetup");

  if (!setup || !game || !cardGrid) {
    console.error("Memory Challenge: Required HTML elements are missing.");
    return;
  }

  /* =========================================
     CONFIGURATION
  ========================================= */

  const GAME_TYPE = "memory-challenge";

  const difficulties = {
    easy: { pairs: 6, columns: 4 },
    medium: { pairs: 10, columns: 5 },
    hard: { pairs: 15, columns: 5 }
  };

  const symbols = [
    "♥", "☆", "♡", "♧", "◇",
    "✿", "☾", "∞", "✦", "♬",
    "❖", "✧", "☼", "♢", "⌑"
  ];

  const state = {
    mode: "solo",
    difficulty: "easy",

    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    moves: 0,

    seconds: 0,
    timer: null,

    locked: false,
    started: false,
    finished: false,

    roomId: null,
    roomState: null,
    players: [],
    playerNames: {},

    userId: null,
    coupleId: null,

    subscription: null,
    pollTimer: null,
    mismatchTimer: null,

    busy: false,
    lastRenderedState: ""
  };

  /* =========================================
     MODE SELECTOR
  ========================================= */

  const modeSelector = document.createElement("div");

  modeSelector.className = "memory-mode-section";

  modeSelector.innerHTML = `
    <div class="memory-section-heading">
      <span class="memory-small-label">CHOOSE HOW TO PLAY</span>
      <h2>One board. Two hearts.</h2>
      <p>Practice alone or challenge each other online.</p>
    </div>

    <div class="memory-mode-grid">

      <label class="memory-mode-option selected">
        <input type="radio" name="memoryMode" value="solo" checked>
        <span class="memory-mode-card">
          <strong>Solo Practice</strong>
          <small>Challenge your own memory.</small>
        </span>
      </label>

      <label class="memory-mode-option">
        <input type="radio" name="memoryMode" value="online">
        <span class="memory-mode-card">
          <strong>Play Together</strong>
          <small>Simon vs Leslie on separate devices.</small>
          <span class="memory-online-label">ONLINE MULTIPLAYER</span>
        </span>
      </label>

    </div>

    <p class="memory-mode-notice" id="memoryModeNotice">
      Solo practice is ready to play.
    </p>
  `;

  const difficultyHeading = setup.querySelector(
    ".memory-section-heading"
  );

  if (difficultyHeading) {
    setup.insertBefore(modeSelector, difficultyHeading);
  } else {
    setup.prepend(modeSelector);
  }

  const modeNotice = $("#memoryModeNotice");

  document.querySelectorAll('input[name="memoryMode"]').forEach(input => {
    input.addEventListener("change", () => {
      state.mode = input.value;

      document.querySelectorAll(".memory-mode-option").forEach(option => {
        const radio = option.querySelector("input");
        option.classList.toggle("selected", radio.checked);
      });

      modeNotice.textContent = state.mode === "online"
        ? "Online multiplayer is ready. Both players will share one board."
        : "Solo practice is ready to play.";
    });
  });

  /* =========================================
     HELPERS
  ========================================= */

  function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remaining).padStart(2, "0")
    );
  }

  function showScreen(screen) {
    setup.classList.add("hidden");
    game.classList.add("hidden");
    complete.classList.add("hidden");
    screen.classList.remove("hidden");
  }

  function getDifficulty() {
    const selected = document.querySelector(
      'input[name="memoryDifficulty"]:checked'
    );

    return selected ? selected.value : "easy";
  }

  function stopTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function stopOnlineListeners() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }

    if (state.mismatchTimer) {
      clearTimeout(state.mismatchTimer);
      state.mismatchTimer = null;
    }

    if (state.subscription && window.everUsSupabase) {
      window.everUsSupabase.removeChannel(state.subscription);
      state.subscription = null;
    }
  }

  function resetTimer() {
    stopTimer();
    state.seconds = 0;
    timerDisplay.textContent = "00:00";
  }

  function startSoloTimer() {
    stopTimer();

    state.timer = setInterval(() => {
      state.seconds++;
      timerDisplay.textContent = formatTime(state.seconds);
    }, 1000);
  }

  function getElapsedTime(roomState) {
    if (!roomState || !roomState.started_at) {
      return roomState?.elapsed_before || 0;
    }

    const started = new Date(roomState.started_at).getTime();

    if (!Number.isFinite(started)) {
      return roomState.elapsed_before || 0;
    }

    return (
      (roomState.elapsed_before || 0) +
      Math.max(0, Math.floor((Date.now() - started) / 1000))
    );
  }

  function startOnlineTimer() {
    stopTimer();

    state.timer = setInterval(() => {
      if (!state.roomState) return;

      state.seconds = getElapsedTime(state.roomState);
      timerDisplay.textContent = formatTime(state.seconds);
    }, 1000);
  }

  function setInstruction(message) {
    instruction.textContent = message;
  }

  function getCurrentPlayerName() {
    if (!state.roomState) return "Player";

    return state.playerNames[state.roomState.current_turn] ||
      "Your partner";
  }

  function isMyTurn() {
    return Boolean(
      state.userId &&
      state.roomState &&
      state.roomState.current_turn === state.userId
    );
  }

  function getPlayerNumber(userId) {
    const player = state.players.find(p => p.user_id === userId);
    return player ? player.player_number : null;
  }

  function getPlayerName(userId) {
    return state.playerNames[userId] || "Player";
  }

  function createCardSet(difficulty) {
    const config = difficulties[difficulty];
    const selectedSymbols = shuffle(symbols).slice(0, config.pairs);

    const cards = [];

    selectedSymbols.forEach((symbol, index) => {
      cards.push({
        id: `pair-${index}-a`,
        pair_id: index,
        symbol,
        matched: false
      });

      cards.push({
        id: `pair-${index}-b`,
        pair_id: index,
        symbol,
        matched: false
      });
    });

    return shuffle(cards);
  }

  function createInitialRoomState(difficulty, firstPlayerId) {
    return {
      phase: "waiting",
      difficulty,
      cards: createCardSet(difficulty),
      flipped_ids: [],
      moves: 0,
      matched_pairs: 0,
      scores: {},
      current_turn: firstPlayerId,
      started_at: null,
      elapsed_before: 0,
      created_at: new Date().toISOString(),
      completed_at: null
    };
  }

  /* =========================================
     SOLO GAME
  ========================================= */

  function startSoloGame() {
    state.difficulty = getDifficulty();

    stopOnlineListeners();
    stopTimer();

    state.roomId = null;
    state.roomState = null;

    resetSoloGameState();

    state.cards = createCardSet(state.difficulty);

    renderSoloCards();
    updateSoloStats();

    showScreen(game);

    state.started = true;

    setInstruction("Turn over two cards to find a matching pair.");

    startSoloTimer();
  }

  function resetSoloGameState() {
    stopTimer();

    state.cards = [];
    state.flippedCards = [];
    state.matchedPairs = 0;
    state.moves = 0;
    state.seconds = 0;

    state.locked = false;
    state.started = false;
    state.finished = false;

    resetTimer();
  }

  function renderSoloCards() {
    const config = difficulties[state.difficulty];

    cardGrid.innerHTML = "";
    cardGrid.style.gridTemplateColumns =
      `repeat(${config.columns}, minmax(0, 1fr))`;

    state.cards.forEach(card => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "memory-card";
      button.dataset.cardId = card.id;
      button.setAttribute("aria-label", "Hidden card");

      button.innerHTML = `
        <span class="memory-card-inner">
          <span class="memory-card-face memory-card-front"></span>
          <span class="memory-card-face memory-card-back">${card.symbol}</span>
        </span>
      `;

      button.addEventListener("click", () => {
        handleSoloCardClick(card, button);
      });

      cardGrid.appendChild(button);
    });
  }

  function handleSoloCardClick(card, button) {
    if (
      state.locked ||
      state.finished ||
      !state.started ||
      button.classList.contains("is-flipped") ||
      button.classList.contains("is-matched")
    ) {
      return;
    }

    button.classList.add("is-flipped");
    button.setAttribute("aria-label", "Revealed card");

    state.flippedCards.push({ card, button });

    if (state.flippedCards.length === 2) {
      state.moves++;
      updateSoloStats();
      checkSoloMatch();
    }
  }

  function checkSoloMatch() {
    const [first, second] = state.flippedCards;

    if (first.card.pair_id === second.card.pair_id) {
      first.button.classList.add("is-matched");
      second.button.classList.add("is-matched");

      first.button.disabled = true;
      second.button.disabled = true;

      state.matchedPairs++;
      state.flippedCards = [];

      updateSoloStats();

      setInstruction("A match! You found a pair.");

      if (state.matchedPairs === difficulties[state.difficulty].pairs) {
        finishSoloGame();
      } else {
        setTimeout(() => {
          if (!state.finished) {
            setInstruction("Excellent! Find another matching pair.");
          }
        }, 700);
      }

      return;
    }

    state.locked = true;
    setInstruction("Not a match. Try remembering where they were.");

    setTimeout(() => {
      first.button.classList.remove("is-flipped");
      second.button.classList.remove("is-flipped");

      first.button.setAttribute("aria-label", "Hidden card");
      second.button.setAttribute("aria-label", "Hidden card");

      state.flippedCards = [];
      state.locked = false;

      setInstruction("Try another pair.");
    }, 900);
  }

  function updateSoloStats() {
    const total = difficulties[state.difficulty].pairs;

    movesDisplay.textContent = state.moves;
    matchesDisplay.textContent = `${state.matchedPairs} / ${total}`;
  }

  function finishSoloGame() {
    state.finished = true;
    state.started = false;

    stopTimer();

    finalMoves.textContent = state.moves;
    finalTime.textContent = formatTime(state.seconds);
    finalPairs.textContent = state.matchedPairs;

    showScreen(complete);
  }

  /* =========================================
     SUPABASE INITIALIZATION
  ========================================= */

  async function waitForAuthentication() {
    if (window.everUsAuthReady) {
      await window.everUsAuthReady;
    }

    const supabase = window.everUsSupabase;

    if (!supabase) {
      throw new Error("Supabase has not been initialized.");
    }

    const user = window.everUsCurrentUser;
    const membership = window.everUsMembership;

    if (!user || !membership || !membership.couple_id) {
      throw new Error("Your EverUs account could not be verified.");
    }

    state.userId = user.id;
    state.coupleId = membership.couple_id;

    return supabase;
  }

  function getSupabase() {
    return window.everUsSupabase;
  }

  async function loadRoomPlayers(roomId) {
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("game_players")
      .select("user_id, player_number")
      .eq("room_id", roomId)
      .order("player_number");

    if (error) throw error;

    state.players = data || [];

    const { data: members, error: memberError } = await supabase
      .from("couple_members")
      .select("user_id, display_name")
      .eq("couple_id", state.coupleId);

    if (!memberError && members) {
      members.forEach(member => {
        state.playerNames[member.user_id] = member.display_name;
      });
    }

    state.players.forEach(player => {
      if (!state.playerNames[player.user_id]) {
        state.playerNames[player.user_id] =
          player.player_number === 1 ? "Simon" : "Leslie";
      }
    });
  }

  /* =========================================
     ROOM STATE
  ========================================= */

  async function saveRoomState(nextState, eventType = "state_updated") {
    const supabase = getSupabase();

    const { error } = await supabase.rpc("update_game_room_state", {
      p_room_id: state.roomId,
      p_state: nextState,
      p_event_type: eventType
    });

    if (error) {
      console.error("Memory Challenge: Could not save game state.", error);
      throw error;
    }

    state.roomState = nextState;
    renderOnlineGame();
  }

  async function refreshRoom() {
    if (!state.roomId) return;

    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("game_rooms")
      .select("id, status, state")
      .eq("id", state.roomId)
      .single();

    if (error) {
      console.error("Memory Challenge: Room refresh failed.", error);
      return;
    }

    if (!data || !data.state) return;

    state.roomState = data.state;

    await loadRoomPlayers(state.roomId);

    renderOnlineGame();
  }

  /* =========================================
     CREATE / JOIN / RESUME
  ========================================= */

  async function createOnlineGame() {
    const supabase = await waitForAuthentication();

    state.difficulty = getDifficulty();

    const initialState = createInitialRoomState(
      state.difficulty,
      state.userId
    );

    const { data: roomId, error } = await supabase.rpc(
      "create_game_room",
      {
        p_game_type: GAME_TYPE,
        p_initial_state: initialState
      }
    );

    if (error) throw error;

    state.roomId = roomId;
    state.roomState = initialState;

    await loadRoomPlayers(roomId);

    showScreen(game);
    renderOnlineGame();

    setInstruction("Waiting for your partner to join.");

    startOnlineListeners();
  }

  async function joinOnlineGame(roomId, roomState) {
    const supabase = getSupabase();

    const { error } = await supabase.rpc("join_game_room", {
      p_room_id: roomId
    });

    if (error) throw error;

    state.roomId = roomId;
    state.roomState = roomState;

    await loadRoomPlayers(roomId);

    if (roomState.phase === "waiting") {
      const nextState = {
        ...roomState,
        phase: "playing",
        current_turn: state.players.find(p => p.player_number === 1)?.user_id ||
          roomState.current_turn,
        started_at: new Date().toISOString()
      };

      await saveRoomState(nextState, "state_updated");
    }

    showScreen(game);
    renderOnlineGame();
    startOnlineListeners();
  }

  async function resumeOnlineGame() {
    const supabase = await waitForAuthentication();

    const { data: rooms, error } = await supabase
      .from("game_rooms")
      .select("id, status, state, created_at, updated_at")
      .eq("couple_id", state.coupleId)
      .eq("game_type", GAME_TYPE)
      .in("status", ["waiting", "active"])
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    for (const room of rooms || []) {
      if (!room.state || room.state.phase === "completed") continue;

      const { data: existingPlayer, error: playerError } = await supabase
        .from("game_players")
        .select("user_id")
        .eq("room_id", room.id)
        .eq("user_id", state.userId)
        .maybeSingle();

      if (playerError) throw playerError;

      if (existingPlayer) {
        state.roomId = room.id;
        state.roomState = room.state;

        await loadRoomPlayers(room.id);

        showScreen(game);
        renderOnlineGame();
        startOnlineListeners();

        return true;
      }

      const { count, error: countError } = await supabase
        .from("game_players")
        .select("id", { count: "exact", head: true })
        .eq("room_id", room.id);

      if (countError) throw countError;

      if (room.status === "waiting" && count < 2) {
        await joinOnlineGame(room.id, room.state);
        return true;
      }
    }

    return false;
  }

  async function startOnlineGame() {
    if (state.busy) return;

    state.busy = true;
    startButton.disabled = true;
    modeNotice.textContent = "Connecting to your shared game...";

    try {
      await waitForAuthentication();

      const resumed = await resumeOnlineGame();

      if (!resumed) {
        await createOnlineGame();
      }

      modeNotice.textContent = "Your shared Memory Challenge is ready.";
    } catch (error) {
      console.error("Memory Challenge:", error);

      modeNotice.textContent =
        error.message || "Could not connect to the online game.";

      alert(
        "Memory Challenge could not connect: " +
        (error.message || "Please try again.")
      );
    } finally {
      state.busy = false;
      startButton.disabled = false;
    }
  }

  /* =========================================
     REALTIME + RECOVERY POLLING
  ========================================= */

  function startOnlineListeners() {
    stopOnlineListeners();

    const supabase = getSupabase();

    state.subscription = supabase
      .channel(`memory-challenge-${state.roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_rooms",
          filter: `id=eq.${state.roomId}`
        },
        payload => {
          if (payload.new && payload.new.state) {
            state.roomState = payload.new.state;
            loadRoomPlayers(state.roomId)
              .then(renderOnlineGame)
              .catch(console.error);
          }
        }
      )
      .subscribe();

    state.pollTimer = setInterval(() => {
      refreshRoom().catch(console.error);
    }, 2500);

    startOnlineTimer();
  }

  /* =========================================
     ONLINE GAME RENDERING
  ========================================= */

  function renderOnlineGame() {
    const room = state.roomState;

    if (!room) return;

    if (room.phase === "completed") {
      finishOnlineGame();
      return;
    }

    const config = difficulties[room.difficulty] || difficulties.easy;

    cardGrid.innerHTML = "";
    cardGrid.style.gridTemplateColumns =
      `repeat(${config.columns}, minmax(0, 1fr))`;

    const flippedIds = room.flipped_ids || [];

    room.cards.forEach(card => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "memory-card";
      button.dataset.cardId = card.id;

      const isFlipped = flippedIds.includes(card.id);
      const isMatched = Boolean(card.matched);

      if (isFlipped) button.classList.add("is-flipped");
      if (isMatched) button.classList.add("is-matched");

      button.disabled =
        isMatched ||
        room.phase !== "playing" ||
        !isMyTurn() ||
        flippedIds.length >= 2;

      button.setAttribute(
        "aria-label",
        isMatched || isFlipped ? "Revealed card" : "Hidden card"
      );

      button.innerHTML = `
        <span class="memory-card-inner">
          <span class="memory-card-face memory-card-front"></span>
          <span class="memory-card-face memory-card-back">${card.symbol}</span>
        </span>
      `;

      button.addEventListener("click", () => {
        handleOnlineCardClick(card.id);
      });

      cardGrid.appendChild(button);
    });

    movesDisplay.textContent = room.moves || 0;
    matchesDisplay.textContent =
      `${room.matched_pairs || 0} / ${config.pairs}`;

    state.seconds = getElapsedTime(room);
    timerDisplay.textContent = formatTime(state.seconds);

    const myScore = room.scores?.[state.userId] || 0;

    const partner = state.players.find(p => p.user_id !== state.userId);
    const partnerScore = partner
      ? (room.scores?.[partner.user_id] || 0)
      : 0;

    const currentPlayer = getCurrentPlayerName();

    if (room.phase === "waiting") {
      setInstruction("Waiting for your partner to join the game.");
    } else if (flippedIds.length === 1 && isMyTurn()) {
      setInstruction("Choose one more card.");
    } else if (flippedIds.length === 1) {
      setInstruction(`${currentPlayer} is choosing a second card.`);
    } else if (room.phase === "playing" && isMyTurn()) {
      setInstruction(
        `Your turn. Your score: ${myScore}. Partner: ${partnerScore}.`
      );
    } else if (room.phase === "playing") {
      setInstruction(
        `${currentPlayer}'s turn. Your score: ${myScore}. Partner: ${partnerScore}.`
      );
    }

    state.started = room.phase === "playing";
    state.finished = room.phase === "completed";
  }

  /* =========================================
     ONLINE CARD ACTIONS
  ========================================= */

  async function handleOnlineCardClick(cardId) {
    const room = state.roomState;

    if (
      state.busy ||
      !room ||
      room.phase !== "playing" ||
      !isMyTurn() ||
      (room.flipped_ids || []).length >= 2
    ) {
      return;
    }

    const card = room.cards.find(item => item.id === cardId);

    if (!card || card.matched || (room.flipped_ids || []).includes(cardId)) {
      return;
    }

    state.busy = true;

    try {
      const nextState = {
        ...room,
        flipped_ids: [...(room.flipped_ids || []), cardId]
      };

      await saveRoomState(nextState);

      if (nextState.flipped_ids.length === 2) {
        await evaluateOnlineTurn(nextState);
      }
    } catch (error) {
      console.error("Memory Challenge: Card action failed.", error);
      setInstruction("Your move could not be saved. Please try again.");
    } finally {
      state.busy = false;
    }
  }

  async function evaluateOnlineTurn(room) {
    const [firstId, secondId] = room.flipped_ids;

    const first = room.cards.find(card => card.id === firstId);
    const second = room.cards.find(card => card.id === secondId);

    if (!first || !second) return;

    const nextState = {
      ...room,
      moves: (room.moves || 0) + 1
    };

    if (first.pair_id === second.pair_id) {
      nextState.cards = room.cards.map(card =>
        card.pair_id === first.pair_id
          ? { ...card, matched: true }
          : card
      );

      nextState.matched_pairs = (room.matched_pairs || 0) + 1;

      nextState.scores = {
        ...(room.scores || {}),
        [state.userId]: (room.scores?.[state.userId] || 0) + 1
      };

      nextState.flipped_ids = [];

      if (
        nextState.matched_pairs >=
        difficulties[room.difficulty].pairs
      ) {
        nextState.phase = "completed";
        nextState.completed_at = new Date().toISOString();
        nextState.elapsed_before = getElapsedTime(room);
        nextState.started_at = null;
      }

      await saveRoomState(nextState, "state_updated");

      if (nextState.phase === "completed") {
        finishOnlineGame();
      } else {
        setInstruction("A match! You earned a point. Play again.");
      }

      return;
    }

    await saveRoomState(nextState);

    setInstruction("Not a match. The turn will pass to your partner.");

    if (state.mismatchTimer) {
      clearTimeout(state.mismatchTimer);
    }

    state.mismatchTimer = setTimeout(async () => {
      if (!state.roomId || !state.roomState) return;

      const latest = state.roomState;

      if (
        latest.phase !== "playing" ||
        !latest.flipped_ids ||
        latest.flipped_ids.length !== 2
      ) {
        return;
      }

      try {
        const nextTurn = state.players.find(
          player => player.user_id !== state.userId
        );

        if (!nextTurn) {
          setInstruction("Waiting for your partner to join.");
          return;
        }

        await saveRoomState({
          ...latest,
          flipped_ids: [],
          current_turn: nextTurn.user_id
        });
      } catch (error) {
        console.error("Memory Challenge: Could not pass turn.", error);
      }
    }, 1100);
  }

  /* =========================================
     ONLINE COMPLETION
  ========================================= */

  function finishOnlineGame() {
    const room = state.roomState;

    if (!room) return;

    stopTimer();
    stopOnlineListeners();

    const scores = room.scores || {};
    const playerOne = state.players.find(p => p.player_number === 1);
    const playerTwo = state.players.find(p => p.player_number === 2);

    const myScore = scores[state.userId] || 0;

    const partner = state.players.find(p => p.user_id !== state.userId);
    const partnerScore = partner ? (scores[partner.user_id] || 0) : 0;

    const totalTime = getElapsedTime(room);

    finalMoves.textContent = room.moves || 0;
    finalTime.textContent = formatTime(totalTime);
    finalPairs.textContent = room.matched_pairs || 0;

    const winnerText = myScore === partnerScore
      ? "It's a tie! You both did wonderfully."
      : myScore > partnerScore
        ? "You won the Memory Challenge!"
        : `${getPlayerName(partner?.user_id)} won the Memory Challenge!`;

    setInstruction(winnerText);

    const resultMessage = document.createElement("p");
    resultMessage.className = "memory-online-result";
    resultMessage.textContent =
      `${getPlayerName(playerOne?.user_id)}: ${scores[playerOne?.user_id] || 0} pairs · ` +
      `${getPlayerName(playerTwo?.user_id)}: ${scores[playerTwo?.user_id] || 0} pairs`;

    const existingResult = complete.querySelector(".memory-online-result");
    if (existingResult) existingResult.remove();

    const results = complete.querySelector(".memory-results");
    if (results) results.after(resultMessage);

    showScreen(complete);
  }

  /* =========================================
     RESTART
  ========================================= */

  async function restartGame() {
    if (state.mode === "online") {
      if (!state.roomId || !state.roomState) {
        await startOnlineGame();
        return;
      }

      if (!isMyTurn()) {
        alert("Please wait for your turn before restarting the shared game.");
        return;
      }

      if (!confirm("Restart the shared challenge for both players?")) {
        return;
      }

      try {
        const freshState = createInitialRoomState(
          state.roomState.difficulty,
          state.userId
        );

        freshState.phase = "playing";
        freshState.started_at = new Date().toISOString();

        await saveRoomState(freshState, "state_updated");
        startOnlineListeners();
        showScreen(game);
      } catch (error) {
        console.error(error);
        alert("The shared game could not be restarted.");
      }

      return;
    }

    startSoloGame();
  }

  /* =========================================
     EXIT
  ========================================= */

  function openExitModal() {
    exitModal.classList.remove("hidden");
  }

  function closeExitModal() {
    exitModal.classList.add("hidden");
  }

  function exitGame() {
    closeExitModal();

    if (state.mode === "online") {
      stopTimer();
      stopOnlineListeners();

      state.roomId = null;
      state.roomState = null;
      state.players = [];

      cardGrid.innerHTML = "";
      showScreen(setup);

      modeNotice.textContent =
        "Your online game is saved. You can return and resume it later.";

      return;
    }

    resetSoloGameState();
    cardGrid.innerHTML = "";
    showScreen(setup);
  }

  /* =========================================
     BUTTON EVENTS
  ========================================= */

  startButton.addEventListener("click", () => {
    if (state.mode === "online") {
      startOnlineGame();
    } else {
      startSoloGame();
    }
  });

  restartButton.addEventListener("click", restartGame);
  exitButton.addEventListener("click", openExitModal);

  cancelExit.addEventListener("click", closeExitModal);
  exitBackdrop.addEventListener("click", closeExitModal);
  confirmExit.addEventListener("click", exitGame);

  playAgainButton.addEventListener("click", async () => {
    if (state.mode === "online") {
      state.roomId = null;
      state.roomState = null;
      state.players = [];
      await startOnlineGame();
    } else {
      startSoloGame();
    }
  });

  changeDifficultyButton.addEventListener("click", () => {
    stopTimer();
    stopOnlineListeners();

    state.roomId = null;
    state.roomState = null;

    resetSoloGameState();
    cardGrid.innerHTML = "";

    showScreen(setup);
  });

  document.addEventListener("keydown", event => {
    if (
      event.key === "Escape" &&
      !exitModal.classList.contains("hidden")
    ) {
      closeExitModal();
    }
  });

  /* =========================================
     INITIAL STATE
  ========================================= */

  showScreen(setup);
  updateSoloStats();

});
