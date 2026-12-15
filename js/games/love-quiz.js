
/* =========================================================
   EVERUS — LOVE QUIZ
   SUPABASE MULTIPLAYER EDITION

   5 STAGES | 100 LEVELS | 50 QUESTIONS PER LEVEL

   Either Simon or Leslie can create a room.
   The other partner joins from their own device.
   Answers stay private until both partners submit.

   RESUME SUPPORT:
   - Recovers an unfinished room after login.
   - Restores the exact saved question and progress.
   - Restores your private submitted answer.
   - Does not restart a game after logout.
========================================================= */

(() => {
    "use strict";

    const TOTAL_LEVELS = 100;
    const QUESTIONS_PER_LEVEL = 50;
    const MAX_MISTAKES = 5;
    const GAME_TYPE = "love-quiz";

    const supabase = window.everUsSupabase;

    if (!supabase) {
        console.error("Love Quiz: Supabase is not initialized.");
        return;
    }

    const STAGES = {
        love: {
            name: "The Love & Connection Challenge",
            label: "STAGE 01",
            symbol: "♡",
            description: "Discover your story, affection, memories, dreams and connection.",
            topics: [
                "Our love story", "Our first impressions", "Our favourite memories",
                "Everyday affection", "Communication", "Trust and honesty",
                "Emotional connection", "Quality time", "Little habits",
                "Thoughtful gestures", "Personal preferences", "Shared adventures",
                "Future dreams", "Relationship milestones", "Support and encouragement",
                "Romantic moments", "Friendship", "Understanding each other",
                "Little details", "Growing together"
            ],
            prompts: [
                "What is the most meaningful thing about {topic} to me?",
                "Which moment involving {topic} do you think I remember most clearly?",
                "What would I change or improve about {topic}, if anything?",
                "What about {topic} makes me feel most appreciated?",
                "How would I describe {topic} to someone else?",
                "What small detail about {topic} do I notice that others might miss?",
                "What do I value most about {topic}?",
                "How would I react if something unexpected happened involving {topic}?",
                "What is one thing I would never want us to lose about {topic}?",
                "What would make {topic} even more special to me?"
            ],
            angles: [
                "Think of a real example from our relationship.",
                "Remember something I have said about this.",
                "Think about a moment we experienced together.",
                "Consider what makes me feel appreciated.",
                "Think about what I would genuinely prefer."
            ],
            choices: [
                "A meaningful memory we share",
                "A thoughtful everyday gesture",
                "An honest and open conversation",
                "Spending quality time together"
            ]
        },

        spicy: {
            name: "The Deep & Spicy Challenge",
            label: "STAGE 02",
            symbol: "🔥",
            description: "Explore attraction, intimacy, romantic chemistry and mutual comfort.",
            topics: [
                "Romantic chemistry", "Flirting", "Kissing preferences",
                "Date-night fantasies", "Affectionate touch", "Romantic surprises",
                "Attraction", "Private conversations", "Intimate communication",
                "Feeling desired", "Romantic confidence", "Sensual atmosphere",
                "Playful teasing", "Personal boundaries", "Comfort and trust",
                "Romantic adventures", "Passionate moments", "Affection preferences",
                "Private date ideas", "Mutual desires"
            ],
            prompts: [
                "What kind of {topic} do I find most exciting?",
                "What would make me feel most comfortable during {topic}?",
                "What is one thing I would love you to understand about my preferences?",
                "How do I prefer you to communicate with me about {topic}?",
                "What would make {topic} feel special to me?",
                "What might I feel shy about sharing concerning {topic}?",
                "How would I want us to balance our preferences regarding {topic}?",
                "What kind of romantic atmosphere do I associate with {topic}?",
                "What would make me feel respected and appreciated during {topic}?",
                "What new experience involving {topic} might I be open to discussing?"
            ],
            angles: [
                "Think about something I have openly expressed.",
                "Consider how my personality influences my preferences.",
                "Remember that comfort and consent matter to both of us.",
                "Think about what makes me feel respected.",
                "Consider what I would genuinely enjoy."
            ],
            choices: [
                "A romantic surprise",
                "A playful and spontaneous moment",
                "An honest conversation about preferences",
                "A comfortable and intimate setting"
            ]
        },

        comic: {
            name: "The Comic Chaos Challenge",
            label: "STAGE 03",
            symbol: "😂",
            description: "Ridiculous situations, hilarious confessions and playful chaos.",
            topics: [
                "Funny habits", "Food arguments", "Sleep behaviour",
                "Dramatic reactions", "Shopping adventures", "Silly nicknames",
                "Embarrassing moments", "Unexpected talents", "Bad dancing",
                "Movie-night chaos", "Kitchen disasters", "Travel mishaps",
                "Petty arguments", "Funny excuses", "Strange fears",
                "Phone habits", "Unusual cravings", "Celebrity encounters",
                "Superpowers", "Ridiculous scenarios"
            ],
            prompts: [
                "What would I probably do first if {topic} turned into a disaster?",
                "Which ridiculous reaction best describes me when it comes to {topic}?",
                "If we made a competition out of {topic}, how would I behave?",
                "What is the funniest excuse I might use involving {topic}?",
                "What would I probably blame you for if {topic} went wrong?",
                "What would make our friends laugh if they watched us dealing with {topic}?",
                "What is the most dramatic thing I could do because of {topic}?",
                "Would I choose to be sensible or have fun with {topic}?",
                "What would I secretly enjoy most about a ridiculous {topic} situation?",
                "How would I retell a funny story about {topic}?"
            ],
            angles: [
                "Think about how dramatic I can be.",
                "Remember a funny moment we have shared.",
                "Imagine us in the most ridiculous situation.",
                "Consider what would make me laugh.",
                "Think about how I normally behave."
            ],
            choices: [
                "Laugh first and deal with it later",
                "Blame my partner immediately",
                "Make the situation even more dramatic",
                "Pretend nothing happened"
            ]
        },

        deep: {
            name: "The Deep Knowledge & Compatibility Challenge",
            label: "STAGE 04",
            symbol: "✧",
            description: "Explore values, personality, emotional needs and compatibility.",
            topics: [
                "Personal values", "Life priorities", "Emotional needs",
                "Conflict resolution", "Decision making", "Personal growth",
                "Family expectations", "Financial attitudes", "Career ambitions",
                "Long-term plans", "Stress responses", "Forgiveness",
                "Independence", "Commitment", "Personal fears",
                "Life lessons", "Boundaries", "Responsibility",
                "Beliefs about happiness", "Building a future"
            ],
            prompts: [
                "What do I consider most important when making decisions about {topic}?",
                "What is my biggest concern when I think about {topic}?",
                "How do you think I respond when {topic} becomes difficult?",
                "What would help me feel understood when discussing {topic}?",
                "Which personal value influences my approach to {topic}?",
                "What would I find difficult to compromise on regarding {topic}?",
                "How has my attitude towards {topic} changed as I have grown?",
                "What support would I appreciate most when dealing with {topic}?",
                "What do I wish people understood about my perspective on {topic}?",
                "What does a healthy approach to {topic} look like to me?"
            ],
            angles: [
                "Think about what I value most.",
                "Consider how my experiences influence my decisions.",
                "Remember conversations we have had about this.",
                "Think about my priorities in life.",
                "Consider how I would approach this situation."
            ],
            choices: [
                "An honest conversation and mutual understanding",
                "Time to think before making a decision",
                "Practical support and shared responsibility",
                "Space to grow while staying connected"
            ]
        },

        ultimate: {
            name: "The Ultimate Couple Challenge",
            label: "STAGE 05",
            symbol: "♛",
            description: "The final test of memories, instinct, teamwork and everything you have learned.",
            topics: [
                "Relationship instincts", "Unforgettable moments", "Unspoken understanding",
                "Unexpected challenges", "Dream experiences", "Teamwork",
                "Future adventures", "Romantic imagination", "Personal surprises",
                "Shared decisions", "Emotional intelligence", "Relationship wisdom",
                "Big sacrifices", "Meaningful traditions", "Life-changing moments",
                "Perfect celebrations", "Unexpected choices", "Knowing each other",
                "Shared legacy", "Our story together"
            ],
            prompts: [
                "If I had to make a difficult choice involving {topic}, what would guide my decision?",
                "What would I remember first if someone asked me about {topic}?",
                "What would make me feel that we had succeeded together in {topic}?",
                "What unexpected thing might I choose when faced with {topic}?",
                "What would I want our future selves to remember about {topic}?",
                "What challenge do I believe we could overcome together involving {topic}?",
                "What would I consider the biggest sign of success in {topic}?",
                "If we had to start again with {topic}, what would I do differently?",
                "What would I hope you understood about me through {topic}?",
                "What answer would show that you truly understand how I think about {topic}?"
            ],
            angles: [
                "Think about everything you know about me.",
                "Remember the important moments we have shared.",
                "Consider both the emotional and practical sides.",
                "Think about how we have grown together.",
                "Consider what matters most to me."
            ],
            choices: [
                "Trust, patience and teamwork",
                "A thoughtful compromise",
                "An honest conversation",
                "A shared plan for the future"
            ]
        }
    };

    const STAGE_ORDER = ["love", "spicy", "comic", "deep", "ultimate"];
    const $ = id => document.getElementById(id);

    const requiredIds = [
        "stageSelection", "levelSelection", "quizSetup", "quizGame",
        "levelFailed", "quizResults", "stageResults", "allCompleted",
        "overallProgressText", "overallProgressFill",
        "completedLevelsText", "unlockedStageText",
        "loveStageStatus", "spicyStageStatus", "comicStageStatus",
        "loveStageProgress", "spicyStageProgress", "comicStageProgress",
        "selectedStageEyebrow", "selectedStageTitle",
        "selectedStageDescription", "stageLevelProgress",
        "levelGrid", "backToStages", "backToLevels",
        "setupStageLabel", "setupLevelTitle", "setupLevelDescription",
        "startQuiz", "spicyConsentNote", "adultConsent",
        "activeStageLabel", "activeLevelTitle", "activeLevelTopic",
        "currentPlayerName", "quizScore", "questionProgress",
        "questionPercentage", "quizProgressFill",
        "mistakeCount", "questionCategory", "questionTopic",
        "questionText", "answerOptions", "answerFeedback",
        "feedbackIcon", "feedbackText", "nextQuestion",
        "quitQuiz", "skipQuestion", "failedQuestionNumber",
        "failedMistakes", "failedScore", "retryLevel",
        "returnToLevels", "resultHeading", "resultMessage",
        "finalScore", "correctAnswers", "totalAnswers",
        "scorePercentage", "completionQuote", "nextLevel",
        "completionBackToLevels", "stageResultHeading",
        "stageResultMessage", "stageFinalScore", "nextStage",
        "stageBackToStages", "replayChallenge"
    ];

    const missing = requiredIds.filter(id => !$(id));

    if (missing.length) {
        console.error("Love Quiz: Missing HTML elements:", missing);
        return;
    }

    let currentUser = null;
    let membership = null;
    let coupleId = null;

    let playerNumber = null;
    let roomId = null;
    let roomChannel = null;
    let roomState = null;

    let currentStage = "love";
    let currentLevel = 1;
    let questions = [];
    let questionIndex = 0;

    let score = 0;
    let mistakes = 0;
    let correctAnswers = 0;

    let currentOptions = [];
    let answerJudged = false;
    let attemptActive = false;
    let submitted = false;
    let busy = false;
    let lastProcessedQuestion = null;
    let renderedQuestionKey = null;
    let handlingResult = false;
    let restoringSubmission = false;

    function freshProgress() {
        return {
            unlocked: {
                love: 1,
                spicy: 0,
                comic: 0,
                deep: 0,
                ultimate: 0
            },
            completed: {
                love: [],
                spicy: [],
                comic: [],
                deep: [],
                ultimate: []
            }
        };
    }

    let progress = freshProgress();

    function normaliseProgress(value) {
        const clean = freshProgress();

        if (!value || typeof value !== "object") return clean;

        STAGE_ORDER.forEach(stage => {
            const levels = Array.isArray(value.completed?.[stage])
                ? value.completed[stage]
                : [];

            clean.completed[stage] = [...new Set(
                levels.filter(level =>
                    Number.isInteger(level) &&
                    level >= 1 &&
                    level <= 20
                )
            )].sort((a, b) => a - b);

            const unlocked = Number(value.unlocked?.[stage]);

            clean.unlocked[stage] = Math.max(
                0,
                Math.min(20, Number.isFinite(unlocked) ? unlocked : 0)
            );
        });

        clean.unlocked.love = Math.max(1, clean.unlocked.love);

        return clean;
    }

    function totalCompleted() {
        return STAGE_ORDER.reduce(
            (total, stage) => total + progress.completed[stage].length,
            0
        );
    }

    function unlockedStageCount() {
        return STAGE_ORDER.filter(stage => progress.unlocked[stage] > 0).length;
    }

    function showSection(id) {
        [
            "stageSelection", "levelSelection", "quizSetup",
            "quizGame", "levelFailed", "quizResults",
            "stageResults", "allCompleted"
        ].forEach(section => {
            $(section).hidden = section !== id;
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function setFeedback(message, icon = "♡") {
        $("answerFeedback").hidden = false;
        $("feedbackIcon").textContent = icon;
        $("feedbackText").textContent = message;
    }

    function setBusy(value) {
        busy = value;
        $("startQuiz").disabled = value || !roomId;
        $("startQuiz").textContent = value
            ? "Connecting..."
            : "Begin Level " + currentLevel + " ♡";
    }

    function updateProgressDisplays() {
        const completed = totalCompleted();
        const unlocked = unlockedStageCount();

        $("overallProgressText").textContent =
            completed + " / " + TOTAL_LEVELS + " Levels";

        $("overallProgressFill").style.width =
            completed / TOTAL_LEVELS * 100 + "%";

        $("completedLevelsText").textContent =
            completed + " levels completed";

        $("unlockedStageText").textContent =
            unlocked + (unlocked === 1 ? " stage unlocked" : " stages unlocked");

        STAGE_ORDER.forEach(stage => {
            const count = progress.completed[stage].length;
            const status = $(stage + "StageStatus");
            const bar = $(stage + "StageProgress");

            if (status) {
                status.textContent = count === 20
                    ? "COMPLETED"
                    : progress.unlocked[stage] > 0
                        ? "UNLOCKED"
                        : "LOCKED";

                status.classList.toggle(
                    "locked",
                    progress.unlocked[stage] === 0
                );
            }

            if (bar) bar.style.width = count / 20 * 100 + "%";

            const button = document.querySelector(
                '[data-select-stage="' + stage + '"]'
            );

            if (button) {
                button.disabled = progress.unlocked[stage] === 0;
                button.textContent = button.disabled
                    ? "Complete Stage " + STAGE_ORDER.indexOf(stage)
                    : count === 20
                        ? "View Completed Levels →"
                        : "Explore Levels →";
            }
        });
    }

    function addMissingStageCards() {
        const grid = document.querySelector(".quiz-stage-grid");
        if (!grid) return;

        ["deep", "ultimate"].forEach(stage => {
            if (grid.querySelector('[data-stage-card="' + stage + '"]')) return;

            const info = STAGES[stage];
            const number = STAGE_ORDER.indexOf(stage) + 1;

            const article = document.createElement("article");
            article.className = "quiz-stage-card stage-" + stage;
            article.dataset.stageCard = stage;

            const top = document.createElement("div");
            top.className = "stage-card-top";

            const numberLabel = document.createElement("span");
            numberLabel.className = "stage-number";
            numberLabel.textContent = "STAGE 0" + number;

            const status = document.createElement("span");
            status.className = "stage-status locked";
            status.id = stage + "StageStatus";
            status.textContent = "LOCKED";

            top.append(numberLabel, status);

            const illustration = document.createElement("div");
            illustration.className = "stage-illustration";
            illustration.textContent = info.symbol;

            const heading = document.createElement("h3");
            heading.textContent = info.name;

            const description = document.createElement("p");
            description.textContent = info.description;

            const details = document.createElement("div");
            details.className = "stage-card-details";

            const levels = document.createElement("span");
            levels.textContent = "20 Levels";

            const questionLabel = document.createElement("span");
            questionLabel.textContent = "1,000 Questions";

            details.append(levels, questionLabel);

            const track = document.createElement("div");
            track.className = "stage-progress-track";

            const bar = document.createElement("div");
            bar.id = stage + "StageProgress";
            track.appendChild(bar);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "stage-select-btn";
            button.dataset.selectStage = stage;
            button.disabled = true;
            button.textContent = "Complete Stage " + (number - 1);

            article.append(
                top, illustration, heading, description,
                details, track, button
            );

            grid.appendChild(article);
        });
    }

    function openStages() {
        updateProgressDisplays();

        showSection(totalCompleted() === TOTAL_LEVELS
            ? "allCompleted"
            : "stageSelection");
    }

    function openStage(stage) {
        if (!STAGES[stage] || progress.unlocked[stage] === 0) return;

        currentStage = stage;

        const info = STAGES[stage];

        $("selectedStageEyebrow").textContent = info.label;
        $("selectedStageTitle").textContent = info.name;
        $("selectedStageDescription").textContent = info.description;
        $("stageLevelProgress").textContent =
            progress.completed[stage].length + " / 20";

        const grid = $("levelGrid");
        grid.innerHTML = "";

        for (let level = 1; level <= 20; level++) {
            const unlocked = level <= progress.unlocked[stage];
            const done = progress.completed[stage].includes(level);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "quiz-level-button";

            if (done) button.classList.add("completed");
            if (unlocked && !done) button.classList.add("current");

            button.disabled = !unlocked;

            const number = document.createElement("strong");
            number.textContent = level;

            const label = document.createElement("span");
            label.textContent = done
                ? "✓ Complete"
                : unlocked ? "Available" : "Locked";

            button.append(number, label);

            if (unlocked) {
                button.addEventListener("click", () => openSetup(level));
            }

            grid.appendChild(button);
        }

        updateProgressDisplays();
        showSection("levelSelection");
    }

    function ensureRoomControls() {
        if ($("loveQuizRoomControls")) return;

        const panel = document.createElement("div");
        panel.id = "loveQuizRoomControls";
        panel.className = "love-quiz-room-controls";

        panel.style.cssText = [
            "margin:20px 0",
            "padding:20px",
            "border:1px solid rgba(120,70,100,.2)",
            "border-radius:14px",
            "background:rgba(255,255,255,.7)"
        ].join(";");

        const heading = document.createElement("h3");
        heading.textContent = "Your Multiplayer Room";

        const description = document.createElement("p");
        description.id = "loveQuizRoomMessage";
        description.textContent =
            "Either partner can create a room. The other partner joins it here.";

        const actions = document.createElement("div");
        actions.style.cssText =
            "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px";

        const createButton = document.createElement("button");
        createButton.type = "button";
        createButton.id = "loveQuizCreateRoom";
        createButton.textContent = "Create a game room";

        const joinButton = document.createElement("button");
        joinButton.type = "button";
        joinButton.id = "loveQuizJoinRoom";
        joinButton.textContent = "Join partner's room";

        const roomCode = document.createElement("p");
        roomCode.id = "loveQuizRoomCode";
        roomCode.style.cssText = "font-size:12px;overflow-wrap:anywhere";
        roomCode.hidden = true;

        const status = document.createElement("p");
        status.id = "loveQuizConnectionStatus";
        status.setAttribute("aria-live", "polite");
        status.style.marginTop = "12px";

        actions.append(createButton, joinButton);
        panel.append(heading, description, actions, roomCode, status);

        $("startQuiz").parentElement.insertBefore(panel, $("startQuiz"));

        createButton.addEventListener("click", createRoom);
        joinButton.addEventListener("click", joinRoom);
    }

    function setRoomMessage(message) {
        const element = $("loveQuizRoomMessage");
        if (element) element.textContent = message;
    }

    function setConnectionStatus(message) {
        const element = $("loveQuizConnectionStatus");
        if (element) element.textContent = message;
    }

    function showRoomId(id) {
        const element = $("loveQuizRoomCode");
        if (!element) return;

        element.hidden = !id;
        element.textContent = id ? "Room ID: " + id : "";
    }

    function setRoomButtons(connected, waiting = false) {
        $("loveQuizCreateRoom").disabled = connected || busy;
        $("loveQuizJoinRoom").disabled = connected || busy;
        $("startQuiz").disabled = !connected || waiting || busy;
    }

    function openSetup(level) {
        if (level > progress.unlocked[currentStage]) return;

        currentLevel = level;

        const info = STAGES[currentStage];

        $("setupStageLabel").textContent = info.label;
        $("setupLevelTitle").textContent = "Level " + level;
        $("setupLevelDescription").textContent =
            info.topics[level - 1] +
            " · 50 questions · Both partners answer on their own devices.";

        $("spicyConsentNote").hidden = currentStage !== "spicy";
        $("adultConsent").checked = false;

        $("startQuiz").textContent = "Begin Level " + level + " ♡";

        ensureRoomControls();

        if (roomId && roomState) {
            const count = Number(roomState.playerCount || 0);

            setRoomButtons(true, count !== 2);

            setRoomMessage(
                count === 2
                    ? "Both partners are connected to this room."
                    : "Your room is ready. Waiting for your partner."
            );

            showRoomId(roomId);
        } else {
            setRoomButtons(false);

            setRoomMessage(
                "Either Simon or Leslie can create a room. The other partner joins using their own account."
            );

            showRoomId(null);
        }

        showSection("quizSetup");
    }

    function shuffle(items) {
        const result = [...items];

        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }

        return result;
    }

    function generateQuestions(stage, level) {
        const info = STAGES[stage];
        const topic = info.topics[level - 1].toLowerCase();
        const generated = [];

        info.prompts.forEach((template, promptIndex) => {
            info.angles.forEach((angle, angleIndex) => {
                generated.push({
                    id: stage + "-" + level + "-" + promptIndex + "-" + angleIndex,
                    topic: info.topics[level - 1],
                    text: template
                        .replaceAll("{topic}", topic)
                        .replace(/\s+/g, " ")
                        .trim()
                });
            });
        });

        return shuffle(generated);
    }

    function buildAnswerOptions(index) {
        const choices = [...STAGES[currentStage].choices];
        const offset = (index + currentLevel) % choices.length;

        return choices.slice(offset).concat(choices.slice(0, offset));
    }

    function createAttemptId() {
        return window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : "attempt-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    }

    function createInitialRoomState() {
        return {
            version: 1,
            game: GAME_TYPE,
            phase: "ready",
            stage: currentStage,
            level: currentLevel,
            questions: generateQuestions(currentStage, currentLevel),
            questionIndex: 0,
            score: 0,
            mistakes: 0,
            correctAnswers: 0,
            progress: freshProgress(),
            consent: {},
            lastResult: null,
            attemptId: createAttemptId()
        };
    }

    async function createRoom() {
        if (busy || roomId) return;

        busy = true;
        setConnectionStatus("Creating your shared game room...");
        setRoomButtons(false);

        try {
            const initialState = createInitialRoomState();

            const { data, error } = await supabase.rpc("create_game_room", {
                p_game_type: GAME_TYPE,
                p_initial_state: initialState
            });

            if (error) throw error;

            roomId = data;
            roomState = initialState;
            playerNumber = 1;

            await loadRoomState();
            await loadRoomPlayers();
            subscribeToRoom();

            showRoomId(roomId);

            setRoomMessage(
                "Your room is ready. Your partner can now join from their own account."
            );

            setConnectionStatus("Waiting for your partner to join.");
            setRoomButtons(true, true);

        } catch (error) {
            console.error("Love Quiz room creation failed:", error);
            setConnectionStatus(error.message || "Could not create the game room.");
            setRoomButtons(false);
        } finally {
            busy = false;
        }
    }

    async function joinRoom() {
        if (busy || roomId) return;

        busy = true;
        setConnectionStatus("Finding your partner's waiting room...");
        setRoomButtons(false);

        try {
            const { data: room, error: roomError } = await supabase
                .from("game_rooms")
                .select("id, couple_id, game_type, status, state, created_by")
                .eq("couple_id", coupleId)
                .eq("game_type", GAME_TYPE)
                .eq("status", "waiting")
                .neq("created_by", currentUser.id)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();

            if (roomError) throw roomError;

            if (!room) {
                throw new Error(
                    "No waiting Love Quiz room found. Ask your partner to create a room first."
                );
            }

            const { data: number, error: joinError } = await supabase.rpc(
                "join_game_room",
                { p_room_id: room.id }
            );

            if (joinError) throw joinError;

            roomId = room.id;
            playerNumber = Number(number);
            roomState = room.state;

            await loadRoomState();
            await loadRoomPlayers();

            if (!roomState || roomState.game !== GAME_TYPE) {
                throw new Error("This room does not contain a valid Love Quiz game.");
            }

            currentStage = roomState.stage;
            currentLevel = Number(roomState.level || 1);
            progress = normaliseProgress(roomState.progress);

            subscribeToRoom();
            showRoomId(roomId);

            setRoomMessage("You have joined your partner's Love Quiz room.");
            setConnectionStatus("Connected. Both partners can now play.");

            if (roomState.phase === "playing") {
                enterSharedGame();
            } else {
                setRoomButtons(true, false);
            }

        } catch (error) {
            console.error("Love Quiz join failed:", error);
            setConnectionStatus(error.message || "Could not join the game room.");
            setRoomButtons(false);
        } finally {
            busy = false;
        }
    }

    async function loadRoomPlayers() {
        const { data, error } = await supabase
            .from("game_players")
            .select("user_id, player_number")
            .eq("room_id", roomId)
            .order("player_number");

        if (error) throw error;

        if (roomState) roomState.playerCount = data.length;

        const ownPlayer = data.find(player => player.user_id === currentUser.id);

        if (ownPlayer) {
            playerNumber = Number(ownPlayer.player_number);
        }

        if (data.length === 2) {
            setRoomMessage("Both partners are connected. You can begin.");
            setConnectionStatus("Two players connected.");
            setRoomButtons(true, false);
        } else {
            setRoomMessage("Waiting for your partner to join.");
            setConnectionStatus("One player connected.");
            setRoomButtons(true, true);
        }

        return data;
    }

    async function loadRoomState() {
        const { data, error } = await supabase
            .from("game_rooms")
            .select("id, status, state")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        roomState = data.state || {};

        if (roomState.progress) {
            progress = normaliseProgress(roomState.progress);
            updateProgressDisplays();
        }

        return data;
    }

    function subscribeToRoom() {
        if (roomChannel) {
            supabase.removeChannel(roomChannel);
            roomChannel = null;
        }

        roomChannel = supabase
            .channel("love-quiz-" + roomId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_events",
                    filter: "room_id=eq." + roomId
                },
                handleRoomEvent
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "game_rooms",
                    filter: "id=eq." + roomId
                },
                handleRoomUpdate
            )
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "game_players",
                    filter: "room_id=eq." + roomId
                },
                async () => {
                    try {
                        await loadRoomPlayers();
                        await loadRoomState();
                    } catch (error) {
                        console.error(error);
                    }
                }
            )
            .subscribe(status => {
                if (status === "SUBSCRIBED") {
                    setConnectionStatus("Live connection established.");
                    loadRoomPlayers().catch(console.error);
                } else if (status === "CHANNEL_ERROR") {
                    setConnectionStatus("Live connection interrupted. Reconnecting...");
                }
            });
    }

    async function handleRoomEvent(payload) {
        const event = payload.new;

        if (!event) return;

        if (event.event_type === "answer_submitted") {
            await checkForReveal();
        }

        if (event.event_type === "player_joined") {
            try {
                await loadRoomPlayers();
                await loadRoomState();
            } catch (error) {
                console.error(error);
            }
        }
    }

    async function handleRoomUpdate() {
        try {
            await loadRoomState();

            if (roomState.phase === "playing") {
                currentStage = roomState.stage;
                currentLevel = Number(roomState.level || 1);
                questions = roomState.questions || [];
                questionIndex = Number(roomState.questionIndex || 0);
                score = Number(roomState.score || 0);
                mistakes = Number(roomState.mistakes || 0);
                correctAnswers = Number(roomState.correctAnswers || 0);
                progress = normaliseProgress(roomState.progress);

                if ($("quizGame").hidden) {
                    enterSharedGame();
                } else if (roomState.lastResult) {
                    displaySharedResult(roomState.lastResult);
                } else {
                    const key = getCurrentQuestionKey();

                    if (key && key !== renderedQuestionKey) {
                        showQuestion();
                    }
                }
            }

            if (roomState.lastResult) {
                displaySharedResult(roomState.lastResult);
            }

            if (roomState.phase === "failed" && attemptActive) {
                showFailedScreen();
            }

            if (
                roomState.phase === "level_completed" &&
                attemptActive &&
                !roomState.lastResult
            ) {
                attemptActive = false;
                showCompletionScreen();
            }

            if (roomState.phase === "completed") {
                attemptActive = false;
                showSection("allCompleted");
            }

            if (
                currentStage === "spicy" &&
                roomState.phase === "ready" &&
                roomState.consent &&
                Object.keys(roomState.consent).length === 2 &&
                Object.values(roomState.consent).every(Boolean) &&
                $("quizSetup").hidden
            ) {
                enterSharedGame();
            }

        } catch (error) {
            console.error("Could not sync Love Quiz state:", error);
        }
    }

    async function saveRoomState(eventType = "state_updated") {
        const { data, error } = await supabase.rpc(
            "update_game_room_state",
            {
                p_room_id: roomId,
                p_state: roomState,
                p_event_type: eventType
            }
        );

        if (error) throw error;

        roomState = data;

        return data;
    }

    async function startLevel() {
        if (!roomId || !roomState) {
            setConnectionStatus("Create or join a game room first.");
            return;
        }

        if (busy) return;

        try {
            const players = await loadRoomPlayers();

            if (!players || players.length !== 2) {
                setConnectionStatus("Waiting for both partners to connect.");
                return;
            }

            if (currentStage === "spicy") {
                if (!$("adultConsent").checked) {
                    alert("Please confirm that you are an adult and comfortable playing this stage.");
                    return;
                }

                if (!confirm("This stage contains mature romantic topics. Continue only if you are comfortable.")) {
                    return;
                }

                busy = true;
                $("startQuiz").disabled = true;

                try {
                    await loadRoomState();

                    roomState.consent = roomState.consent || {};
                    roomState.consent[currentUser.id] = true;

                    await saveRoomState("consent_updated");

                    if (
                        Object.keys(roomState.consent).length < 2 ||
                        !Object.values(roomState.consent).every(Boolean)
                    ) {
                        setRoomMessage(
                            "Your consent is recorded. Waiting for your partner's confirmation."
                        );

                        setConnectionStatus("Both partners must confirm this stage.");
                        return;
                    }
                } finally {
                    busy = false;
                    $("startQuiz").disabled = false;
                }
            }

            await loadRoomState();

            if (roomState.phase === "ready") {
                roomState.phase = "playing";
                await saveRoomState("question_started");
            }

            if (roomState.phase !== "playing") {
                setConnectionStatus("This level is not currently ready to start.");
                return;
            }

            enterSharedGame();

        } catch (error) {
            console.error("Could not start Love Quiz:", error);
            setConnectionStatus(error.message || "Could not start the game.");
        }
    }

    function enterSharedGame() {
        if (!roomState || !roomState.questions) return;

        currentStage = roomState.stage;
        currentLevel = Number(roomState.level || 1);
        questions = roomState.questions;

        questionIndex = Number(roomState.questionIndex || 0);
        score = Number(roomState.score || 0);
        mistakes = Number(roomState.mistakes || 0);
        correctAnswers = Number(roomState.correctAnswers || 0);
        progress = normaliseProgress(roomState.progress);

        attemptActive = true;

        $("activeStageLabel").textContent = STAGES[currentStage].label;
        $("activeLevelTitle").textContent = "Level " + currentLevel;
        $("activeLevelTopic").textContent =
            STAGES[currentStage].topics[currentLevel - 1];

        showSection("quizGame");

        if (roomState.phase === "failed") {
            showFailedScreen();
        } else if (roomState.phase === "level_completed") {
            showCompletionScreen();
        } else if (roomState.phase === "completed") {
            showSection("allCompleted");
        } else if (roomState.lastResult) {
            showQuestion();
            displaySharedResult(roomState.lastResult);
        } else {
            showQuestion();
        }
    }

    function getCurrentQuestionKey() {
        const question = questions[questionIndex];

        if (!question) return null;

        return (roomState.attemptId || "attempt") + ":" + question.id;
    }

    /* =====================================================
       RESTORE THE PLAYER'S PRIVATE ANSWER FOR THIS QUESTION
       This prevents duplicate answers after logout/login.
    ===================================================== */

    async function restoreOwnSubmission(questionKey) {
        if (!roomId || !currentUser || !questionKey) return false;

        restoringSubmission = true;
        submitted = true;

        disableAnswerButtons();
        $("skipQuestion").disabled = true;

        setFeedback(
            "Checking your saved answer...",
            "♡"
        );

        try {
            const { data, error } = await supabase
                .from("game_private_answers")
                .select("id, answer, submitted_at")
                .eq("room_id", roomId)
                .eq("user_id", currentUser.id)
                .eq("answer_key", questionKey)
                .maybeSingle();

            if (error) throw error;

            if (renderedQuestionKey !== questionKey) return false;

            if (data) {
                submitted = true;
                disableAnswerButtons();
                $("skipQuestion").disabled = true;

                setFeedback(
                    "Your answer is already saved privately. Waiting for your partner.",
                    "♡"
                );

                return true;
            }

            submitted = false;

            if (!answerJudged && attemptActive) {
                $("answerOptions").querySelectorAll("button").forEach(button => {
                    button.disabled = false;
                });

                $("skipQuestion").disabled = false;

                setFeedback(
                    "Choose your answer. Your partner cannot see it yet.",
                    "♡"
                );
            }

            return false;

        } catch (error) {
            console.error("Could not restore your private answer:", error);

            submitted = true;
            disableAnswerButtons();
            $("skipQuestion").disabled = true;

            setFeedback(
                "We could not verify your saved answer. Please refresh and reconnect before answering.",
                "!"
            );

            return false;

        } finally {
            restoringSubmission = false;

            if (renderedQuestionKey === questionKey) {
                await checkForReveal();
            }
        }
    }

    function showQuestion() {
        if (!attemptActive) return;

        if (questionIndex >= QUESTIONS_PER_LEVEL) {
            if (playerNumber === 1) completeLevel();
            return;
        }

        const question = questions[questionIndex];

        if (!question) return;

        const questionKey = getCurrentQuestionKey();

        renderedQuestionKey = questionKey;

        answerJudged = false;
        submitted = true;
        currentOptions = buildAnswerOptions(questionIndex);

        $("questionProgress").textContent =
            "Question " + (questionIndex + 1) + " of " + QUESTIONS_PER_LEVEL;

        $("questionPercentage").textContent =
            Math.round((questionIndex + 1) / QUESTIONS_PER_LEVEL * 100) + "%";

        $("quizProgressFill").style.width =
            (questionIndex + 1) / QUESTIONS_PER_LEVEL * 100 + "%";

        $("questionCategory").textContent =
            STAGES[currentStage].name.toUpperCase();

        $("questionTopic").textContent = question.topic.toUpperCase();
        $("questionText").textContent = question.text;
        $("quizScore").textContent = score;

        $("currentPlayerName").textContent =
            "Playing as " + (membership.display_name || "Player");

        $("answerFeedback").hidden = false;
        $("feedbackText").textContent = "Checking your saved answer...";
        $("feedbackIcon").textContent = "♡";

        $("nextQuestion").disabled = true;
        $("nextQuestion").textContent = "Waiting for both answers";
        $("skipQuestion").disabled = true;

        const warning = $("mistakeWarning");

        if (warning) {
            warning.textContent = mistakes >= MAX_MISTAKES
                ? "One more mismatch or skip will restart this level."
                : "Six mismatches or skips will restart this level.";
        }

        updateMistakes();
        buildAnswerButtons(currentOptions);
        disableAnswerButtons();

        restoreOwnSubmission(questionKey);
    }

    function buildAnswerButtons(options) {
        const container = $("answerOptions");
        container.innerHTML = "";

        options.forEach((option, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "answer-option";

            const letter = document.createElement("span");
            letter.className = "answer-letter";
            letter.textContent = String.fromCharCode(65 + index);

            const text = document.createElement("span");
            text.className = "answer-text";
            text.textContent = option;

            button.append(letter, text);

            button.addEventListener("click", () => {
                submitMyAnswer({ value: option, skipped: false });
            });

            container.appendChild(button);
        });
    }

    function disableAnswerButtons() {
        $("answerOptions").querySelectorAll("button").forEach(button => {
            button.disabled = true;
        });
    }

    async function submitMyAnswer(answer) {
        if (
            !attemptActive ||
            submitted ||
            busy ||
            answerJudged ||
            restoringSubmission
        ) return;

        const question = questions[questionIndex];

        if (!question) return;

        submitted = true;
        busy = true;

        disableAnswerButtons();
        $("skipQuestion").disabled = true;

        setFeedback(
            "Your answer is locked privately. Waiting for your partner.",
            "♡"
        );

        try {
            const { error } = await supabase.rpc("submit_game_answer", {
                p_room_id: roomId,
                p_answer_key: getCurrentQuestionKey(),
                p_answer: answer
            });

            if (error) throw error;

            setFeedback(
                "Your answer has been submitted privately. It will be revealed when both of you have answered.",
                "♡"
            );

            await checkForReveal();

        } catch (error) {
            console.error("Answer submission failed:", error);

            // A duplicate submission can mean the answer was already
            // saved before a logout, refresh or connection interruption.
            try {
                const { data: savedAnswer, error: lookupError } = await supabase
                    .from("game_private_answers")
                    .select("id")
                    .eq("room_id", roomId)
                    .eq("user_id", currentUser.id)
                    .eq("answer_key", getCurrentQuestionKey())
                    .maybeSingle();

                if (!lookupError && savedAnswer) {
                    submitted = true;
                    disableAnswerButtons();
                    $("skipQuestion").disabled = true;

                    setFeedback(
                        "Your answer is already saved privately. Waiting for your partner.",
                        "♡"
                    );

                    await checkForReveal();
                    return;
                }
            } catch (lookupError) {
                console.error("Could not verify previous answer:", lookupError);
            }

            submitted = false;

            setFeedback(
                error.message || "Could not submit your answer. Try again.",
                "!"
            );

            buildAnswerButtons(currentOptions);
            $("skipQuestion").disabled = false;

        } finally {
            busy = false;
        }
    }

    async function skipQuestion() {
        await submitMyAnswer({ value: null, skipped: true });
    }

    async function checkForReveal() {
        if (
            !roomId ||
            !questions[questionIndex] ||
            handlingResult ||
            restoringSubmission
        ) return;

        const question = questions[questionIndex];
        const answerKey = getCurrentQuestionKey();

        try {
            const { data, error } = await supabase.rpc("reveal_game_answers", {
                p_room_id: roomId,
                p_answer_key: answerKey
            });

            if (error || !Array.isArray(data) || data.length !== 2) return;

            await processRevealedAnswers(data, question);

        } catch (error) {
            console.warn("Both answers are not ready yet:", error);
        }
    }

    async function processRevealedAnswers(answers, question) {
        if (answerJudged || handlingResult) return;

        const first = answers.find(answer => Number(answer.player_number) === 1);
        const second = answers.find(answer => Number(answer.player_number) === 2);

        if (!first || !second) return;

        const firstAnswer = first.answer || {};
        const secondAnswer = second.answer || {};

        const matched =
            !firstAnswer.skipped &&
            !secondAnswer.skipped &&
            firstAnswer.value === secondAnswer.value;

        const result = {
            questionId: question.id,
            firstAnswer: firstAnswer,
            secondAnswer: secondAnswer,
            matched: matched,
            score: null,
            mistakes: null,
            correctAnswers: null
        };

        answerJudged = true;
        submitted = true;
        handlingResult = true;

        disableAnswerButtons();
        $("skipQuestion").disabled = true;

        try {
            if (playerNumber === 1) {
                await commitQuestionResult(result);
            } else {
                showPrivateReveal(result);

                setFeedback(
                    "Both answers are in. Waiting for the room creator to save the shared result.",
                    "♡"
                );
            }
        } finally {
            handlingResult = false;
        }
    }

    async function commitQuestionResult(result) {
        try {
            await loadRoomState();

            if (roomState.lastResult?.questionId === result.questionId) {
                displaySharedResult(roomState.lastResult);
                return;
            }

            if (result.matched) {
                roomState.score = Number(roomState.score || 0) + 10;
                roomState.correctAnswers =
                    Number(roomState.correctAnswers || 0) + 1;
            } else {
                roomState.mistakes = Number(roomState.mistakes || 0) + 1;
            }

            result.score = roomState.score;
            result.mistakes = roomState.mistakes;
            result.correctAnswers = roomState.correctAnswers;

            roomState.lastResult = result;

            await saveRoomState("question_completed");

            score = roomState.score;
            mistakes = roomState.mistakes;
            correctAnswers = roomState.correctAnswers;

            displaySharedResult(result);

        } catch (error) {
            console.error("Could not save question result:", error);

            setFeedback(
                "The answers were revealed, but the shared result could not be saved. Refresh and reconnect.",
                "!"
            );
        }
    }

    function showPrivateReveal(result) {
        $("answerFeedback").querySelectorAll(".secret-answer-reveal")
            .forEach(element => element.remove());

        const reveal = document.createElement("div");
        reveal.className = "secret-answer-reveal";

        const ownAnswer = playerNumber === 1
            ? result.firstAnswer
            : result.secondAnswer;

        const partnerAnswer = playerNumber === 1
            ? result.secondAnswer
            : result.firstAnswer;

        const ownLine = document.createElement("p");

        ownLine.textContent = "Your choice: " +
            (ownAnswer.skipped ? "Skipped" : ownAnswer.value);

        const partnerLine = document.createElement("p");

        partnerLine.textContent = "Your partner's choice: " +
            (partnerAnswer.skipped ? "Skipped" : partnerAnswer.value);

        reveal.append(ownLine, partnerLine);

        $("answerFeedback").appendChild(reveal);
    }

    function displaySharedResult(result) {
        if (!result || result.questionId !== questions[questionIndex]?.id) return;

        lastProcessedQuestion = result.questionId;
        answerJudged = true;
        submitted = true;

        score = Number(result.score ?? score);
        mistakes = Number(result.mistakes ?? mistakes);
        correctAnswers = Number(result.correctAnswers ?? correctAnswers);

        $("quizScore").textContent = score;
        $("answerFeedback").hidden = false;
        $("feedbackIcon").textContent = result.matched ? "♥" : "♡";

        $("feedbackText").textContent = result.matched
            ? "Perfect match! You both chose the same answer. +10 points!"
            : "Your answers were different. Keep learning about each other!";

        $("answerFeedback").querySelectorAll(".secret-answer-reveal")
            .forEach(element => element.remove());

        const reveal = document.createElement("div");
        reveal.className = "secret-answer-reveal";

        const firstLine = document.createElement("p");

        firstLine.textContent = "Simon/Player 1 chose: " +
            (result.firstAnswer.skipped ? "Skipped" : result.firstAnswer.value);

        const secondLine = document.createElement("p");

        secondLine.textContent = "Leslie/Player 2 chose: " +
            (result.secondAnswer.skipped ? "Skipped" : result.secondAnswer.value);

        const resultLine = document.createElement("strong");

        resultLine.textContent = result.matched
            ? "Your answers matched!"
            : "Your answers were different.";

        reveal.append(firstLine, secondLine, resultLine);

        $("answerFeedback").appendChild(reveal);

        disableAnswerButtons();
        $("skipQuestion").disabled = true;

        updateMistakes();

        if (mistakes > MAX_MISTAKES) {
            if (playerNumber === 1) failLevel();
            return;
        }

        $("nextQuestion").disabled = playerNumber !== 1;
        $("nextQuestion").textContent = playerNumber === 1
            ? questionIndex === QUESTIONS_PER_LEVEL - 1
                ? "Finish Level"
                : "Next Question →"
            : "Waiting for partner to continue";
    }

    async function nextQuestion() {
        if (
            playerNumber !== 1 ||
            !attemptActive ||
            !answerJudged ||
            busy
        ) return;

        busy = true;
        $("nextQuestion").disabled = true;

        try {
            await loadRoomState();

            if (!roomState.lastResult) {
                throw new Error("Both answers must be revealed first.");
            }

            roomState.questionIndex =
                Number(roomState.questionIndex || 0) + 1;

            roomState.lastResult = null;

            if (roomState.questionIndex >= QUESTIONS_PER_LEVEL) {
                await saveRoomState("level_completed");
                await completeLevel();
                return;
            }

            roomState.phase = "playing";

            await saveRoomState("question_started");

            questionIndex = roomState.questionIndex;
            score = roomState.score;
            mistakes = roomState.mistakes;
            correctAnswers = roomState.correctAnswers;

            lastProcessedQuestion = null;
            renderedQuestionKey = null;
            answerJudged = false;
            submitted = false;

            showQuestion();

        } catch (error) {
            console.error(error);

            setFeedback(
                error.message || "Could not move to the next question.",
                "!"
            );

            $("nextQuestion").disabled = false;

        } finally {
            busy = false;
        }
    }

    function updateMistakes() {
        $("mistakeCount").textContent = mistakes + " / 6";

        document.querySelectorAll(".mistake-heart").forEach((heart, index) => {
            heart.classList.toggle("used", index < Math.min(mistakes, 5));
        });

        const warning = $("mistakeWarning");

        if (warning) {
            warning.textContent = mistakes >= MAX_MISTAKES
                ? "One more mismatch or skip and this level restarts."
                : "Six mismatches or skips will restart this level.";
        }
    }

    async function failLevel() {
        if (!attemptActive || playerNumber !== 1) return;

        attemptActive = false;

        try {
            await loadRoomState();

            roomState.phase = "failed";
            roomState.lastResult = null;

            await saveRoomState("level_failed");

        } catch (error) {
            console.error(error);
        }

        showFailedScreen();
    }

    function showFailedScreen() {
        attemptActive = false;

        $("failedQuestionNumber").textContent = questionIndex + 1;
        $("failedMistakes").textContent = mistakes;
        $("failedScore").textContent = score;

        $("answerOptions").innerHTML = "";
        $("nextQuestion").disabled = true;

        showSection("levelFailed");
    }

    async function completeLevel() {
        if (!attemptActive || playerNumber !== 1) return;

        attemptActive = false;

        try {
            await loadRoomState();

            const sharedProgress = normaliseProgress(roomState.progress);

            if (!sharedProgress.completed[currentStage].includes(currentLevel)) {
                sharedProgress.completed[currentStage].push(currentLevel);

                sharedProgress.completed[currentStage].sort((a, b) => a - b);
            }

            if (currentLevel < 20) {
                sharedProgress.unlocked[currentStage] = Math.max(
                    sharedProgress.unlocked[currentStage],
                    currentLevel + 1
                );
            } else {
                unlockNextStage(sharedProgress);
            }

            progress = sharedProgress;
            roomState.progress = sharedProgress;
            roomState.phase = "level_completed";
            roomState.lastResult = null;

            await saveRoomState("level_completed");

            updateProgressDisplays();
            showCompletionScreen();

        } catch (error) {
            console.error("Level completion failed:", error);

            alert("Your level could not be saved. Please reconnect and try again.");
        }
    }

    function showCompletionScreen() {
        attemptActive = false;

        const percentage = Math.round(
            correctAnswers / QUESTIONS_PER_LEVEL * 100
        );

        if (currentLevel === 20) {
            if (currentStage === "ultimate") {
                showSection("allCompleted");
                return;
            }

            const next = STAGE_ORDER[STAGE_ORDER.indexOf(currentStage) + 1];

            $("stageResultHeading").textContent =
                STAGES[currentStage].name + " completed!";

            $("stageResultMessage").textContent =
                "All twenty levels completed. " +
                STAGES[next].name + " is now unlocked.";

            $("stageFinalScore").textContent = "20 / 20";

            $("nextStage").textContent =
                "Continue to " + STAGES[next].name + " →";

            showSection("stageResults");

            return;
        }

        $("resultHeading").textContent = "Level " + currentLevel + " completed!";

        $("resultMessage").textContent =
            "You completed all fifty questions together.";

        $("finalScore").textContent = score;
        $("correctAnswers").textContent = correctAnswers;
        $("totalAnswers").textContent = QUESTIONS_PER_LEVEL;
        $("scorePercentage").textContent = percentage + "%";

        $("completionQuote").textContent =
            percentage + "% matching score! Level " +
            (currentLevel + 1) + " is now unlocked.";

        $("nextLevel").textContent =
            "Continue to Level " + (currentLevel + 1) + " →";

        showSection("quizResults");
    }

    function unlockNextStage(target = progress) {
        const index = STAGE_ORDER.indexOf(currentStage);

        if (index < STAGE_ORDER.length - 1) {
            const nextStage = STAGE_ORDER[index + 1];

            target.unlocked[nextStage] = Math.max(
                target.unlocked[nextStage],
                1
            );
        }
    }

    async function continueNextLevel() {
        if (playerNumber !== 1 || currentLevel >= 20) return;

        try {
            await loadRoomState();

            const nextLevel = currentLevel + 1;

            roomState.stage = currentStage;
            roomState.level = nextLevel;
            roomState.questions = generateQuestions(currentStage, nextLevel);
            roomState.questionIndex = 0;
            roomState.score = 0;
            roomState.mistakes = 0;
            roomState.correctAnswers = 0;
            roomState.lastResult = null;
            roomState.phase = "ready";
            roomState.attemptId = createAttemptId();

            currentLevel = nextLevel;

            await saveRoomState("question_started");

            progress = normaliseProgress(roomState.progress);

            openSetup(nextLevel);

            setRoomMessage(
                "The next level is ready. Both partners should open it from their own devices."
            );

        } catch (error) {
            console.error(error);

            alert("Could not prepare the next level: " + error.message);
        }
    }

    async function continueNextStage() {
        if (playerNumber !== 1) return;

        const index = STAGE_ORDER.indexOf(currentStage);

        if (index >= STAGE_ORDER.length - 1) return;

        const next = STAGE_ORDER[index + 1];

        if (!progress.unlocked[next]) return;

        try {
            await loadRoomState();

            currentStage = next;
            currentLevel = 1;

            roomState.stage = next;
            roomState.level = 1;
            roomState.questions = generateQuestions(next, 1);
            roomState.questionIndex = 0;
            roomState.score = 0;
            roomState.mistakes = 0;
            roomState.correctAnswers = 0;
            roomState.lastResult = null;
            roomState.phase = "ready";
            roomState.consent = {};
            roomState.attemptId = createAttemptId();

            await saveRoomState("question_started");

            openSetup(1);

        } catch (error) {
            console.error(error);

            alert("Could not open the next stage: " + error.message);
        }
    }

    async function retryLevel() {
        if (playerNumber !== 1) return;

        try {
            await loadRoomState();

            roomState.questions = generateQuestions(currentStage, currentLevel);
            roomState.questionIndex = 0;
            roomState.score = 0;
            roomState.mistakes = 0;
            roomState.correctAnswers = 0;
            roomState.lastResult = null;
            roomState.phase = "ready";
            roomState.attemptId = createAttemptId();

            await saveRoomState("question_started");

            score = 0;
            mistakes = 0;
            correctAnswers = 0;
            questionIndex = 0;

            openSetup(currentLevel);

        } catch (error) {
            console.error(error);

            alert("Could not restart the level: " + error.message);
        }
    }

    function returnToLevelList() {
        attemptActive = false;
        openStage(currentStage);
    }

    /* Leaving the screen does not delete or reset the saved game. */
    async function quitLevel() {
        if (!confirm(
            "Leave the current game screen? Your saved progress will remain available when you return."
        )) {
            return;
        }

        attemptActive = false;
        openStage(currentStage);
    }

    function resetChallenge() {
        alert(
            "Shared progress reset will be added through a secure reset action. Your current progress has not been changed."
        );
    }

    /* =====================================================
       AUTOMATIC ROOM RECOVERY AFTER LOGIN
    ===================================================== */

    async function resumeUnfinishedRoom() {
        try {
            setConnectionStatus("Checking for your unfinished game...");

            const { data: rooms, error } = await supabase
                .from("game_rooms")
                .select("id, couple_id, game_type, status, state, created_by, created_at, updated_at")
                .eq("couple_id", coupleId)
                .eq("game_type", GAME_TYPE)
                .in("status", ["waiting", "active"])
                .order("updated_at", { ascending: false })
                .limit(20);

            if (error) throw error;

            if (!rooms || rooms.length === 0) {
                setConnectionStatus(
                    "No unfinished Love Quiz found. You can create a new room."
                );

                return false;
            }

            let selectedRoom = null;
            let selectedPlayerNumber = null;
            let selectedPlayers = [];

            // First, look for a room this account already belongs to.
            for (const candidate of rooms) {
                const state = candidate.state || {};

                if (
                    state.game !== GAME_TYPE ||
                    state.phase === "cancelled"
                ) {
                    continue;
                }

                const { data: players, error: playersError } = await supabase
                    .from("game_players")
                    .select("user_id, player_number")
                    .eq("room_id", candidate.id)
                    .order("player_number");

                if (playersError) throw playersError;

                const ownPlayer = (players || []).find(
                    player => player.user_id === currentUser.id
                );

                if (ownPlayer) {
                    selectedRoom = candidate;
                    selectedPlayerNumber = Number(ownPlayer.player_number);
                    selectedPlayers = players || [];
                    break;
                }
            }

            // If this account has not joined yet, find the partner's
            // waiting room and join it automatically.
            if (!selectedRoom) {
                for (const candidate of rooms) {
                    const state = candidate.state || {};

                    if (
                        state.game !== GAME_TYPE ||
                        state.phase === "completed" ||
                        state.phase === "cancelled" ||
                        candidate.status !== "waiting" ||
                        candidate.created_by === currentUser.id
                    ) {
                        continue;
                    }

                    const { data: players, error: playersError } = await supabase
                        .from("game_players")
                        .select("user_id, player_number")
                        .eq("room_id", candidate.id)
                        .order("player_number");

                    if (playersError) throw playersError;

                    if (!players || players.length !== 1) continue;

                    const { data: joinedNumber, error: joinError } =
                        await supabase.rpc("join_game_room", {
                            p_room_id: candidate.id
                        });

                    if (joinError) {
                        console.warn(
                            "Could not automatically join this room:",
                            joinError.message
                        );

                        continue;
                    }

                    selectedRoom = candidate;
                    selectedPlayerNumber = Number(joinedNumber);

                    selectedPlayers = [
                        ...players,
                        {
                            user_id: currentUser.id,
                            player_number: selectedPlayerNumber
                        }
                    ];

                    break;
                }
            }

            if (!selectedRoom) {
                setConnectionStatus(
                    "No unfinished room was found for this account. You can create a new game."
                );

                return false;
            }

            roomId = selectedRoom.id;
            playerNumber = selectedPlayerNumber;

            // Fetch the latest room state, not the older search result.
            await loadRoomState();

            if (!roomState || roomState.game !== GAME_TYPE) {
                throw new Error("The saved Love Quiz room could not be restored.");
            }

            await loadRoomPlayers();

            currentStage = roomState.stage || "love";
            currentLevel = Number(roomState.level || 1);

            progress = normaliseProgress(roomState.progress);

            questions = Array.isArray(roomState.questions)
                ? roomState.questions
                : [];

            questionIndex = Number(roomState.questionIndex || 0);
            score = Number(roomState.score || 0);
            mistakes = Number(roomState.mistakes || 0);
            correctAnswers = Number(roomState.correctAnswers || 0);

            submitted = false;
            answerJudged = false;
            renderedQuestionKey = null;
            lastProcessedQuestion = null;
            restoringSubmission = false;

            subscribeToRoom();
            showRoomId(roomId);

            setRoomMessage(
                "Your previous game has been recovered. You are back in the same room."
            );

            setConnectionStatus(
                "Reconnected as Player " + playerNumber +
                ". Restoring your saved progress."
            );

            updateProgressDisplays();

            switch (roomState.phase) {
                case "playing":
                    enterSharedGame();
                    break;

                case "failed":
                    attemptActive = false;
                    showFailedScreen();
                    break;

                case "level_completed":
                    attemptActive = false;
                    showCompletionScreen();
                    break;

                case "ready":
                    attemptActive = false;
                    openSetup(currentLevel);
                    break;

                case "completed":
                    attemptActive = false;
                    showSection("allCompleted");
                    break;

                default:
                    attemptActive = false;
                    openSetup(currentLevel);
                    break;
            }

            console.log("Love Quiz resumed successfully:", {
                roomId,
                playerNumber,
                stage: currentStage,
                level: currentLevel,
                question: questionIndex + 1,
                phase: roomState.phase,
                players: selectedPlayers.length
            });

            return true;

        } catch (error) {
            console.error("Love Quiz resume failed:", error);

            setConnectionStatus(
                "Could not restore your previous game: " + error.message
            );

            return false;
        }
    }

    function bindEvents() {
        document.querySelectorAll("[data-select-stage]").forEach(button => {
            button.addEventListener("click", () => {
                openStage(button.dataset.selectStage);
            });
        });

        $("backToStages").addEventListener("click", openStages);

        $("backToLevels").addEventListener("click", () => {
            openStage(currentStage);
        });

        $("startQuiz").addEventListener("click", startLevel);
        $("nextQuestion").addEventListener("click", nextQuestion);
        $("skipQuestion").addEventListener("click", skipQuestion);
        $("quitQuiz").addEventListener("click", quitLevel);

        $("retryLevel").addEventListener("click", retryLevel);
        $("returnToLevels").addEventListener("click", returnToLevelList);

        $("completionBackToLevels").addEventListener(
            "click",
            () => openStage(currentStage)
        );

        $("nextLevel").addEventListener("click", continueNextLevel);
        $("stageBackToStages").addEventListener("click", openStages);
        $("nextStage").addEventListener("click", continueNextStage);
        $("replayChallenge").addEventListener("click", resetChallenge);
    }

    async function initialize() {
        if (!window.everUsAuthReady) {
            throw new Error("EverUs authentication guard is not ready.");
        }

        await window.everUsAuthReady;

        currentUser = window.everUsCurrentUser;
        membership = window.everUsMembership;
        coupleId = window.everUsCoupleId;

        if (!currentUser || !coupleId || !membership) {
            console.error("Love Quiz: Couple authentication is unavailable.");
            return;
        }

        ensureRoomControls();
        addMissingStageCards();
        bindEvents();

        updateProgressDisplays();
        openStages();

        console.log("EverUs Love Quiz connected to Supabase.");
        console.log("Authenticated player:", membership.display_name);
        console.log("Couple ID:", coupleId);

        // Automatically recover the existing room instead of creating
        // a new game or resetting the player's progress.
        const resumed = await resumeUnfinishedRoom();

        if (!resumed) {
            console.log("No unfinished Love Quiz room to resume.");
        }
    }

    initialize().catch(error => {
        console.error("Love Quiz initialization failed:", error);
    });

})();
