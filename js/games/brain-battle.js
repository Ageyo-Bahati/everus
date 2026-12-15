
(() => {
    "use strict";

    /* =========================================================
       EVERUS — BRAIN BATTLE
       Solo Practice + Supabase Multiplayer
       ========================================================= */

    const GAME_TYPE = "brain-battle";
    const POLL_INTERVAL = 2500;
    const POINTS_CORRECT = 10;
    const STREAK_BONUS = 5;

    const $ = id => document.getElementById(id);

    const ui = {
        setup: $("brainSetup"),
        coupleMode: $("brainCoupleMode"),
        computerMode: $("brainComputerMode"),
        category: $("brainCategory"),
        difficulty: $("brainDifficulty"),
        rounds: $("brainRounds"),
        start: $("brainStart"),
        setupFeedback: $("brainSetupFeedback"),

        game: $("brainGame"),
        gameModeLabel: $("brainGameModeLabel"),
        exit: $("brainExit"),

        simonCard: $("brainSimonCard"),
        simonScore: $("brainSimonScore"),
        leslieCard: $("brainLeslieCard"),
        leslieScore: $("brainLeslieScore"),
        turnIndicator: $("brainTurnIndicator"),
        turnText: $("brainTurnText"),

        roundLabel: $("brainRoundLabel"),
        progressText: $("brainProgressText"),
        progressFill: $("brainProgressFill"),
        questionNumber: $("brainQuestionNumber"),
        questionDifficulty: $("brainQuestionDifficulty"),
        gameCategory: $("brainGameCategory"),
        question: $("brainQuestion"),
        options: $("brainOptions"),

        answerFeedback: $("brainAnswerFeedback"),
        feedbackTitle: $("brainFeedbackTitle"),
        feedbackMessage: $("brainFeedbackMessage"),
        next: $("brainNext"),
        questionHint: $("brainQuestionHint"),
        gameMessage: $("brainGameMessage"),

        results: $("brainResults"),
        resultTitle: $("brainResultTitle"),
        resultMessage: $("brainResultMessage"),
        winnerDisplay: $("brainWinnerDisplay"),
        winnerName: $("brainWinnerName"),
        winnerDescription: $("brainWinnerDescription"),
        finalSimonScore: $("brainFinalSimonScore"),
        finalLeslieScore: $("brainFinalLeslieScore"),
        playAgain: $("brainPlayAgain"),
        returnHome: $("brainReturnHome"),

        exitModal: $("brainExitModal"),
        exitBackdrop: $("brainExitModalBackdrop"),
        cancelExit: $("brainCancelExit"),
        confirmExit: $("brainConfirmExit"),

        onlineSection: $("brainOnlineSection"),
        createRoom: $("brainCreateRoom"),
        joinRoom: $("brainJoinRoom"),
        joinCode: $("brainJoinCode"),
        onlineMessage: $("brainOnlineMessage"),
        waitingRoom: $("brainWaitingRoom"),
        onlineStart: $("brainOnlineStart")
    };

    const CATEGORIES = {
        logic: "Logic",
        numerical: "Numerical",
        patterns: "Patterns",
        verbal: "Verbal",
        spatial: "Spatial",
        memory: "Memory",
        psychology: "Psychology",
        science: "Science",
        general: "General Knowledge"
    };

    const DIFFICULTIES = ["easy", "medium", "hard"];

    /* =========================================================
       QUESTION BANK
       10 questions in each of the 9 categories.
       ========================================================= */

    const QUESTION_BANK = {
        logic: [
            ["All roses are flowers. Some flowers fade quickly. Can we conclude that all roses fade quickly?", ["Yes", "No", "Only red roses", "Not enough information"], 3, "The statements do not establish that roses are among the flowers that fade quickly."],
            ["A is taller than B. B is taller than C. Who is shortest?", ["A", "B", "C", "Cannot tell"], 2, "The order is A, then B, then C."],
            ["If every ZOR is a MIP and every MIP is a TAV, what must be true?", ["Every TAV is a ZOR", "Every ZOR is a TAV", "No ZOR is a TAV", "Some MIPs are not TAVs"], 1, "The relationship is transitive."],
            ["A statement is true only when both conditions are true. What is this logical operation?", ["OR", "NOT", "AND", "XOR"], 2, "AND requires both conditions to be true."],
            ["You pass the person in second place in a race. What position are you now in?", ["First", "Second", "Third", "Fourth"], 1, "You take the second-place position."],
            ["If today is Wednesday, what day will it be in 10 days?", ["Friday", "Saturday", "Sunday", "Monday"], 1, "Ten days after Wednesday is Saturday."],
            ["A farmer has 17 sheep. All but 9 run away. How many remain?", ["8", "9", "17", "None"], 1, "All but 9 means 9 remain."],
            ["Which conclusion follows: Some artists are writers. All writers are readers.", ["All artists are readers", "Some artists are readers", "No artists read", "All readers are artists"], 1, "The artists who are writers are also readers."],
            ["If a code changes CAT to DBU, how is DOG written?", ["EPH", "CNG", "EOG", "FPH"], 0, "Each letter moves forward one place."],
            ["A clock shows 3:00. What is the angle between its hands?", ["45°", "60°", "90°", "180°"], 2, "At 3:00 the hands form a right angle."]
        ],

        numerical: [
            ["What is 15% of 200?", ["15", "20", "30", "35"], 2, "0.15 × 200 = 30."],
            ["What is the next number: 2, 4, 8, 16, ...?", ["18", "24", "30", "32"], 3, "Each number doubles."],
            ["A price of 800 is reduced by 25%. What is the new price?", ["500", "550", "600", "650"], 2, "25% of 800 is 200; 800 − 200 = 600."],
            ["What is the average of 6, 8 and 10?", ["7", "8", "9", "10"], 1, "Their sum is 24; divided by 3 gives 8."],
            ["If 5 notebooks cost 250, how much do 8 cost at the same rate?", ["350", "375", "400", "450"], 2, "Each costs 50, so 8 cost 400."],
            ["What is 3 squared plus 4 squared?", ["12", "20", "25", "49"], 2, "9 + 16 = 25."],
            ["What is 7 × 8?", ["48", "54", "56", "64"], 2, "Seven multiplied by eight is 56."],
            ["A journey takes 2.5 hours. How many minutes is that?", ["120", "135", "150", "180"], 2, "2.5 × 60 = 150 minutes."],
            ["What is the ratio 12:18 in its simplest form?", ["2:3", "3:2", "4:5", "6:9"], 0, "Divide both sides by 6."],
            ["What is the square root of 144?", ["10", "11", "12", "14"], 2, "12 × 12 = 144."]
        ],

        patterns: [
            ["Which comes next: A, C, E, G, ...?", ["H", "I", "J", "K"], 1, "The pattern skips one letter each time."],
            ["Which number completes the pattern: 1, 4, 9, 16, ...?", ["20", "24", "25", "36"], 2, "These are square numbers: 1², 2², 3², 4², 5²."],
            ["What comes next: 3, 6, 12, 24, ...?", ["30", "36", "42", "48"], 3, "Each number doubles."],
            ["Find the missing number: 2, 5, 10, 17, 26, ...?", ["35", "36", "37", "39"], 2, "The differences are 3, 5, 7, 9, then 11."],
            ["Which shape has the most sides?", ["Pentagon", "Hexagon", "Octagon", "Triangle"], 2, "An octagon has eight sides."],
            ["What comes next: Z, X, V, T, ...?", ["R", "S", "Q", "P"], 0, "The sequence moves backwards by two letters."],
            ["Which number is the odd one out: 4, 9, 16, 20, 25?", ["4", "9", "20", "25"], 2, "The others are perfect squares."],
            ["What comes next: 1, 1, 2, 3, 5, 8, ...?", ["11", "12", "13", "15"], 2, "Each number is the sum of the previous two."],
            ["Complete the sequence: 100, 90, 81, 73, ...?", ["64", "65", "66", "67"], 2, "Subtract 10, 9, 8, then 7."],
            ["Which letter is next: B, D, G, K, ...?", ["N", "O", "P", "Q"], 2, "The jumps increase by one: +2, +3, +4, +5."]
        ],

        verbal: [
            ["Which word is closest in meaning to 'brief'?", ["Lengthy", "Short", "Complex", "Loud"], 1, "Brief means short in duration or length."],
            ["Choose the opposite of 'generous'.", ["Kind", "Selfish", "Helpful", "Patient"], 1, "Selfish is the opposite of generous."],
            ["Which word is spelled correctly?", ["Accomodate", "Acommodate", "Accommodate", "Acomoddate"], 2, "Accommodate has two Cs and two Ms."],
            ["Which word does not belong?", ["Apple", "Mango", "Carrot", "Banana"], 2, "Carrot is a vegetable; the others are fruits."],
            ["What is the plural of 'criterion'?", ["Criterions", "Criteria", "Criterias", "Criterion"], 1, "Criteria is the plural form."],
            ["Which is a synonym for 'rapid'?", ["Slow", "Fast", "Quiet", "Careful"], 1, "Rapid means fast."],
            ["Complete the analogy: Bird is to nest as bee is to ...", ["Web", "Hive", "Den", "Stable"], 1, "Bees live in hives."],
            ["Which word is a noun?", ["Quickly", "Beautiful", "Happiness", "Run"], 2, "Happiness names a state or feeling."],
            ["Choose the correctly punctuated sentence.", ["Its raining.", "It's raining.", "Its' raining.", "Its raining?"], 1, "It's is the contraction of it is."],
            ["What does 'reluctant' mean?", ["Eager", "Unwilling", "Certain", "Excited"], 1, "Reluctant means hesitant or unwilling."]
        ],

        spatial: [
            ["How many faces does a cube have?", ["4", "6", "8", "12"], 1, "A cube has six square faces."],
            ["How many degrees are in a right angle?", ["45", "90", "180", "360"], 1, "A right angle measures 90 degrees."],
            ["How many vertices does a rectangular box have?", ["6", "8", "10", "12"], 1, "A cuboid has eight vertices."],
            ["Which shape has exactly one curved boundary and no corners?", ["Square", "Triangle", "Circle", "Pentagon"], 2, "A circle has one continuous curved boundary."],
            ["How many sides does a hexagon have?", ["5", "6", "7", "8"], 1, "A hexagon has six sides."],
            ["What is the sum of angles in a triangle?", ["90°", "180°", "270°", "360°"], 1, "The interior angles of a triangle total 180 degrees."],
            ["Which direction is opposite to northeast?", ["Northwest", "Southeast", "Southwest", "East"], 2, "Southwest is opposite northeast."],
            ["How many edges does a cube have?", ["6", "8", "10", "12"], 3, "A cube has twelve edges."],
            ["If you rotate a square by 90 degrees, what shape remains?", ["Rectangle only", "Triangle", "Square", "Circle"], 2, "A square looks the same after a quarter turn."],
            ["How many lines of symmetry does a square have?", ["2", "3", "4", "6"], 2, "A square has four lines of symmetry."]
        ],

        memory: [
            ["Remember this order: red, blue, green. Which colour was second?", ["Red", "Blue", "Green", "Yellow"], 1, "Blue was in the second position."],
            ["A list contains 4, 7, 2, 9. What was the last number?", ["4", "7", "2", "9"], 3, "The last number was 9."],
            ["Remember: Monday, Thursday, Saturday. Which day was between the other two?", ["Monday", "Thursday", "Saturday", "Tuesday"], 1, "Thursday was in the middle."],
            ["A key, a book and a cup were placed on a table. Which item was mentioned first?", ["Cup", "Book", "Key", "Plate"], 2, "The key was mentioned first."],
            ["Remember the number 5826. Which digit came immediately after 8?", ["2", "5", "6", "8"], 0, "The sequence is 5, 8, 2, 6."],
            ["A sequence is cat, dog, bird, fish. Which animal came third?", ["Dog", "Bird", "Fish", "Cat"], 1, "Bird was third."],
            ["Remember: 12, 24, 36, 48. Which number came first?", ["24", "36", "12", "48"], 2, "12 was first."],
            ["Three objects are described: silver ring, blue bag, green shoe. What colour was the bag?", ["Silver", "Blue", "Green", "Black"], 1, "The bag was blue."],
            ["Remember: 3, 1, 4, 1, 5. Which number appeared twice?", ["3", "4", "1", "5"], 2, "The number 1 appears twice."],
            ["A person visited Nairobi, Kisumu and Mombasa in that order. Which city was visited last?", ["Nairobi", "Kisumu", "Mombasa", "Eldoret"], 2, "Mombasa was last."]
        ],

        psychology: [
            ["What is active listening?", ["Waiting to speak", "Giving full attention to the speaker", "Changing the subject", "Ignoring pauses"], 1, "Active listening involves focused attention and understanding."],
            ["Which is an example of empathy?", ["Judging someone", "Understanding another person's feelings", "Avoiding everyone", "Giving orders"], 1, "Empathy means understanding another person's perspective and feelings."],
            ["What is a habit?", ["A repeated behaviour", "A single accident", "A random thought", "A physical object"], 0, "A habit is a behaviour repeated regularly."],
            ["What does self-awareness involve?", ["Knowing your own thoughts and feelings", "Controlling other people", "Avoiding feedback", "Ignoring emotions"], 0, "Self-awareness is understanding your own internal states."],
            ["Which response is most constructive during disagreement?", ["Insulting", "Listening and explaining calmly", "Shouting", "Walking away without explanation"], 1, "Calm communication supports constructive disagreement."],
            ["What is a common purpose of setting goals?", ["Creating direction", "Avoiding responsibility", "Removing all challenges", "Predicting everything"], 0, "Goals provide direction and a way to measure progress."],
            ["Which is an example of intrinsic motivation?", ["Working only for a prize", "Learning because you enjoy it", "Working only for praise", "Acting under threat"], 1, "Intrinsic motivation comes from internal interest or satisfaction."],
            ["What does resilience generally mean?", ["Never feeling stress", "Recovering after difficulties", "Avoiding every challenge", "Always winning"], 1, "Resilience is the ability to adapt and recover from setbacks."],
            ["Which behaviour helps build trust?", ["Keeping promises", "Hiding important facts", "Breaking commitments", "Blaming others"], 0, "Reliability and honesty help build trust."],
            ["What is a healthy way to manage stress?", ["Ignoring it forever", "Using relaxation and problem-solving", "Taking it out on others", "Avoiding sleep"], 1, "Healthy coping includes relaxation and practical problem-solving."]
        ],

        science: [
            ["Which planet is known as the Red Planet?", ["Venus", "Mars", "Jupiter", "Mercury"], 1, "Iron-rich dust gives Mars its reddish appearance."],
            ["What gas do plants absorb during photosynthesis?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], 2, "Plants use carbon dioxide during photosynthesis."],
            ["What is the chemical formula for water?", ["CO2", "H2O", "O2", "NaCl"], 1, "Water contains two hydrogen atoms and one oxygen atom."],
            ["Which organ pumps blood around the human body?", ["Lungs", "Brain", "Heart", "Kidney"], 2, "The heart pumps blood through the circulatory system."],
            ["What force pulls objects toward Earth?", ["Magnetism", "Gravity", "Friction", "Electricity"], 1, "Gravity attracts objects with mass."],
            ["At sea level, water boils at approximately what temperature?", ["50°C", "75°C", "100°C", "150°C"], 2, "Water boils at approximately 100°C at standard atmospheric pressure."],
            ["Which part of a plant usually absorbs water from soil?", ["Flower", "Root", "Fruit", "Leaf"], 1, "Roots absorb water and minerals."],
            ["What is the centre of an atom called?", ["Electron", "Nucleus", "Molecule", "Cell"], 1, "The nucleus contains protons and neutrons."],
            ["Which vitamin can the human body produce with sunlight exposure?", ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"], 3, "Sunlight helps the skin produce vitamin D."],
            ["What is the largest organ of the human body?", ["Heart", "Skin", "Liver", "Lung"], 1, "The skin is the body's largest organ."]
        ],

        general: [
            ["What is the capital city of Kenya?", ["Nairobi", "Kisumu", "Mombasa", "Nakuru"], 0, "Nairobi is the capital of Kenya."],
            ["Which is the largest ocean on Earth?", ["Atlantic", "Indian", "Arctic", "Pacific"], 3, "The Pacific Ocean is the largest."],
            ["How many days are in a leap year?", ["364", "365", "366", "367"], 2, "A leap year has 366 days."],
            ["Which continent is Kenya located in?", ["Asia", "Africa", "Europe", "South America"], 1, "Kenya is in East Africa."],
            ["Which language is widely used as a national language in Kenya alongside English?", ["French", "Kiswahili", "Arabic", "Portuguese"], 1, "Kiswahili is a national language of Kenya."],
            ["Which instrument measures temperature?", ["Barometer", "Thermometer", "Compass", "Ruler"], 1, "A thermometer measures temperature."],
            ["How many colours are traditionally named in a rainbow?", ["5", "6", "7", "8"], 2, "The traditional list contains seven colours."],
            ["Which country is famous for the ancient pyramids of Giza?", ["Egypt", "Greece", "India", "Mexico"], 0, "The pyramids of Giza are in Egypt."],
            ["Which is the largest mammal?", ["Elephant", "Blue whale", "Giraffe", "Hippopotamus"], 1, "The blue whale is the largest mammal."],
            ["What is the currency of Japan?", ["Won", "Yuan", "Yen", "Baht"], 2, "Japan uses the yen."]
        ]
    };

    /* =========================================================
       APPLICATION STATE
       ========================================================= */

    let supabase = null;
    let currentUser = null;
    let coupleId = null;
    let memberNames = {};

    let room = null;
    let players = [];
    let roomState = null;
    let channel = null;
    let pollTimer = null;

    let busy = false;
    let onlineMode = false;
    let mySubmitted = false;
    let selectedAnswer = null;
    let activeMode = "solo";

    let solo = {
        questions: [],
        index: 0,
        score: 0,
        streak: 0,
        difficulty: "easy",
        category: "mixed",
        total: 10,
        answered: false
    };

    /* =========================================================
       BASIC HELPERS
       ========================================================= */

    function setText(element, value) {
        if (element) element.textContent = String(value ?? "");
    }

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(text, error = false) {
        setText(ui.onlineMessage, text);

        if (ui.onlineMessage) {
            ui.onlineMessage.classList.toggle("error", error);
            ui.onlineMessage.classList.toggle("success", !error);
        }
    }

    function setupMessage(text, error = false) {
        setText(ui.setupFeedback, text);

        if (ui.setupFeedback) {
            ui.setupFeedback.classList.toggle("error", error);
        }
    }

    function setBusy(value) {
        busy = value;

        [ui.createRoom, ui.joinRoom, ui.start, ui.onlineStart].forEach(button => {
            if (button) button.disabled = value;
        });

        if (!value && room && roomState?.phase === "waiting" && ui.onlineStart) {
            ui.onlineStart.disabled = !isHost() || players.length !== 2;
        }
    }

    function shuffle(items) {
        const copy = [...items];

        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }

        return copy;
    }

    function normalizeDifficulty(value) {
        return DIFFICULTIES.includes(value) ? value : "easy";
    }

    function difficultyFor(index, selected) {
        if (selected !== "mixed") return normalizeDifficulty(selected);
        return DIFFICULTIES[index % 3];
    }

    function questionPack(category, difficulty, count) {
        const keys = category === "mixed" || !QUESTION_BANK[category]
            ? Object.keys(QUESTION_BANK)
            : [category];

        const all = [];

        keys.forEach(key => {
            QUESTION_BANK[key].forEach(entry => {
                all.push({
                    question: entry[0],
                    options: entry[1],
                    correctIndex: entry[2],
                    explanation: entry[3],
                    category: key,
                    difficulty
                });
            });
        });

        const shuffled = shuffle(all);
        const result = [];

        for (let i = 0; i < count; i++) {
            const source = shuffled[i % shuffled.length];

            result.push({
                question: source.question,
                options: [...source.options],
                correctIndex: source.correctIndex,
                explanation: source.explanation,
                category: source.category,
                difficulty: difficultyFor(i, difficulty)
            });
        }

        return result;
    }

    function getOnlineQuestionPack(category, difficulty, count = 1) {
        const chosen = questionPack(category, difficulty, count)[0];

        return {
            publicQuestion: {
                question: chosen.question,
                category: CATEGORIES[chosen.category],
                difficulty: chosen.difficulty,
                options: chosen.options
            },
            correctIndex: chosen.correctIndex,
            explanation: chosen.explanation
        };
    }

    function getQuestionCount() {
        return Object.values(QUESTION_BANK)
            .reduce((sum, questions) => sum + questions.length, 0);
    }

    function populateCategories() {
        if (!ui.category) return;

        const current = ui.category.value;
        ui.category.replaceChildren();

        const options = [
            ["mixed", "All Categories"],
            ...Object.entries(CATEGORIES)
        ];

        options.forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            ui.category.appendChild(option);
        });

        ui.category.value = options.some(option => option[0] === current)
            ? current
            : "mixed";
    }

    function renderOptions(container, options, onChoose, disabled = false, selected = null, correct = null) {
        if (!container) return;

        container.replaceChildren();

        (options || []).forEach((option, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "brain-option";
            button.textContent = option;
            button.disabled = disabled;

            if (selected === index) button.classList.add("selected");
            if (correct === index) button.classList.add("correct");

            if (selected === index && correct !== null && selected !== correct) {
                button.classList.add("incorrect");
            }

            button.addEventListener("click", () => onChoose(index));
            container.appendChild(button);
        });
    }

    function showGame() {
        show(ui.setup, false);
        show(ui.results, false);
        show(ui.game, true);
    }

    function showSetup() {
        show(ui.game, false);
        show(ui.results, false);
        show(ui.setup, true);
    }

    function showResults() {
        show(ui.setup, false);
        show(ui.game, false);
        show(ui.results, true);
    }

    /* =========================================================
       PLAYER IDENTITY AND SCOREBOARD
       ========================================================= */

    function playerName(userId) {
        return memberNames[userId] || "Player";
    }

    function findNamedPlayer(name) {
        return players.find(player =>
            String(playerName(player.user_id)).trim().toLowerCase() === name.toLowerCase()
        );
    }

    function renderScoreboard(scores = {}) {
        if (!onlineMode) {
            setText(ui.simonScore, solo.score);
            setText(ui.leslieScore, 0);

            ui.simonCard?.classList.remove("active");
            ui.leslieCard?.classList.remove("active");
            return;
        }

        const simon = findNamedPlayer("Simon");
        const leslie = findNamedPlayer("Leslie");

        setText(ui.simonScore, simon ? Number(scores[simon.user_id] || 0) : 0);
        setText(ui.leslieScore, leslie ? Number(scores[leslie.user_id] || 0) : 0);

        ui.simonCard?.classList.remove("active");
        ui.leslieCard?.classList.remove("active");
    }

    /* =========================================================
       SOLO PRACTICE
       ========================================================= */

    function startSolo() {
        activeMode = "solo";
        onlineMode = false;

        room = null;
        roomState = null;
        players = [];

        mySubmitted = false;
        selectedAnswer = null;

        solo.category = ui.category?.value || "mixed";
        solo.difficulty = normalizeDifficulty(ui.difficulty?.value || "easy");
        solo.total = Math.max(1, Math.min(50, Number(ui.rounds?.value || 10)));

        solo.index = 0;
        solo.score = 0;
        solo.streak = 0;
        solo.answered = false;

        solo.questions = questionPack(
            solo.category,
            solo.difficulty,
            solo.total
        );

        show(ui.onlineSection, false);
        show(ui.waitingRoom, false);
        show(ui.results, false);

        setText(ui.gameModeLabel, "Solo Practice");
        setText(ui.gameMessage, "");

        show(ui.next, true);
        showGame();
        renderSoloQuestion();
    }

    function renderSoloQuestion() {
        const item = solo.questions[solo.index];

        if (!item) {
            finishSolo();
            return;
        }

        solo.answered = false;
        selectedAnswer = null;

        setText(ui.roundLabel, `Question ${solo.index + 1} of ${solo.total}`);
        setText(ui.progressText, `${solo.index + 1} / ${solo.total}`);

        if (ui.progressFill) {
            ui.progressFill.style.width =
                `${((solo.index + 1) / solo.total) * 100}%`;
        }

        setText(ui.questionNumber, `QUESTION ${solo.index + 1}`);
        setText(ui.questionDifficulty, item.difficulty.toUpperCase());
        setText(ui.gameCategory, CATEGORIES[item.category]);
        setText(ui.question, item.question);
        setText(ui.turnText, "Your turn");
        setText(ui.questionHint, "Choose the correct answer.");

        setText(ui.gameMessage, "");
        show(ui.answerFeedback, false);
        show(ui.next, true);

        if (ui.next) {
            ui.next.disabled = true;
            setText(
                ui.next,
                solo.index === solo.total - 1 ? "See Results" : "Next Question"
            );
        }

        renderOptions(ui.options, item.options, chooseSoloAnswer);
        renderScoreboard();
    }

    function chooseSoloAnswer(index) {
        if (solo.answered) return;

        const item = solo.questions[solo.index];
        if (!item) return;

        solo.answered = true;
        selectedAnswer = index;

        const correct = index === item.correctIndex;
        let earned = 0;

        if (correct) {
            solo.streak++;
            earned = POINTS_CORRECT + (solo.streak > 1 ? STREAK_BONUS : 0);
            solo.score += earned;
        } else {
            solo.streak = 0;
        }

        renderOptions(
            ui.options,
            item.options,
            () => {},
            true,
            index,
            item.correctIndex
        );

        setText(ui.feedbackTitle, correct ? "Correct answer!" : "Not quite!");

        setText(
            ui.feedbackMessage,
            `${item.explanation} ${
                correct
                    ? `You earned ${earned} points.`
                    : "No points this time."
            }`
        );

        setText(ui.turnText, correct ? "Well done!" : "Keep going!");
        setText(ui.questionHint, `Current streak: ${solo.streak}`);

        show(ui.answerFeedback, true);
        show(ui.next, true);

        if (ui.next) {
            ui.next.disabled = false;
            setText(
                ui.next,
                solo.index === solo.total - 1 ? "See Results" : "Next Question"
            );
        }

        renderScoreboard();
    }

    function finishSolo() {
        showResults();

        setText(ui.resultTitle, "Practice Complete");
        setText(
            ui.resultMessage,
            `You scored ${solo.score} points across ${solo.total} questions.`
        );

        setText(ui.finalSimonScore, solo.score);
        setText(ui.finalLeslieScore, "—");
        setText(ui.winnerName, "Practice complete");
        setText(ui.winnerDescription, "Keep challenging your mind!");

        show(ui.winnerDisplay, true);
    }

    /* =========================================================
       SUPABASE AUTHENTICATION AND DATABASE
       ========================================================= */

    async function getClient() {
        if (!window.everUsAuthReady) {
            throw new Error("The EverUs sign-in check is not ready. Refresh the page and try again.");
        }

        const ready = await window.everUsAuthReady;

        if (ready === false) {
            throw new Error("Please sign in before playing Brain Battle.");
        }

        supabase = window.everUsSupabase;

        if (!supabase) {
            throw new Error("Supabase has not loaded. Refresh the page and try again.");
        }

        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!data?.user) {
            throw new Error("Your session has expired. Please sign in again.");
        }

        currentUser = data.user;

        const { data: membership, error: membershipError } = await supabase
            .from("couple_members")
            .select("couple_id")
            .eq("user_id", currentUser.id)
            .single();

        if (membershipError) throw membershipError;

        coupleId = membership.couple_id;

        const { data: members, error: membersError } = await supabase
            .from("couple_members")
            .select("user_id,display_name")
            .eq("couple_id", coupleId);

        if (membersError) throw membersError;

        memberNames = {};

        (members || []).forEach(member => {
            memberNames[member.user_id] = member.display_name || "Player";
        });

        return currentUser;
    }

    function normalizeRpcData(data) {
        return Array.isArray(data) ? data[0] : data;
    }

    async function rpc(name, args) {
        const { data, error } = await supabase.rpc(name, args);

        if (error) throw error;

        return normalizeRpcData(data);
    }

    async function getRoom(roomId) {
        const { data, error } = await supabase
            .from("game_rooms")
            .select("*")
            .eq("id", roomId)
            .single();

        if (error) throw error;

        room = data;
        roomState = data.state || {};

        const { data: playerRows, error: playerError } = await supabase
            .from("game_players")
            .select("*")
            .eq("room_id", roomId)
            .order("player_number");

        if (playerError) throw playerError;

        players = playerRows || [];

        return room;
    }

    function getMyPlayer() {
        return players.find(player => player.user_id === currentUser?.id);
    }

    function isHost() {
        if (!currentUser || !room) return false;

        return (
            room.created_by === currentUser.id ||
            Number(getMyPlayer()?.player_number) === 1
        );
    }

    function getPartner() {
        return players.find(player => player.user_id !== currentUser?.id);
    }

    /* =========================================================
       ROOM WAITING SCREEN
       ========================================================= */

    function updateWaitingText(text) {
        if (!ui.waitingRoom) return;

        let paragraph = ui.waitingRoom.querySelector("p");

        if (!paragraph) {
            paragraph = document.createElement("p");
            ui.waitingRoom.insertBefore(paragraph, ui.waitingRoom.firstChild);
        }

        paragraph.textContent = text;
    }

    function renderWaitingRoom() {
        show(ui.setup, true);
        show(ui.game, false);
        show(ui.results, false);
        show(ui.waitingRoom, true);
        show(ui.onlineSection, true);
        show(ui.start, false);

        if (players.length < 2) {
            updateWaitingText(
                "Your room is ready. Share the invite code with your partner and wait for them to join."
            );

            if (ui.onlineStart) ui.onlineStart.disabled = true;
        } else {
            updateWaitingText(
                "Both players are connected. The room creator can start the game."
            );

            if (ui.onlineStart) {
                ui.onlineStart.disabled = !isHost() || busy;
            }
        }
    }

    /* =========================================================
       CREATE AND JOIN ONLINE ROOMS
       ========================================================= */

    async function createOnlineRoom() {
        if (busy) return;

        setBusy(true);

        try {
            await getClient();

            const result = await rpc("create_brain_battle_room", {});

            if (!result?.room_id) {
                throw new Error("Supabase did not return a room ID.");
            }

            activeMode = "online";
            onlineMode = true;

            await getRoom(result.room_id);

            const inviteCode = result.invite_code || "";

            if (ui.joinCode && inviteCode) {
                ui.joinCode.value = inviteCode;
            }

            message(
                inviteCode
                    ? `Room created. Share this code with your partner: ${inviteCode}`
                    : "Room created. Waiting for your partner."
            );

            await connectRealtime();
            renderWaitingRoom();

        } catch (error) {
            message(error.message || "Could not create the room.", true);
        } finally {
            setBusy(false);

            if (room) renderRoom();
        }
    }

    async function joinOnlineRoom() {
        if (busy) return;

        const code = ui.joinCode?.value?.trim().toUpperCase();

        if (!code) {
            message("Enter the room code first.", true);
            return;
        }

        setBusy(true);

        try {
            await getClient();

            const result = await rpc("join_brain_battle_room", {
                p_code: code
            });

            if (!result?.room_id) {
                throw new Error("The room code was not accepted.");
            }

            activeMode = "online";
            onlineMode = true;

            await getRoom(result.room_id);

            message("You joined the room. Waiting for the room creator to start.");

            await connectRealtime();
            renderWaitingRoom();

        } catch (error) {
            message(error.message || "Could not join the room.", true);
        } finally {
            setBusy(false);

            if (room) renderRoom();
        }
    }

    /* =========================================================
       RESUME AN EXISTING ROOM AFTER REFRESH OR LOGIN
       ========================================================= */

    async function recoverRoom() {
        await getClient();

        const { data: rooms, error } = await supabase
            .from("game_rooms")
            .select("*")
            .eq("couple_id", coupleId)
            .eq("game_type", GAME_TYPE)
            .in("status", ["waiting", "active"])
            .order("updated_at", { ascending: false })
            .limit(10);

        if (error) throw error;

        for (const candidate of rooms || []) {
            const { data: membershipRows, error: playerError } = await supabase
                .from("game_players")
                .select("*")
                .eq("room_id", candidate.id);

            if (playerError) throw playerError;

            const hasMe = (membershipRows || []).some(
                player => player.user_id === currentUser.id
            );

            if (hasMe) {
                await getRoom(candidate.id);

                activeMode = "online";
                onlineMode = true;

                await connectRealtime();
                renderRoom();

                return true;
            }
        }

        return false;
    }

    /* =========================================================
       REALTIME AND POLLING
       ========================================================= */

    async function refreshPlayers() {
        if (!room) return;

        const { data, error } = await supabase
            .from("game_players")
            .select("*")
            .eq("room_id", room.id)
            .order("player_number");

        if (error) throw error;

        players = data || [];
    }

    async function connectRealtime() {
        if (!room || !supabase) return;

        if (channel) {
            await supabase.removeChannel(channel);
            channel = null;
        }

        const roomId = room.id;

        channel = supabase
            .channel(`brain-battle-${roomId}`)
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "game_rooms",
                    filter: `id=eq.${roomId}`
                },
                async () => {
                    try {
                        await getRoom(roomId);
                        renderRoom();
                    } catch (error) {
                        console.error("Brain Battle room update:", error);
                    }
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_players",
                    filter: `room_id=eq.${roomId}`
                },
                async () => {
                    try {
                        await getRoom(roomId);
                        renderRoom();
                    } catch (error) {
                        console.error("Brain Battle player update:", error);
                    }
                }
            )
            .subscribe();

        if (pollTimer) clearInterval(pollTimer);

        pollTimer = setInterval(async () => {
            try {
                if (!room || room.id !== roomId) return;

                await getRoom(roomId);
                renderRoom();

            } catch (error) {
                console.error("Brain Battle refresh:", error);
            }
        }, POLL_INTERVAL);
    }

    /* =========================================================
       START ONLINE GAME
       ========================================================= */

    async function startOnlineGame() {
        if (busy || !room) return;

        if (!isHost()) {
            message("The room creator starts the game.", true);
            return;
        }

        if (players.length !== 2) {
            message("Both players must join before the game starts.", true);
            return;
        }

        setBusy(true);

        try {
            const category = ui.category?.value || "mixed";
            const difficulty = normalizeDifficulty(ui.difficulty?.value || "easy");
            const total = Math.max(
                1,
                Math.min(50, Number(ui.rounds?.value || 10))
            );

            const scores = {};
            const streaks = {};

            players.forEach(player => {
                scores[player.user_id] = 0;
                streaks[player.user_id] = 0;
            });

            const nextState = {
                ...roomState,
                phase: "waiting",
                category,
                difficulty,
                total_questions: total,
                question_index: 0,
                scores,
                streaks,
                current_question: null,
                revealed_answers: null,
                correct_index: null,
                explanation: null
            };

            await rpc("update_game_room_state", {
                p_room_id: room.id,
                p_state: nextState,
                p_event_type: "state_updated"
            });

            await getRoom(room.id);
            await publishQuestion(0);

        } catch (error) {
            message(error.message || "Could not start the game.", true);
        } finally {
            setBusy(false);

            if (room) renderRoom();
        }
    }

    /* =========================================================
       PUBLISH QUESTION
       ========================================================= */

    async function publishQuestion(index) {
        if (!room) {
            throw new Error("The game room could not be found. Please refresh.");
        }

        await getRoom(room.id);

        if (!isHost()) {
            throw new Error("Only the person who created this room can publish the next question.");
        }

        const category = roomState.category || "mixed";
        const difficulty = roomState.difficulty || "easy";

        const pack = getOnlineQuestionPack(
            category,
            difficultyFor(index, difficulty),
            1
        );

        const result = await rpc("publish_brain_battle_question", {
            p_room_id: room.id,
            p_question_index: index,
            p_public_question: pack.publicQuestion,
            p_correct_index: pack.correctIndex,
            p_explanation: pack.explanation
        });

        if (!result) {
            throw new Error("Supabase did not confirm that the question was published.");
        }

        await getRoom(room.id);

        mySubmitted = false;
        selectedAnswer = null;

        renderRoom();
    }

    /* =========================================================
       SUBMIT PRIVATE ONLINE ANSWER
       ========================================================= */

    async function submitOnlineAnswer(index) {
        if (busy || mySubmitted || !room) return;
        if (roomState.phase !== "answering") return;

        setBusy(true);
        selectedAnswer = index;

        try {
            const result = await rpc("submit_brain_battle_answer", {
                p_room_id: room.id,
                p_question_index: Number(roomState.question_index || 0),
                p_selected_index: index
            });

            mySubmitted = true;

            if (result?.phase === "waiting_for_partner") {
                message("Your answer is submitted. Waiting for your partner.");
            }

            await getRoom(room.id);
            renderRoom();

        } catch (error) {
            const errorText = String(error.message || "").toLowerCase();

            if (
                errorText.includes("duplicate") ||
                errorText.includes("unique") ||
                errorText.includes("already submitted")
            ) {
                mySubmitted = true;
                message("Your answer has already been submitted. Waiting for your partner.");
                renderRoom();
            } else {
                selectedAnswer = null;
                message(error.message || "Your answer could not be submitted.", true);
            }

        } finally {
            setBusy(false);
        }
    }

    /* =========================================================
       MOVE TO NEXT QUESTION OR FINISH
       ========================================================= */

    async function nextOnlineQuestion() {
        if (busy) return;

        if (!room) {
            message("The game room could not be found. Please refresh.", true);
            return;
        }

        setBusy(true);

        try {
            await getRoom(room.id);

            if (!isHost()) {
                throw new Error("Only the room creator can move to the next question.");
            }

            if (roomState.phase !== "review") {
                throw new Error(
                    `The next question is not ready yet. Current game phase: ${roomState.phase || "unknown"}.`
                );
            }

            const currentIndex = Number(roomState.question_index || 0);
            const total = Number(roomState.total_questions || 10);
            const nextIndex = currentIndex + 1;

            if (nextIndex >= total) {
                const completedState = {
                    ...roomState,
                    phase: "completed",
                    completed: true
                };

                await rpc("update_game_room_state", {
                    p_room_id: room.id,
                    p_state: completedState,
                    p_event_type: "game_completed"
                });

                await getRoom(room.id);
                renderRoom();

                message("Brain Battle completed successfully.");
                return;
            }

            await publishQuestion(nextIndex);

            message(`Question ${nextIndex + 1} is ready.`);

        } catch (error) {
            console.error("Brain Battle next-question error:", error);

            message(
                error.message || "Could not load the next question. Please try again.",
                true
            );

        } finally {
            setBusy(false);

            if (room) {
                renderRoom();
            }
        }
    }

    /* =========================================================
       ONLINE QUESTION DISPLAY
       ========================================================= */

    function renderOnlineQuestion() {
        const question = roomState.current_question;

        if (!question) {
            renderWaitingRoom();
            return;
        }

        showGame();
        setText(ui.gameModeLabel, "Online Couple Battle");

        const index = Number(roomState.question_index || 0);
        const total = Number(roomState.total_questions || 10);

        setText(ui.roundLabel, `Question ${index + 1} of ${total}`);
        setText(ui.progressText, `${index + 1} / ${total}`);

        if (ui.progressFill) {
            ui.progressFill.style.width =
                `${((index + 1) / total) * 100}%`;
        }

        setText(ui.questionNumber, `QUESTION ${index + 1}`);
        setText(ui.questionDifficulty, question.difficulty || "");
        setText(ui.gameCategory, question.category || "");
        setText(ui.question, question.question || "");

        renderScoreboard(roomState.scores || {});

        const partner = getPartner();
        const isReview = roomState.phase === "review";

        if (isReview) {
            /*
             * IMPORTANT:
             * Supabase returns revealed_answers as an object:
             * {
             *   user_id: {
             *     selected_index,
             *     correct,
             *     points
             *   }
             * }
             */
            const answers = roomState.revealed_answers || {};

            const myAnswer = answers[currentUser.id] || null;

            const partnerAnswer = partner
                ? answers[partner.user_id] || null
                : null;

            const correctIndex = Number(roomState.correct_index);

            const mySelectedIndex = myAnswer
                ? Number(myAnswer.selected_index)
                : null;

            const partnerSelectedIndex = partnerAnswer
                ? Number(partnerAnswer.selected_index)
                : null;

            const myCorrect = myAnswer?.correct === true ||
                (mySelectedIndex !== null && mySelectedIndex === correctIndex);

            const partnerCorrect = partnerAnswer?.correct === true ||
                (partnerSelectedIndex !== null && partnerSelectedIndex === correctIndex);

            const partnerName = partner
                ? playerName(partner.user_id)
                : "Your partner";

            const myName = playerName(currentUser.id);

            setText(ui.turnText, "Both answers revealed");
            setText(
                ui.questionHint,
                "You can now see both answers and the correct explanation."
            );

            renderOptions(
                ui.options,
                question.options || [],
                () => {},
                true,
                mySelectedIndex,
                correctIndex
            );

            setText(
                ui.feedbackTitle,
                myCorrect ? "You got it right!" : "The correct answer is revealed"
            );

            setText(
                ui.feedbackMessage,
                `${roomState.explanation || ""} Correct answer: ${
                    question.options?.[correctIndex] || "See the highlighted option."
                }`
            );

            const myAnswerText = mySelectedIndex !== null
                ? question.options?.[mySelectedIndex]
                : "No answer";

            const partnerAnswerText = partnerSelectedIndex !== null
                ? question.options?.[partnerSelectedIndex]
                : "No answer";

            setText(
                ui.gameMessage,
                `${myName}: ${myAnswerText} — ${myCorrect ? "Correct" : "Incorrect"} (${Number(myAnswer?.points || 0)} points). ${partnerName}: ${partnerAnswerText} — ${partnerCorrect ? "Correct" : "Incorrect"} (${Number(partnerAnswer?.points || 0)} points).`
            );

            show(ui.answerFeedback, true);
            show(ui.next, isHost());

            if (ui.next) {
                ui.next.disabled = !isHost() || busy;

                setText(
                    ui.next,
                    index + 1 >= total ? "Finish Game" : "Next Question"
                );
            }

            return;
        }

        show(ui.answerFeedback, false);
        show(ui.next, false);

        if (mySubmitted) {
            setText(ui.turnText, "Answer submitted");
            setText(
                ui.questionHint,
                "Your answer is private. Waiting for your partner to submit."
            );

            renderOptions(
                ui.options,
                question.options || [],
                () => {},
                true,
                selectedAnswer
            );

            return;
        }

        setText(ui.turnText, "Choose your answer");
        setText(
            ui.questionHint,
            "Your partner cannot see your choice until both of you have answered."
        );

        renderOptions(
            ui.options,
            question.options || [],
            submitOnlineAnswer
        );
    }

    /* =========================================================
       ONLINE RESULTS
       ========================================================= */

    function renderOnlineResults() {
        showResults();

        const scores = roomState.scores || {};

        const simon = findNamedPlayer("Simon");
        const leslie = findNamedPlayer("Leslie");

        const simonScore = simon
            ? Number(scores[simon.user_id] || 0)
            : 0;

        const leslieScore = leslie
            ? Number(scores[leslie.user_id] || 0)
            : 0;

        setText(ui.resultTitle, "Brain Battle Complete");
        setText(ui.finalSimonScore, simonScore);
        setText(ui.finalLeslieScore, leslieScore);

        if (simonScore > leslieScore) {
            setText(ui.winnerName, "Simon");
            setText(ui.winnerDescription, "wins this Brain Battle!");
        } else if (leslieScore > simonScore) {
            setText(ui.winnerName, "Leslie");
            setText(ui.winnerDescription, "wins this Brain Battle!");
        } else {
            setText(ui.winnerName, "It's a tie!");
            setText(
                ui.winnerDescription,
                "You both finished with the same score."
            );
        }

        show(ui.winnerDisplay, true);

        setText(
            ui.resultMessage,
            "Both players completed the same questions. Well played."
        );
    }

    /* =========================================================
       RENDER ROOM BASED ON SAVED SUPABASE STATE
       ========================================================= */

    function renderRoom() {
        if (!room || !roomState) return;

        if (roomState.phase === "completed" || roomState.completed) {
            renderOnlineResults();
            return;
        }

        if (
            players.length < 2 ||
            roomState.phase === "waiting" ||
            !roomState.current_question
        ) {
            renderWaitingRoom();
            return;
        }

        if (
            roomState.phase === "answering" ||
            roomState.phase === "review"
        ) {
            renderOnlineQuestion();
            return;
        }

        renderWaitingRoom();
    }

    /* =========================================================
       EXIT / CLEANUP
       ========================================================= */

    async function leaveRoomView() {
        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }

        if (channel && supabase) {
            await supabase.removeChannel(channel);
            channel = null;
        }

        room = null;
        roomState = null;
        players = [];
        mySubmitted = false;
        selectedAnswer = null;
        onlineMode = false;
        activeMode = "solo";

        show(ui.waitingRoom, false);
        show(ui.onlineSection, false);
        show(ui.start, true);

        showSetup();
    }

    function requestExit() {
        show(ui.exitModal, true);
    }

    function closeExit() {
        show(ui.exitModal, false);
    }

    /* =========================================================
       BUTTON EVENTS
       ========================================================= */

    function bindEvents() {
        ui.computerMode?.addEventListener("click", () => {
            activeMode = "solo";

            show(ui.onlineSection, false);
            show(ui.waitingRoom, false);
            show(ui.start, true);

            setupMessage(
                "Solo practice selected. Choose your category, difficulty and number of questions."
            );
        });

        ui.coupleMode?.addEventListener("click", () => {
            activeMode = "online";

            show(ui.onlineSection, true);
            show(ui.start, false);

            if (room) {
                renderRoom();
            } else {
                show(ui.waitingRoom, false);

                setupMessage(
                    "Create a room or join your partner using their invite code."
                );
            }
        });

        ui.start?.addEventListener("click", startSolo);

        ui.createRoom?.addEventListener("click", createOnlineRoom);
        ui.joinRoom?.addEventListener("click", joinOnlineRoom);
        ui.onlineStart?.addEventListener("click", startOnlineGame);

        ui.next?.addEventListener("click", () => {
            if (busy) return;

            if (onlineMode) {
                nextOnlineQuestion();
                return;
            }

            if (!solo.answered) return;

            solo.index++;

            if (solo.index >= solo.total) {
                finishSolo();
            } else {
                renderSoloQuestion();
            }
        });

        ui.playAgain?.addEventListener("click", async () => {
            if (onlineMode) {
                await leaveRoomView();

                show(ui.onlineSection, true);
                show(ui.start, false);

                return;
            }

            startSolo();
        });

        ui.returnHome?.addEventListener("click", async () => {
            await leaveRoomView();
        });

        ui.exit?.addEventListener("click", requestExit);
        ui.cancelExit?.addEventListener("click", closeExit);
        ui.exitBackdrop?.addEventListener("click", closeExit);

        ui.confirmExit?.addEventListener("click", async () => {
            closeExit();
            await leaveRoomView();
        });
    }

    /* =========================================================
       INITIALIZE
       ========================================================= */

    async function initialize() {
        populateCategories();
        bindEvents();

        show(ui.game, false);
        show(ui.results, false);
        show(ui.waitingRoom, false);
        show(ui.onlineSection, false);
        show(ui.next, false);

        if (ui.options) ui.options.replaceChildren();

        try {
            await getClient();

            const recovered = await recoverRoom();

            if (!recovered) {
                showSetup();
                show(ui.start, true);
                show(ui.onlineSection, false);
            }

        } catch (error) {
            console.error("Brain Battle initialization:", error);

            showSetup();

            setupMessage(
                error.message || "Sign in to play Brain Battle.",
                true
            );
        }
    }

    /* =========================================================
       PUBLIC QUESTION ENGINE
       ========================================================= */

    window.EverUsBrainBattle = Object.freeze({
        categories: CATEGORIES,
        difficulties: DIFFICULTIES,
        getOnlineQuestionPack,
        getQuestionCount
    });

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

})();
