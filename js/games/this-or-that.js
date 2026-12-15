
document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  // ==========================================
  // EVERUS — THIS OR THAT
  // SUPABASE MULTIPLAYER
  // 6,000 QUESTIONS
  // ==========================================

  const $ = id => document.getElementById(id);

  const el = {
    setup: $("setupScreen"),
    game: $("gameScreen"),
    complete: $("completeScreen"),
    player: $("currentPlayer"),
    round: $("roundNumber"),
    progress: $("progressFill"),
    category: $("questionCategory"),
    question: $("questionText"),
    optionA: $("optionA"),
    optionB: $("optionB"),
    textA: $("optionAText"),
    textB: $("optionBText"),
    note: $("choiceNote"),
    feedback: $("feedbackArea"),
    feedbackTitle: $("feedbackTitle"),
    feedbackMessage: $("feedbackMessage"),
    total: $("totalQuestions"),
    start: $("startGame"),
    next: $("nextTurn"),
    end: $("endGame"),
    again: $("playAgain"),
    rules: $("rulesModal")
  };

  const required = [
    "setup", "game", "complete", "player", "round", "progress",
    "category", "question", "optionA", "optionB", "textA", "textB",
    "note", "feedback", "feedbackTitle", "feedbackMessage",
    "total", "start", "next", "end", "again"
  ];

  const missing = required.filter(key => !el[key]);

  if (missing.length) {
    console.error("This or That is missing HTML elements:", missing);
    alert("This or That could not start. Please check the game HTML.");
    return;
  }

  // ==========================================
  // QUESTION BANK
  // ==========================================

  const categoryData = [
    ["Romance","sweet",[
      "a perfect romantic evening","our ideal date night","showing each other affection",
      "celebrating our relationship","spending a quiet evening together","surprising each other",
      "making each other feel special","our anniversary","a romantic weekend",
      "a beautiful evening outdoors","waking up together","ending a long day together",
      "planning a romantic surprise","expressing how much we care","creating a romantic tradition",
      "our dream dinner date","a spontaneous romantic moment","making ordinary days special",
      "a memorable date","our perfect evening at home"
    ]],
    ["Everyday Love","sweet",[
      "starting the morning together","our daily routine","spending a lazy Sunday",
      "helping each other after work","preparing meals together","doing household activities",
      "relaxing after a busy day","getting ready together","sharing little moments",
      "checking on each other","making time for each other","spending an ordinary afternoon",
      "our evening routine","taking care of each other","sharing daily responsibilities",
      "having breakfast together","enjoying a quiet moment","making each other laugh",
      "spending time without phones","creating a comfortable home"
    ]],
    ["Little Things","sweet",[
      "small romantic gestures","thoughtful surprises","little ways of saying I love you",
      "making each other smile","remembering important details","sharing compliments",
      "showing appreciation","giving meaningful gifts","leaving sweet messages",
      "creating small traditions","unexpected acts of kindness","celebrating little achievements",
      "sharing favourite memories","making each other feel valued","expressing gratitude",
      "sharing inside jokes","sending messages during the day","comforting each other",
      "spending quality time","making someone feel understood"
    ]],
    ["Dreams","sweet",[
      "our dream home","our future together","a dream holiday","our ideal lifestyle",
      "future celebrations","building something together","our dream bedroom",
      "a future family adventure","our dream destination","a peaceful future",
      "our shared ambitions","a perfect weekend away","future milestones","our dream garden",
      "a home filled with memories","our ideal retirement","a shared creative project",
      "our future traditions","a once-in-a-lifetime experience","the life we want to build"
    ]],
    ["Us","sweet",[
      "our relationship","how we communicate","our favourite memories",
      "our first experiences together","how we spend time together","our strongest qualities",
      "our shared interests","what makes us unique","our relationship traditions",
      "our favourite conversations","how we support each other","our funniest memories",
      "our best adventures","how we celebrate milestones","our favourite places",
      "our shared goals","our relationship strengths","how we solve problems",
      "what brings us closer","our story together"
    ]],
    ["Funny Choices","playful",[
      "a ridiculous date idea","a funny holiday","a silly competition","a weekend of laughter",
      "a playful challenge","a funny matching outfit","a spontaneous adventure",
      "a hilarious movie night","a day of unusual activities","a silly couple tradition",
      "a funny cooking experiment","a playful argument","a surprise prank",
      "a ridiculous talent show","a day without being serious","a funny photo session",
      "a strange food experiment","a playful dance competition","a comedy night",
      "a day of acting silly"
    ]],
    ["Adventures","playful",[
      "a spontaneous road trip","a beach adventure","a mountain escape","a camping weekend",
      "a city exploration","a wildlife adventure","a weekend in a new town",
      "an outdoor challenge","a surprise destination","a long-distance journey",
      "a sunrise adventure","a night under the stars","a cultural experience","a boat adventure",
      "a scenic train journey","a nature walk","an exciting amusement park",
      "a food discovery trip","a weekend with no plans","an unforgettable adventure"
    ]],
    ["Couple Life","playful",[
      "choosing what to watch","deciding what to eat","planning a weekend",
      "choosing music at home","shopping together","playing games together","hosting friends",
      "decorating our home","choosing a holiday destination","trying a new hobby",
      "spending a rainy day","planning a celebration","making weekend plans",
      "choosing a restaurant","having a movie marathon","cooking a new recipe",
      "taking couple photographs","organising a fun evening","learning something new",
      "making decisions together"
    ]],
    ["Random","playful",[
      "an unusual experience","a surprise opportunity","a completely free day",
      "a new personal skill","a spontaneous decision","a dream experience",
      "a strange coincidence","a mystery adventure","an unexpected gift","a new discovery",
      "a memorable challenge","a special occasion","a new favourite activity",
      "an unusual celebration","a creative experiment","a surprising opportunity",
      "a new place to explore","a day outside our comfort zone",
      "an exciting new experience","a completely unexpected moment"
    ]],
    ["Flirty Fun","bold",[
      "a flirty date night","a romantic kiss","a playful compliment",
      "a private romantic moment","a teasing conversation","a surprise romantic message",
      "a candlelit evening","a romantic dance","a little affectionate attention",
      "a playful challenge for two","a romantic reunion","a sweet goodbye",
      "a spontaneous kiss","a romantic surprise at home","a flirty evening out",
      "a private conversation","a playful romantic game","a memorable first move",
      "a romantic evening together","a little extra affection"
    ]],
    ["Chemistry","bold",[
      "our romantic chemistry","expressing attraction","creating romantic tension",
      "a close romantic moment","showing affection in public","a private date",
      "a romantic atmosphere","a spontaneous embrace","a meaningful kiss",
      "a slow dance together","a romantic surprise","a playful look across the room",
      "a special evening for two","a romantic conversation","a moment of closeness",
      "a thoughtful romantic gesture","a quiet evening together","a surprise date",
      "a memorable romantic experience","making each other feel desired"
    ]],
    ["Deep Connection","bold",[
      "sharing our deepest thoughts","talking about our feelings","building emotional trust",
      "discussing our fears","sharing personal dreams","understanding each other",
      "talking about our future","having an honest conversation","expressing vulnerability",
      "sharing meaningful memories","discussing relationship boundaries",
      "talking about personal growth","sharing our biggest hopes","understanding our differences",
      "building a stronger connection","discussing what love means","sharing our personal stories",
      "talking about important values","supporting each other emotionally",
      "learning more about each other"
    ]],
    ["Romantic Dares","bold",[
      "a romantic challenge","a surprise kiss","a romantic confession","a sweet performance",
      "a spontaneous love message","a romantic dance challenge","a creative compliment",
      "a surprise date plan","a heartfelt promise","a playful romantic task",
      "a special love note","a romantic photograph","a meaningful gesture",
      "a surprise serenade","a romantic role reversal","a thoughtful love challenge",
      "a spontaneous date idea","a memorable romantic moment",
      "a creative expression of love","a special surprise for your partner"
    ]],
    ["Future Together","bold",[
      "our future home","married life","future family traditions","our financial goals",
      "future celebrations","our ideal lifestyle","future travel plans",
      "our shared responsibilities","our long-term dreams","building a family",
      "our future adventures","how we will support each other","our future milestones",
      "our shared achievements","our home traditions","our future priorities",
      "growing together","our life goals","our future memories",
      "the next chapter of our story"
    ]],
    ["Intimacy","bold",[
      "feeling emotionally close","sharing affection","creating a peaceful private moment",
      "being completely comfortable together","expressing romantic needs","sharing quiet time",
      "building deeper trust","showing tenderness","having meaningful private conversations",
      "feeling appreciated","sharing a romantic evening","being affectionate",
      "understanding each other's needs","creating a safe space together",
      "sharing personal feelings","being thoughtful with affection","making time for closeness",
      "showing care through actions","building lasting intimacy","feeling connected without words"
    ]]
  ];

  const optionPairs = [
    ["A candlelit dinner","A picnic under the stars"],
    ["A beach date","A mountain getaway"],
    ["A quiet night at home","A night out together"],
    ["A surprise gift","A heartfelt handwritten letter"],
    ["A weekend road trip","A relaxing staycation"],
    ["Watching the sunrise","Watching the sunset"],
    ["Cooking together","Ordering our favourite food"],
    ["A long conversation","A comfortable silence"],
    ["A romantic movie","A comedy movie"],
    ["Dancing together","Singing together"],
    ["A planned surprise","A spontaneous adventure"],
    ["A luxury hotel","A cosy cabin"],
    ["A city adventure","A countryside escape"],
    ["A handwritten note","A voice message"],
    ["A fancy date","A simple meaningful date"],
    ["A long hug","A long kiss"],
    ["A shared hobby","Trying something completely new"],
    ["A beautiful photograph","A meaningful souvenir"],
    ["A full day together","A special evening together"],
    ["A big celebration","A private celebration for two"]
  ];

  const questionById = new Map();
  const questionsByDifficulty = {
    sweet: [],
    playful: [],
    bold: []
  };

  let nextQuestionId = 1;

  categoryData.forEach(([category, difficulty, topics]) => {
    topics.forEach(topic => {
      optionPairs.forEach(([a, b]) => {
        const question = {
          id: nextQuestionId++,
          category,
          difficulty,
          question: `When it comes to ${topic}, which would you choose?`,
          optionA: a,
          optionB: b
        };

        questionById.set(question.id, question);
        questionsByDifficulty[difficulty].push(question.id);
      });
    });
  });

  const TOTAL_QUESTIONS = questionById.size;

  if (TOTAL_QUESTIONS !== 6000) {
    alert(`Question bank error: expected 6000, found ${TOTAL_QUESTIONS}.`);
    return;
  }

  // ==========================================
  // SUPABASE INITIALISATION
  // ==========================================

  const supabase = window.everUsSupabase;

  if (!supabase) {
    alert("Supabase is not available. Please refresh the page.");
    return;
  }

  if (window.everUsAuthReady) {
    await window.everUsAuthReady;
  }

  const user = window.everUsCurrentUser;
  const membership = window.everUsMembership;
  const coupleId = window.everUsCoupleId || membership?.couple_id;

  if (!user || !coupleId) {
    console.error("Authentication or couple membership unavailable.");
    return;
  }

  const GAME_TYPE = "this-or-that";

  let roomId = null;
  let roomState = null;
  let players = [];
  let playerNames = {};
  let channel = null;
  let pollTimer = null;
  let saving = false;
  let myAnswerSubmitted = false;
  let revealedAnswerKey = null;

  // ==========================================
  // HELPERS
  // ==========================================

  function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  function getMyName() {
    return playerNames[user.id] ||
      membership?.display_name ||
      user.email?.split("@")[0] ||
      "You";
  }

  function getPartnerName() {
    const other = players.find(p => p.user_id !== user.id);
    return other ? playerNames[other.user_id] || "Your partner" : "Your partner";
  }

  function showScreen(screen) {
    [el.setup, el.game, el.complete].forEach(item =>
      item.classList.add("hidden")
    );
    screen.classList.remove("hidden");
  }

  function getQuestion() {
    if (!roomState?.question_ids) return null;

    const id = roomState.question_ids[roomState.question_index || 0];
    return questionById.get(Number(id)) || null;
  }

  function getAnswerKey() {
    return `question-${roomState.question_index || 0}`;
  }

  function setStatus(message) {
    el.note.textContent = message;
  }

  function setOptionsDisabled(disabled) {
    el.optionA.disabled = disabled;
    el.optionB.disabled = disabled;
  }

  function clearOptionStyles() {
    [el.optionA, el.optionB].forEach(button => {
      button.classList.remove("selected", "correct", "different");
    });
  }

  function updateProgress() {
    const total = roomState?.question_ids?.length || 0;
    const index = roomState?.question_index || 0;

    el.round.textContent = `${Math.min(index + 1, total)} / ${total}`;
    el.progress.style.width = `${total ? (index / total) * 100 : 0}%`;
  }

  async function loadPlayers() {
    const { data, error } = await supabase
      .from("game_players")
      .select("user_id,player_number")
      .eq("room_id", roomId)
      .order("player_number");

    if (error) throw error;

    players = data || [];

    const { data: members, error: memberError } = await supabase
      .from("couple_members")
      .select("user_id,display_name")
      .eq("couple_id", coupleId);

    if (!memberError && members) {
      playerNames = {};
      members.forEach(member => {
        playerNames[member.user_id] = member.display_name;
      });
    }
  }

  async function saveRoomState(eventType = "state_updated") {
    const { data, error } = await supabase.rpc("update_game_room_state", {
      p_room_id: roomId,
      p_state: roomState,
      p_event_type: eventType
    });

    if (error) throw error;

    if (data && typeof data === "object") {
      roomState = data;
    }
  }

  async function fetchOwnSubmission() {
    myAnswerSubmitted = false;

    if (!roomId || !roomState) return;

    const { data, error } = await supabase
      .from("game_private_answers")
      .select("answer_key")
      .eq("room_id", roomId)
      .eq("user_id", user.id)
      .eq("answer_key", getAnswerKey())
      .maybeSingle();

    if (error) {
      console.warn("Could not check saved answer:", error.message);
      return;
    }

    myAnswerSubmitted = Boolean(data);
  }

  function normalizeAnswer(row) {
    let answer = row.answer ?? row.payload ?? row;

    if (typeof answer === "string") {
      try {
        answer = JSON.parse(answer);
      } catch (_) {}
    }

    return {
      user_id: row.user_id,
      player_number: row.player_number,
      choice: answer?.choice ?? answer?.answer ?? answer?.value ?? answer
    };
  }

  function extractAnswers(result) {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.answers)) return result.answers;
    if (Array.isArray(result?.data)) return result.data;
    return [];
  }

  // ==========================================
  // PRIVATE ANSWER REVEAL
  // ==========================================

  async function tryRevealAnswers() {
    if (!roomId || roomState?.phase !== "question") return;

    const answerKey = getAnswerKey();

    if (revealedAnswerKey === answerKey) return;

    const { data, error } = await supabase.rpc("reveal_game_answers", {
      p_room_id: roomId,
      p_answer_key: answerKey
    });

    if (error || !data) return;

    const answers = extractAnswers(data).map(normalizeAnswer);

    if (answers.length < 2) return;

    const first = answers.find(a => Number(a.player_number) === 1) || answers[0];
    const second = answers.find(a => Number(a.player_number) === 2) || answers[1];

    if (!first.user_id || !second.user_id) return;

    roomState = {
      ...roomState,
      phase: "revealed",
      revealed_answers: [
        { user_id: first.user_id, choice: first.choice },
        { user_id: second.user_id, choice: second.choice }
      ],
      matched: String(first.choice) === String(second.choice)
    };

    revealedAnswerKey = answerKey;
    stopPolling();

    try {
      await saveRoomState("question_completed");
    } catch (error) {
      console.error("Could not save revealed answers:", error);
    }

    render();
  }

  function startPolling() {
    stopPolling();

    pollTimer = window.setInterval(async () => {
      if (roomState?.phase === "question") {
        await tryRevealAnswers();
      }
    }, 2500);
  }

  function stopPolling() {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // ==========================================
  // RENDER
  // ==========================================

  function render() {
    if (!roomState) return;

    if (roomState.phase === "completed") {
      el.total.textContent = roomState.question_index || 0;
      el.progress.style.width = "100%";
      showScreen(el.complete);
      return;
    }

    if (roomState.phase === "waiting") {
      showScreen(el.setup);
      el.start.disabled = true;
      el.start.textContent = "Waiting for your partner...";
      return;
    }

    const question = getQuestion();

    if (!question) {
      console.error("Question missing from saved game state.");
      return;
    }

    showScreen(el.game);

    el.start.disabled = false;
    el.start.textContent = "Let's Play";

    el.player.textContent = "Both of you";
    el.category.textContent = question.category.toUpperCase();
    el.question.textContent = question.question;

    el.textA.textContent = question.optionA;
    el.textB.textContent = question.optionB;

    el.optionA.dataset.choice = question.optionA;
    el.optionB.dataset.choice = question.optionB;

    clearOptionStyles();
    el.feedback.classList.add("hidden");
    el.next.classList.add("hidden");

    updateProgress();

    if (roomState.phase === "revealed") {
      renderRevealed();
      return;
    }

    if (myAnswerSubmitted) {
      setOptionsDisabled(true);

      setStatus(
        "Your answer is saved privately. Waiting for your partner to answer..."
      );

      el.feedbackTitle.textContent = "Answer saved";
      el.feedbackMessage.textContent =
        "Your choice is hidden until both of you have submitted.";

      el.feedback.classList.remove("hidden");
      startPolling();
    } else {
      setOptionsDisabled(false);

      setStatus(
        "Choose the option that feels most like you. Your answer stays private until both submit."
      );

      startPolling();
    }
  }

  function renderRevealed() {
    stopPolling();

    const answers = roomState.revealed_answers || [];

    const mine = answers.find(answer => answer.user_id === user.id);
    const partner = answers.find(answer => answer.user_id !== user.id);

    const myChoice = mine?.choice;
    const partnerChoice = partner?.choice;
    const matched = Boolean(roomState.matched);

    setOptionsDisabled(true);

    [el.optionA, el.optionB].forEach(button => {
      const choice = button.dataset.choice;

      if (choice === myChoice) button.classList.add("selected");
      if (choice === partnerChoice) button.classList.add("correct");
      if (matched && choice === myChoice) button.classList.add("correct");
    });

    el.player.textContent = "Both Answers Revealed";

    setStatus("Both of you have answered. Your choices are now visible.");

    el.feedbackTitle.textContent = matched
      ? "You Matched!"
      : "Different Choices";

    el.feedbackMessage.textContent = matched
      ? `You both chose "${myChoice}". You are on the same page!`
      : `${getMyName()} chose "${myChoice}". ${getPartnerName()} chose "${partnerChoice}". Different choices make your story interesting.`;

    el.feedback.classList.remove("hidden");

    el.next.textContent =
      roomState.question_index + 1 >= roomState.question_ids.length
        ? "Finish Game"
        : "Next Question";

    el.next.classList.remove("hidden");
  }

  // ==========================================
  // SUBMIT ANSWER
  // ==========================================

  async function submitAnswer(choice) {
    if (saving || !roomId || !roomState) return;
    if (roomState.phase !== "question" || myAnswerSubmitted) return;

    saving = true;
    setOptionsDisabled(true);
    setStatus("Saving your private answer...");

    try {
      const { error } = await supabase.rpc("submit_game_answer", {
        p_room_id: roomId,
        p_answer_key: getAnswerKey(),
        p_answer: { choice }
      });

      if (error) throw error;

      myAnswerSubmitted = true;

      el.feedbackTitle.textContent = "Answer saved";
      el.feedbackMessage.textContent =
        "Your choice is private. Both answers will be revealed when your partner submits.";

      el.feedback.classList.remove("hidden");

      setStatus("Your answer is saved privately. Waiting for your partner...");

      startPolling();
      await tryRevealAnswers();
    } catch (error) {
      console.error("Answer submission failed:", error);

      setOptionsDisabled(false);
      setStatus(error.message || "Your answer could not be saved. Please try again.");

      alert("Your answer could not be saved. Please try again.");
    } finally {
      saving = false;
    }
  }

  // ==========================================
  // NEXT QUESTION
  // ==========================================

  async function nextQuestion() {
    if (saving || roomState?.phase !== "revealed") return;

    saving = true;
    el.next.disabled = true;

    try {
      const nextIndex = (roomState.question_index || 0) + 1;

      if (nextIndex >= roomState.question_ids.length) {
        roomState = {
          ...roomState,
          phase: "completed",
          question_index: roomState.question_ids.length
        };

        await saveRoomState("game_completed");
        render();
        return;
      }

      roomState = {
        ...roomState,
        phase: "question",
        question_index: nextIndex,
        revealed_answers: null,
        matched: null
      };

      myAnswerSubmitted = false;
      revealedAnswerKey = null;

      await saveRoomState("question_started");
      await fetchOwnSubmission();

      render();
    } catch (error) {
      console.error("Could not advance question:", error);
      alert("The next question could not be loaded. Please try again.");
    } finally {
      saving = false;
      el.next.disabled = false;
    }
  }

  // ==========================================
  // CREATE ROOM
  // ==========================================

  function getSelectedDifficulty() {
    const checked = document.querySelector(
      'input[name="difficulty"]:checked'
    );

    return ["sweet", "playful", "bold"].includes(checked?.value)
      ? checked.value
      : "sweet";
  }

  async function createRoom() {
    const difficulty = getSelectedDifficulty();
    const questionIds = shuffle([...questionsByDifficulty[difficulty]]);

    const initialState = {
      phase: "waiting",
      difficulty,
      question_ids: questionIds,
      question_index: 0,
      revealed_answers: null,
      matched: null,
      version: 1
    };

    const { data, error } = await supabase.rpc("create_game_room", {
      p_game_type: GAME_TYPE,
      p_initial_state: initialState
    });

    if (error) throw error;

    roomId = data;
    roomState = initialState;

    await loadPlayers();
    subscribeToRoom();

    showScreen(el.setup);
    el.start.disabled = true;
    el.start.textContent = "Waiting for your partner...";
  }

  // ==========================================
  // JOIN ROOM
  // ==========================================

  async function joinRoom(id, existingState) {
    const { error } = await supabase.rpc("join_game_room", {
      p_room_id: id
    });

    if (error) throw error;

    roomId = id;
    roomState = existingState;

    await loadPlayers();
    subscribeToRoom();

    if (players.length >= 2 && roomState.phase === "waiting") {
      roomState = {
        ...roomState,
        phase: "question",
        question_index: 0
      };

      await saveRoomState("question_started");
    }

    await fetchOwnSubmission();
    render();
  }

  // ==========================================
  // RESUME EXISTING ROOM
  // ==========================================

  async function resumeUnfinishedRoom() {
    const { data, error } = await supabase
      .from("game_rooms")
      .select("id,state,status,created_at")
      .eq("couple_id", coupleId)
      .eq("game_type", GAME_TYPE)
      .in("status", ["waiting", "active"])
      .order("updated_at", { ascending: false })
      .limit(10);

    if (error) throw error;

    for (const room of data || []) {
      if (!room.state || room.state.phase === "completed") continue;

      const { data: existingPlayer, error: playerError } = await supabase
        .from("game_players")
        .select("user_id")
        .eq("room_id", room.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (playerError) continue;

      if (existingPlayer) {
        roomId = room.id;
        roomState = room.state;

        await loadPlayers();
        subscribeToRoom();
        await fetchOwnSubmission();
        render();

        return true;
      }

      try {
        await joinRoom(room.id, room.state);
        return true;
      } catch (joinError) {
        console.warn("Could not join room:", joinError.message);
      }
    }

    return false;
  }

  // ==========================================
  // REALTIME
  // ==========================================

  function subscribeToRoom() {
    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }

    channel = supabase
      .channel(`everus-this-or-that-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_rooms",
          filter: `id=eq.${roomId}`
        },
        async payload => {
          const updated = payload.new;

          if (!updated || updated.id !== roomId) return;

          roomState = updated.state;

          await loadPlayers();

          if (roomState?.phase === "question") {
            await fetchOwnSubmission();
          }

          render();
        }
      )
      .subscribe();
  }

  // ==========================================
  // END GAME
  // ==========================================

  async function endGame() {
    if (!roomId) {
      showScreen(el.setup);
      return;
    }

    if (!window.confirm("Are you sure you want to end this game?")) return;

    saving = true;

    try {
      roomState = {
        ...roomState,
        phase: "completed",
        ended_early: true
      };

      await saveRoomState("game_completed");
      render();
    } catch (error) {
      console.error("Could not end game:", error);
      alert("The game could not be ended. Please try again.");
    } finally {
      saving = false;
    }
  }

  // ==========================================
  // PLAY AGAIN
  // ==========================================

  function playAgain() {
    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }

    stopPolling();

    roomId = null;
    roomState = null;
    players = [];
    playerNames = {};
    myAnswerSubmitted = false;
    revealedAnswerKey = null;
    saving = false;

    el.progress.style.width = "0%";
    el.start.disabled = false;
    el.start.textContent = "Let's Play";

    showScreen(el.setup);
  }

  // ==========================================
  // RULES MODAL
  // ==========================================

  function closeRules() {
    el.rules?.classList.add("hidden");
  }

  $("openRules")?.addEventListener("click", () => {
    el.rules?.classList.remove("hidden");
  });

  $("closeRules")?.addEventListener("click", closeRules);
  $("closeRulesBackdrop")?.addEventListener("click", closeRules);
  $("understoodRules")?.addEventListener("click", closeRules);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeRules();
  });

  // ==========================================
  // EVENTS
  // ==========================================

  el.start.addEventListener("click", async () => {
    if (saving || roomId) return;

    saving = true;
    el.start.disabled = true;
    el.start.textContent = "Connecting...";

    try {
      const resumed = await resumeUnfinishedRoom();

      if (!resumed) {
        await createRoom();
      }
    } catch (error) {
      console.error("Could not start game:", error);

      alert(error.message || "The game could not start. Please try again.");

      el.start.disabled = false;
      el.start.textContent = "Let's Play";
    } finally {
      saving = false;
    }
  });

  el.optionA.addEventListener("click", () => {
    submitAnswer(el.optionA.dataset.choice);
  });

  el.optionB.addEventListener("click", () => {
    submitAnswer(el.optionB.dataset.choice);
  });

  el.next.addEventListener("click", nextQuestion);
  el.end.addEventListener("click", endGame);
  el.again.addEventListener("click", playAgain);

  // ==========================================
  // INITIAL LOAD AND RECOVERY
  // ==========================================

  showScreen(el.setup);

  el.start.disabled = true;
  el.start.textContent = "Checking your game...";

  try {
    const resumed = await resumeUnfinishedRoom();

    if (!resumed) {
      el.start.disabled = false;
      el.start.textContent = "Let's Play";
    }
  } catch (error) {
    console.error("Could not recover previous game:", error);

    el.start.disabled = false;
    el.start.textContent = "Let's Play";
  }

  console.log("EverUs This or That ready:", TOTAL_QUESTIONS, "questions.");
});
