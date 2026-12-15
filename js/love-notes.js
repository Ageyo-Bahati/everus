
/* ==========================================================
   EVERUS — LOVE LETTERS
   500 letters dedicated to OUR LOVE
   From Simon to Leslie
   Shared Supabase saved letters
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

    const el = {
        reminderDate: $("#reminderDate"),
        reminderText: $("#dailyReminderText"),
        refreshReminder: $("#refreshReminder"),

        openLeslie: $("#openLeslieLetter"),
        saveLeslie: $("#saveLeslieLetter"),
        openUs: $("#openUsLetter"),
        saveUs: $("#saveUsLetter"),

        search: $("#letterSearch"),
        surprise: $("#generateLetterButton"),
        filters: $("#letterCategoryFilters"),
        grid: $("#letterCollectionGrid"),
        count: $("#letterCount"),
        status: $("#letterCollectionStatus"),
        loadMore: $("#loadMoreLetters"),

        savedGrid: $("#savedLettersGrid"),
        savedEmpty: $("#savedLettersEmpty"),

        modal: $("#letterReaderModal"),
        backdrop: $("#letterReaderBackdrop"),
        close: $("#closeLetterReader"),
        title: $("#letterReaderTitle"),
        label: $("#letterReaderLabel"),
        date: $("#letterReaderDate"),
        body: $("#letterReaderBody"),
        signature: $("#letterReaderSignature"),
        saveReader: $("#saveReaderLetter"),
        finish: $("#finishReadingLetter"),
        readerAuthor: $("#readerAuthor"),
        readerRecipient: $("#readerRecipient")
    };

    const categories = {
        love: "Love & affection",
        encouragement: "Encouragement",
        patience: "Patience",
        communication: "Communication",
        trust: "Trust",
        growth: "Growing together"
    };

    const reminders = [
        "Leslie, you are loved, appreciated and treasured. Never forget that.",
        "Our love is not only about beautiful moments. It is also about choosing each other through ordinary days.",
        "I hope you always feel appreciated, respected and safe in the love we are building.",
        "You are my favourite person to think about, even when we are both busy.",
        "Every day gives me another reason to be grateful that our paths crossed.",
        "I look forward to the little memories and big dreams that still belong to our story.",
        "My love for you should be visible in my patience, actions, honesty and consistency.",
        "You deserve to be loved gently, intentionally and wholeheartedly.",
        "I am excited about the woman you are and the beautiful future we can keep building.",
        "No ordinary day is ordinary when it gives me another chance to love you."
    ];

    const signature = "Simon";

    const letterIdentity = {
        label: "DEDICATED TO OUR LOVE",
        author: "Your beloved hubby",
        recipient: "My beloved lovely favorite wife-to-be, Leslie"
    };

    /* ------------------------------------------------------
       FEATURED LETTERS
       ------------------------------------------------------ */

    const featured = {
        leslie: {
            id: "featured-leslie",
            title: "To My Beloved Leslie",
            category: "love",
            ...letterIdentity,
            date: new Date().toISOString(),
            body: `My beloved lovely favorite wife-to-be, Leslie,

Sometimes I wish I could gather every beautiful feeling in my heart and put it into words so you could understand just how much you mean to me.

You are not simply someone I love. You are someone I want to keep discovering, understanding, appreciating and choosing. I want to know the little things that make you smile, the dreams you are afraid to say out loud, the memories that shaped you and the things that make you feel truly loved.

I do not want our story to be built on words alone. I want my actions to remind you that you matter. I want to be patient with you, honest with you, supportive of your dreams and intentional about the future we are creating.

I imagine a future filled with laughter, meaningful conversations, shared adventures, quiet evenings and countless little moments that become our favourite memories.

I know that no relationship is perfect. We will keep learning, growing and understanding each other. What matters to me is that we never stop making room for kindness, respect, forgiveness and genuine affection.

If I could write you a letter every day, I would still struggle to explain everything you mean to me.

You are my favourite part of this beautiful story, Leslie. I am grateful for you, proud to love you and excited about everything that is still ahead of us.

Dedicated to our love,

Simon`
        },

        us: {
            id: "featured-us",
            title: "The Beautiful Story of Our Love",
            category: "growth",
            ...letterIdentity,
            date: new Date().toISOString(),
            body: `To our beautiful love,

This is our story. Not a story that needs to look perfect to the outside world, but one that we can be proud of because of the love, effort and intention we put into it.

I want us to have a relationship where we can laugh freely, speak honestly, dream without fear and find comfort in knowing that we have someone who genuinely cares.

I want to celebrate your victories as if they were my own. I want to encourage you when life becomes difficult and remind you that your dreams deserve space to grow.

I want us to create traditions that belong only to us. Little jokes, special dates, favourite places, unexpected surprises, late conversations and memories that we will smile about years from now.

When we disagree, I hope we remember that understanding matters more than winning. When life gets busy, I hope we remember to make time for each other. When we grow, I hope we keep growing together without ever losing the things that make us individually special.

I dream of a future where we can look back and appreciate how far we have come. A future where the love we talk about today is reflected in the home, memories and life we build tomorrow.

Leslie, I want to keep choosing you. Not only in the exciting moments, but also in the quiet, ordinary moments that make up most of life.

Our love deserves patience, honesty, laughter, respect and consistent effort.

Here is to our story, our dreams and the beautiful life still waiting for us.

Dedicated to our love,

Simon`
        }
    };

    /* ------------------------------------------------------
       500-LETTER LIBRARY
       ------------------------------------------------------ */

    const themes = [
        {
            category: "love",
            title: "The Little Things I Adore About You",
            opening: "My beautiful Leslie, I find myself appreciating the little things about you more than I can explain.",
            reflection: "It is the small details that stay with me: the way you express yourself, the things that make you laugh, your thoughts, your personality and all the qualities that make you wonderfully different.",
            promise: "I never want familiarity to make me careless about appreciating you. I want to keep noticing you, listening to you and finding new reasons to make you feel special."
        },
        {
            category: "encouragement",
            title: "A Reminder of How Amazing You Are",
            opening: "My lovely wife-to-be, I hope you never forget how much potential and beauty you carry within you.",
            reflection: "There may be days when your confidence feels small or your plans seem far away, but one difficult day cannot define your entire journey.",
            promise: "I want to encourage you without putting pressure on you. Your dreams matter, your happiness matters and your journey deserves patience."
        },
        {
            category: "patience",
            title: "I Will Keep Learning Your Heart",
            opening: "My darling Leslie, loving you means accepting that there will always be something new to understand about your heart.",
            reflection: "People change, dreams develop and feelings become clearer with time. I never want to assume that I know everything about you simply because we have shared beautiful moments.",
            promise: "I want to keep asking, listening and learning. I want to give you room to express yourself and make sure you never feel that your emotions are a burden."
        },
        {
            category: "communication",
            title: "Let Us Always Talk About Everything",
            opening: "My love, I hope we never lose the courage to talk openly about the things that matter to us.",
            reflection: "I want us to share our excitement, worries, expectations, disappointments and dreams. Honest conversations can bring clarity even when the subject is difficult.",
            promise: "I will keep working on listening before responding, explaining myself with kindness and making room for your perspective."
        },
        {
            category: "trust",
            title: "My Promise to Be Consistent",
            opening: "Leslie, I want you to experience a love that is dependable, not simply beautiful in words.",
            reflection: "Trust is built through the little decisions we make repeatedly. It grows through honesty, reliability, respect and the courage to take responsibility.",
            promise: "I want my actions to match what I tell you. I want to communicate clearly, respect your boundaries and protect the trust we continue building."
        },
        {
            category: "growth",
            title: "Dreaming About Our Future",
            opening: "My favourite girl, thinking about the future gives me so many reasons to smile because I imagine the memories we have yet to create.",
            reflection: "There are dreams to pursue, places to discover, experiences to share and milestones we have not reached yet.",
            promise: "I want us to encourage each other's ambitions while creating dreams that belong to both of us. I want to celebrate every step forward, no matter how small."
        },
        {
            category: "love",
            title: "You Make Ordinary Days Special",
            opening: "My Leslie, one of the sweetest things about loving you is how even ordinary moments can become meaningful.",
            reflection: "A simple conversation, a thoughtful message or remembering something we shared can turn an ordinary day into a memory worth keeping.",
            promise: "I want to keep making time for these moments. I do not want to wait for birthdays, anniversaries or special occasions before reminding you that you are loved."
        },
        {
            category: "encouragement",
            title: "I Believe in the Woman You Are Becoming",
            opening: "My beloved Leslie, I hope you continue believing in yourself even when the road ahead feels uncertain.",
            reflection: "You do not need to have every answer today. You are allowed to learn, make mistakes, change your plans and begin again.",
            promise: "I want to stand beside you as you pursue the things that make you happy and fulfilled. I want to celebrate your progress and remind you of your strength."
        },
        {
            category: "patience",
            title: "Even on Our Difficult Days",
            opening: "My love, I know that not every day will be easy, but I hope we always remember the value of treating each other gently.",
            reflection: "Sometimes emotions make it difficult to find the right words. Sometimes we misunderstand each other. Those moments are opportunities to slow down and understand rather than to hurt one another.",
            promise: "I want us to approach difficult moments with patience, humility and the willingness to make things right."
        },
        {
            category: "communication",
            title: "Your Voice Will Always Matter",
            opening: "My favourite person, I never want you to feel that your thoughts have no place in our relationship.",
            reflection: "Your perspective matters because you are an important part of this story. Your feelings deserve to be heard, even when we see a situation differently.",
            promise: "I want to create a space where we can both speak honestly, ask questions and find understanding without fear of being dismissed."
        },
        {
            category: "trust",
            title: "The Love I Want Us to Protect",
            opening: "My lovely Leslie, what we are building is precious to me, and I want us to treat it with care.",
            reflection: "A relationship becomes stronger when both people are intentional about honesty, boundaries, loyalty and consideration.",
            promise: "I want us to protect our connection through choices that show respect, even when nobody else is watching."
        },
        {
            category: "growth",
            title: "Growing Side by Side",
            opening: "My darling, I love the thought of us becoming wiser, stronger and happier as we move through life together.",
            reflection: "We will experience new seasons, learn new things and discover different parts of ourselves. Growth should give us more reasons to appreciate each other.",
            promise: "I want to support your individual journey while continuing to build something meaningful that we can both call ours."
        },
        {
            category: "love",
            title: "My Favourite Thought at the End of the Day",
            opening: "Leslie, when the day becomes quiet, I often find myself thinking about the beautiful place you hold in my heart.",
            reflection: "I think about the things we have shared and the conversations that made me smile. I think about the future and the memories that are still waiting for us.",
            promise: "I want to keep giving you reasons to smile and to make sure that the love I have for you is felt in the little details of everyday life."
        },
        {
            category: "encouragement",
            title: "Rest When You Need To, My Love",
            opening: "My sweet Leslie, I hope you remember that you do not have to be strong every single moment.",
            reflection: "Rest is not failure, taking a break is not giving up and asking for support does not make you less capable.",
            promise: "I want to be someone who encourages you to care for yourself, celebrate your progress and give yourself the kindness you so freely deserve."
        },
        {
            category: "patience",
            title: "There Is No Race Between Us",
            opening: "My love, I do not want us to rush through life comparing our journey with anyone else's.",
            reflection: "Every relationship has its own timing, lessons and experiences. What matters is that we keep making thoughtful choices and remain honest about what we want.",
            promise: "I want us to enjoy where we are while working patiently towards where we hope to be."
        },
        {
            category: "trust",
            title: "You Deserve Honesty",
            opening: "My beautiful Leslie, honesty is one of the gifts I want to keep bringing into our relationship.",
            reflection: "I believe that genuine closeness grows when two people can be truthful without using honesty as an excuse to be unkind.",
            promise: "I want to speak openly, keep my commitments and take responsibility whenever my actions fall short."
        },
        {
            category: "growth",
            title: "A Thousand Memories Waiting for Us",
            opening: "My wife-to-be, I smile when I imagine all the experiences we have not shared yet.",
            reflection: "There are places we have not visited, meals we have not tried, photographs we have not taken and conversations we have not had.",
            promise: "I want us to keep making memories intentionally, finding happiness in adventures and in the simplest moments."
        },
        {
            category: "love",
            title: "If I Could Give You One Thing",
            opening: "My Leslie, if I could give you one gift through the way I love you, it would be the confidence that you are genuinely valued.",
            reflection: "I want you to feel appreciated for more than what you do. I want you to know that your personality, dreams, feelings and individuality matter.",
            promise: "I want to keep showing you affection in ways that make you feel seen, respected and loved."
        },
        {
            category: "communication",
            title: "The Beauty of Listening to You",
            opening: "My darling Leslie, I hope I never become too busy to listen to the things you want to share with me.",
            reflection: "Sometimes the most loving thing a person can do is give another person their full attention without rushing to fix everything.",
            promise: "I want to listen with curiosity, remember the details and show you that what matters to you matters to me."
        },
        {
            category: "growth",
            title: "The Life We Can Build Together",
            opening: "My beloved, I do not only dream about beautiful moments. I dream about the life and partnership we can create through everyday effort.",
            reflection: "A meaningful future is built through shared decisions, financial responsibility, understanding, patience and the willingness to keep working as a team.",
            promise: "I want us to plan together, celebrate together and face challenges with the knowledge that we are on the same side."
        }
    ];

    const details = [
        "I love the thought of discovering another reason to appreciate you every time we share a new experience.",
        "I hope you know that you never need to pretend to be someone else to deserve my affection.",
        "I want to remember the details you share with me because the things that matter to you deserve my attention.",
        "I am excited about the simple routines we can create and the traditions that will become part of our story.",
        "I want to celebrate your independence and support the ambitions that make you excited about life.",
        "I hope we never become too busy to ask each other how the day really went.",
        "I want us to laugh often, forgive thoughtfully and never underestimate the importance of a sincere apology.",
        "I appreciate that there is always another side of you to discover and another story for us to share.",
        "I want to make sure our love gives both of us room to feel secure, respected and free to grow.",
        "I hope our home and our relationship will always be places where kindness and understanding have room to live.",
        "I want to remember that affection is not only expressed through grand surprises but also through small thoughtful actions.",
        "I look forward to celebrating milestones with you and appreciating the little victories along the way.",
        "I want to be curious about your changing dreams instead of assuming that the things you want today will always be the same.",
        "I hope we continue finding joy in each other's company, even when there is nothing special planned.",
        "I want to keep learning how to love you in ways that you can genuinely feel and appreciate."
    ];

    const extraThoughts = [
        "I imagine us looking back at these days one day and smiling at how much we have learned and how many beautiful experiences we have collected.",
        "I want our relationship to be a partnership where neither of us has to compete for attention, understanding or appreciation.",
        "Even when we are apart, I want us to find thoughtful ways to remain connected and remind each other that distance does not erase affection.",
        "I hope we never allow temporary frustration to make us forget the bigger picture of the life and love we are working towards.",
        "There will be new responsibilities and unexpected challenges, but I want us to approach them with teamwork rather than blame.",
        "I want to keep making you feel included in my thoughts, plans and dreams because you are an important part of the future I imagine.",
        "Our memories do not need to be expensive or extraordinary. Sometimes the most precious ones are made from time, attention and laughter.",
        "I want to learn what makes you feel appreciated rather than assuming that what makes me feel loved will always be the same for you.",
        "I hope we keep choosing experiences that help us understand each other and create stories that belong only to us.",
        "I want us to remember that a healthy love should encourage both people to become more confident, fulfilled and happy."
    ];

    const endings = [
        "I am grateful that I get to call you my favourite person in this beautiful journey.",
        "May we keep making memories that remind us why our story is worth nurturing.",
        "I look forward to every new chapter we have the opportunity to write together.",
        "You will always deserve kindness, attention, respect and a love that is intentional.",
        "I cannot wait to discover more of life with you, one beautiful moment at a time.",
        "I hope you carry this reminder with you: you are deeply appreciated and wonderfully loved.",
        "Let us keep building something honest, peaceful, joyful and strong.",
        "My heart is excited about the future we are creating, and I am thankful to have you in this story.",
        "I choose to keep learning, growing and showing up for the love we share.",
        "Whatever season comes next, I hope we meet it with patience, understanding and affection."
    ];

    const titles = [
        "A Love That Keeps Growing",
        "My Favourite Kind of Happiness",
        "The Woman I Am Grateful For",
        "A Future Full of Beautiful Moments",
        "You Are My Sweetest Thought",
        "A Promise to Keep Choosing You",
        "Our Little World",
        "The Beauty of Having You",
        "My Heart Has Room for You",
        "A Love Worth Nurturing",
        "The Memories We Have Yet to Make",
        "A Thousand Reasons to Appreciate You",
        "To the Woman I Adore",
        "My Partner in Every Season",
        "The Joy of Loving You",
        "A Letter From Your Future Husband",
        "The Home We Dream About",
        "My Favourite Chapter",
        "Always Making Room for Us",
        "A Love Written With Intention"
    ];

    const letters = [];

    function makeLetter(index) {
        const theme = themes[index % themes.length];
        const detail = details[Math.floor(index / themes.length) % details.length];

        const extra = extraThoughts[
            Math.floor(index / (themes.length * details.length)) % extraThoughts.length
        ];

        const ending = endings[
            Math.floor(index / (themes.length * details.length * extraThoughts.length)) % endings.length
        ];

        const title = titles[index % titles.length];
        const number = String(index + 1).padStart(3, "0");

        const body = [
            theme.opening,
            theme.reflection + " " + detail,
            theme.promise + " " + extra,
            ending,
            "With all my love, always."
        ].join("\n\n");

        return {
            id: String(index + 1).padStart(3, "0"),
            title: `${title} — ${number}`,
            category: theme.category,
            ...letterIdentity,
            excerpt: theme.opening,
            date: new Date().toISOString(),
            body
        };
    }

    for (let i = 0; i < 500; i++) {
        letters.push(makeLetter(i));
    }

    /* ------------------------------------------------------
       SHARED SUPABASE STORAGE
       ------------------------------------------------------ */

    let savedLetters = [];
    let supabase = null;
    let coupleId = null;
    let currentUserId = null;
    let savedLettersReady = false;
    let savedLettersChannel = null;

    let activeCategory = "all";
    let searchTerm = "";
    let visibleCount = 12;
    let currentLetter = null;
    let previousFocus = null;
    let reminderOffset = 0;

    async function loadSaved() {
        if (!supabase || !coupleId) return;

        const { data, error } = await supabase
            .from("love_letter_saves")
            .select("*")
            .eq("couple_id", coupleId)
            .order("created_at", { ascending: true });

        if (error) {
            console.error("EverUs saved letters load error:", error);

            if (el.savedEmpty) {
                el.savedEmpty.hidden = false;
                el.savedEmpty.textContent =
                    "Saved letters could not be loaded. Please refresh the page.";
            }

            return;
        }

        savedLetters = (data || []).map(row => ({
            id: row.letter_id,
            title: row.title,
            category: row.category,
            label: row.label || "DEDICATED TO OUR LOVE",
            author: row.author || "Your beloved hubby",
            recipient: row.recipient ||
                "My beloved lovely favorite wife-to-be, Leslie",
            date: row.letter_date || row.created_at,
            excerpt: row.excerpt || "",
            body: row.body || ""
        }));

        savedLettersReady = true;

        renderSaved();
        renderCollection();
        updateFeaturedButtons();

        if (currentLetter && el.saveReader) {
            el.saveReader.textContent = isSaved(currentLetter.id)
                ? "Remove from saved ♡"
                : "Save this letter ♡";
        }
    }

    function startSavedLettersRealtime() {
        if (!supabase || !coupleId || savedLettersChannel) return;

        savedLettersChannel = supabase
            .channel(`everus-love-letter-saves-${coupleId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "love_letter_saves",
                    filter: `couple_id=eq.${coupleId}`
                },
                () => loadSaved()
            )
            .subscribe();
    }

    /* ------------------------------------------------------
       HELPERS
       ------------------------------------------------------ */

    function formatDate(value) {
        const date = new Date(value || Date.now());

        if (Number.isNaN(date.getTime())) return "Date unavailable";

        return date.toLocaleDateString("en-KE", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function getLetter(id) {
        return letters.find(letter => letter.id === id) ||
            Object.values(featured).find(letter => letter.id === id) ||
            savedLetters.find(letter => letter.id === id);
    }

    function isSaved(id) {
        return savedLetters.some(letter => letter.id === String(id));
    }

    function normaliseLetter(letter) {
        return {
            ...letter,
            id: String(letter.id),
            label: letter.label || "DEDICATED TO OUR LOVE",
            author: letter.author || "Your beloved hubby",
            recipient: letter.recipient ||
                "My beloved lovely favorite wife-to-be, Leslie"
        };
    }

    /* ------------------------------------------------------
       READER
       ------------------------------------------------------ */

    function openLetter(letter) {
        if (!letter || !el.modal) return;

        letter = normaliseLetter(letter);

        currentLetter = letter;
        previousFocus = document.activeElement;

        if (el.title) {
            el.title.textContent = letter.title || "A Letter for Our Love";
        }

        if (el.label) {
            el.label.textContent = "DEDICATED TO OUR LOVE";
        }

        if (el.readerAuthor) {
            el.readerAuthor.textContent = "From your beloved hubby";
        }

        if (el.readerRecipient) {
            el.readerRecipient.textContent =
                "To my beloved lovely favorite wife-to-be, Leslie";
        }

        if (el.date) {
            el.date.textContent = formatDate(letter.date);
        }

        if (el.body) {
            el.body.replaceChildren();

            String(letter.body || "").split(/\n/).forEach(paragraph => {
                const p = document.createElement("p");
                p.textContent = paragraph || "\u00A0";
                el.body.appendChild(p);
            });
        }

        if (el.signature) {
            el.signature.textContent = "With all my love, Simon";
        }

        if (el.saveReader) {
            el.saveReader.textContent = isSaved(letter.id)
                ? "Remove from saved ♡"
                : "Save this letter ♡";
        }

        el.modal.hidden = false;
        el.modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

        el.close?.focus();
    }

    function closeLetter() {
        if (!el.modal || el.modal.hidden) return;

        el.modal.hidden = true;
        el.modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";

        if (previousFocus && typeof previousFocus.focus === "function") {
            previousFocus.focus();
        }

        currentLetter = null;
    }

    /* ------------------------------------------------------
       SHARED SAVED LETTERS
       ------------------------------------------------------ */

    async function toggleSaved(letter) {
        if (!letter) return;

        if (!savedLettersReady || !supabase || !coupleId || !currentUserId) {
            console.warn("EverUs shared saved letters are still connecting.");
            return;
        }

        const wasSaved = isSaved(letter.id);

        if (wasSaved) {
            const { error } = await supabase
                .from("love_letter_saves")
                .delete()
                .eq("couple_id", coupleId)
                .eq("letter_id", String(letter.id));

            if (error) {
                console.error("Could not remove shared saved letter:", error);
                return;
            }
        } else {
            const saved = normaliseLetter(letter);

            const { error } = await supabase
                .from("love_letter_saves")
                .insert({
                    couple_id: coupleId,
                    letter_id: String(saved.id),
                    title: saved.title || "A Letter for Our Love",
                    category: saved.category || "love",
                    label: saved.label || "DEDICATED TO OUR LOVE",
                    author: saved.author || "Your beloved hubby",
                    recipient: saved.recipient ||
                        "My beloved lovely favorite wife-to-be, Leslie",
                    letter_date: saved.date || new Date().toISOString(),
                    excerpt: saved.excerpt || "",
                    body: saved.body || "",
                    saved_by: currentUserId
                });

            if (error && error.code !== "23505") {
                console.error("Could not save shared letter:", error);
                return;
            }
        }

        await loadSaved();
    }

    function updateFeaturedButtons() {
        if (el.saveLeslie) {
            el.saveLeslie.textContent = isSaved(featured.leslie.id) ? "♥" : "♡";
        }

        if (el.saveUs) {
            el.saveUs.textContent = isSaved(featured.us.id) ? "♥" : "♡";
        }
    }

    function renderSaved() {
        if (!el.savedGrid) return;

        el.savedGrid.replaceChildren();

        if (el.savedEmpty) {
            el.savedEmpty.hidden = savedLetters.length > 0;
        }

        savedLetters.forEach(originalLetter => {
            const letter = normaliseLetter(originalLetter);

            const card = document.createElement("article");
            card.className = "letter-card saved-letter-card";

            const category = document.createElement("span");
            category.className = "letter-card-category";
            category.textContent = categories[letter.category] || "Our Love";

            const heading = document.createElement("h3");
            heading.textContent = letter.title || "A Letter for Our Love";

            const author = document.createElement("p");
            author.textContent = "From your beloved hubby to Leslie";

            const footer = document.createElement("div");
            footer.className = "letter-card-footer";

            const read = document.createElement("button");
            read.type = "button";
            read.className = "text-button";
            read.textContent = "Read letter";
            read.addEventListener("click", () => openLetter(letter));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "icon-button";
            remove.textContent = "Remove";
            remove.addEventListener("click", () => toggleSaved(letter));

            footer.append(read, remove);
            card.append(category, heading, author, footer);
            el.savedGrid.appendChild(card);
        });
    }

    /* ------------------------------------------------------
       LETTER COLLECTION
       ------------------------------------------------------ */

    function filteredLetters() {
        return letters.filter(letter => {
            const categoryMatch =
                activeCategory === "all" || letter.category === activeCategory;

            const searchable = [
                letter.title,
                letter.excerpt,
                letter.body,
                categories[letter.category],
                "our love simon leslie beloved hubby wife to be"
            ].join(" ").toLowerCase();

            return categoryMatch && searchable.includes(searchTerm);
        });
    }

    function createCollectionCard(letter) {
        const card = document.createElement("article");
        card.className = "letter-card collection-letter-card";
        card.dataset.letter = letter.id;

        const top = document.createElement("div");
        top.className = "letter-card-top";

        const category = document.createElement("span");
        category.className = "letter-card-category";
        category.textContent = categories[letter.category];

        const icon = document.createElement("span");
        icon.className = "letter-card-icon";
        icon.textContent = "♡";

        top.append(category, icon);

        const title = document.createElement("h3");
        title.textContent = letter.title;

        const excerpt = document.createElement("p");
        excerpt.textContent = letter.excerpt;

        const meta = document.createElement("p");
        meta.className = "letter-card-author";
        meta.textContent = "DEDICATED TO OUR LOVE · FROM SIMON TO LESLIE";

        const footer = document.createElement("div");
        footer.className = "letter-card-footer";

        const read = document.createElement("button");
        read.type = "button";
        read.className = "text-button";
        read.textContent = "Read letter →";
        read.addEventListener("click", () => openLetter(letter));

        const save = document.createElement("button");
        save.type = "button";
        save.className = "icon-button";
        save.textContent = isSaved(letter.id) ? "♥" : "♡";

        save.setAttribute(
            "aria-label",
            isSaved(letter.id) ? "Remove saved letter" : "Save letter"
        );

        save.addEventListener("click", () => toggleSaved(letter));

        footer.append(read, save);
        card.append(top, title, excerpt, meta, footer);

        return card;
    }

    function renderCollection() {
        if (!el.grid) return;

        const filtered = filteredLetters();
        const visible = filtered.slice(0, visibleCount);

        el.grid.replaceChildren();

        visible.forEach(letter => {
            el.grid.appendChild(createCollectionCard(letter));
        });

        if (el.count) {
            el.count.textContent = filtered.length.toLocaleString();
        }

        if (el.status) {
            el.status.textContent = filtered.length
                ? `Showing ${visible.length} of ${filtered.length} letters`
                : "No letters found. Try another search or category.";
        }

        if (el.loadMore) {
            el.loadMore.hidden = visible.length >= filtered.length;
        }
    }

    function setCategory(category) {
        activeCategory = category;
        visibleCount = 12;

        $$(".category-filter", el.filters || document).forEach(button => {
            const active = button.dataset.category === category;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        renderCollection();
    }

    /* ------------------------------------------------------
       DAILY REMINDER
       ------------------------------------------------------ */

    function showReminder(next = false) {
        if (!el.reminderText) return;

        const now = new Date();

        const day = Math.floor(Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        ) / 86400000);

        if (next) {
            reminderOffset = (reminderOffset + 1) % reminders.length;
        } else {
            reminderOffset = 0;
        }

        const index = (day + reminderOffset) % reminders.length;

        el.reminderText.textContent = reminders[index];

        if (el.reminderDate) {
            el.reminderDate.textContent = formatDate(now);
        }
    }

    /* ------------------------------------------------------
       EVENTS
       ------------------------------------------------------ */

    el.search?.addEventListener("input", event => {
        searchTerm = event.target.value.trim().toLowerCase();
        visibleCount = 12;
        renderCollection();
    });

    el.filters?.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (button) setCategory(button.dataset.category);
    });

    el.loadMore?.addEventListener("click", () => {
        visibleCount += 12;
        renderCollection();
    });

    el.surprise?.addEventListener("click", () => {
        const available = filteredLetters();

        if (!available.length) {
            if (el.status) {
                el.status.textContent = "No letters available for this search.";
            }
            return;
        }

        openLetter(
            available[Math.floor(Math.random() * available.length)]
        );
    });

    el.refreshReminder?.addEventListener("click", () => showReminder(true));

    el.openLeslie?.addEventListener("click", () => {
        openLetter(featured.leslie);
    });

    el.openUs?.addEventListener("click", () => {
        openLetter(featured.us);
    });

    el.saveLeslie?.addEventListener("click", () => {
        toggleSaved(featured.leslie);
    });

    el.saveUs?.addEventListener("click", () => {
        toggleSaved(featured.us);
    });

    el.saveReader?.addEventListener("click", () => {
        if (currentLetter) toggleSaved(currentLetter);
    });

    el.close?.addEventListener("click", closeLetter);
    el.finish?.addEventListener("click", closeLetter);
    el.backdrop?.addEventListener("click", closeLetter);

    el.grid?.addEventListener("click", event => {
        const button = event.target.closest("[data-open-letter]");
        if (!button) return;

        const letter = getLetter(button.dataset.openLetter);
        if (letter) openLetter(letter);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeLetter();

        if (event.key === "Tab" && el.modal && !el.modal.hidden) {
            const focusable = $$(
                'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
                el.modal
            ).filter(item => !item.hidden);

            if (!focusable.length) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    /* ------------------------------------------------------
       INITIALISE — WAIT FOR EVERUS AUTHENTICATION
       ------------------------------------------------------ */

    async function initialiseLoveLetters() {
        showReminder();
        renderCollection();

        try {
            if (!window.everUsAuthReady) {
                throw new Error("EverUs authentication guard is not available.");
            }

            const authenticated = await window.everUsAuthReady;

            if (!authenticated) {
                throw new Error("EverUs authentication could not be confirmed.");
            }

            supabase = window.everUsSupabase;
            coupleId = window.everUsCoupleId;
            currentUserId = window.everUsCurrentUser?.id || null;

            if (!supabase || !coupleId || !currentUserId) {
                throw new Error("EverUs couple membership details are unavailable.");
            }

            await loadSaved();
            startSavedLettersRealtime();

            console.info(
                "EverUs Love Letters connected to the shared couple space."
            );

        } catch (error) {
            console.error("EverUs Love Letters connection error:", error);

            if (el.savedEmpty) {
                el.savedEmpty.hidden = false;
                el.savedEmpty.textContent =
                    "Saved letters are temporarily unavailable. Please refresh after signing in.";
            }
        }
    }

    initialiseLoveLetters();
});
