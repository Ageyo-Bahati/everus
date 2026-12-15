
/* =========================================
   EVERUS — DASHBOARD FUNCTIONALITY
   Simon ❤️ Leslie
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  // Kenya uses East Africa Time (UTC+3).
  const KENYA_OFFSET_MS = 3 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;

  function getKenyaDateParts() {
    const kenyaNow = new Date(Date.now() + KENYA_OFFSET_MS);

    return {
      year: kenyaNow.getUTCFullYear(),
      month: kenyaNow.getUTCMonth(),
      day: kenyaNow.getUTCDate()
    };
  }

  function getKenyaDayNumber() {
    const { year, month, day } = getKenyaDateParts();

    return Math.floor(Date.UTC(year, month, day) / DAY_MS);
  }


  // =======================================
  // 1. RELATIONSHIP START DATE
  // 1 July 2026, 1:51 AM — Kenya time
  // =======================================

  const relationshipStart = new Date("2026-07-01T01:51:00+03:00");

  const daysTogetherElement = document.getElementById("daysTogether");
  const journeyMessageElement = document.getElementById("journeyMessage");
  const relationshipDateElement = document.getElementById("relationshipStartDate");

  function updateRelationshipCounter() {
    const difference = Date.now() - relationshipStart.getTime();

    if (difference < 0) {
      if (daysTogetherElement) {
        daysTogetherElement.textContent = "0";
      }

      if (journeyMessageElement) {
        journeyMessageElement.textContent =
          "Our beautiful journey is about to begin.";
      }

      return;
    }

    const days = Math.floor(difference / DAY_MS);

    if (daysTogetherElement) {
      daysTogetherElement.textContent = days.toLocaleString();
    }

    if (journeyMessageElement) {
      journeyMessageElement.textContent =
        `${days.toLocaleString()} days of love, laughter and choosing each other.`;
    }
  }

  updateRelationshipCounter();

  setInterval(updateRelationshipCounter, 60000);

  if (relationshipDateElement) {
    relationshipDateElement.textContent = "1 July 2026";
  }


  // =======================================
  // 2. TODAY'S LOVE NOTE
  // =======================================

  const loveMessages = [
    "If I had to choose again, in every lifetime, I would still choose you.",
    "You are my favourite notification, my safest place and my sweetest thought.",
    "Distance may separate our hands, but nothing can separate our hearts.",
    "Every ordinary day becomes special simply because I have you.",
    "I don't need a perfect world. I just need a world where I get to love you.",
    "You are the beautiful chapter I never want to end.",
    "One day, our goodnight messages will become goodnight kisses.",
    "My favourite future is the one where I get to wake up beside you.",
    "Thank you for being my person, my peace and my happiness.",
    "I hope you never forget how deeply, genuinely and endlessly you are loved.",
    "Even on the quiet days, my heart is still choosing you.",
    "You make forever sound like the easiest promise.",
    "I fall in love with you in a thousand little ways every day."
  ];

  const loveMessageElement = document.getElementById("dailyLoveMessage");

  if (loveMessageElement) {
    const dayNumber = getKenyaDayNumber();

    loveMessageElement.textContent =
      loveMessages[dayNumber % loveMessages.length];
  }


  // =======================================
  // 3. BIRTHDAY COUNTDOWNS
  // =======================================

  function updateBirthdayCountdowns() {
    const { year, month, day } = getKenyaDateParts();

    const todayUtc = Date.UTC(year, month, day);

    document.querySelectorAll(".date-countdown[data-date]").forEach((element) => {

      const originalDate = element.dataset.date;

      if (!originalDate) return;

      const parts = originalDate.split("-").map(Number);

      if (parts.length !== 3 || !parts[1] || !parts[2]) {
        return;
      }

      const birthdayMonth = parts[1] - 1;
      const birthdayDay = parts[2];

      let birthdayYear = year;

      let birthdayUtc = Date.UTC(
        birthdayYear,
        birthdayMonth,
        birthdayDay
      );

      if (birthdayUtc < todayUtc) {
        birthdayYear++;

        birthdayUtc = Date.UTC(
          birthdayYear,
          birthdayMonth,
          birthdayDay
        );
      }

      const daysRemaining = Math.round(
        (birthdayUtc - todayUtc) / DAY_MS
      );

      const name = element.closest(".special-date-card")
        ?.querySelector(".date-information > span")
        ?.textContent || "Birthday";

      if (daysRemaining === 0) {
        element.textContent =
          `Happy ${name.toLowerCase()}! ❤️`;

      } else if (daysRemaining === 1) {
        element.textContent =
          "Tomorrow is the big day! ❤️";

      } else {
        element.textContent =
          `${daysRemaining} days to go`;
      }

    });
  }

  updateBirthdayCountdowns();


  // =======================================
  // 4. DAILY CONNECTION CHALLENGE
  // =======================================

  const dailyChallenges = [
    "Send each other a voice note saying something you appreciate.",
    "Share one thing that made you smile today.",
    "Tell each other one thing you are looking forward to doing together.",
    "Send a photo of something that reminded you of each other.",
    "Ask each other: What is one little thing I can do to make you happy?",
    "Take five minutes to talk without distractions.",
    "Tell each other your favourite memory together.",
    "Send an unexpected good morning or goodnight message.",
    "Share one dream you want to achieve together.",
    "Give each other three genuine compliments.",
    "Plan a little date, even if it is virtual.",
    "Tell each other what you are most grateful for.",
    "Share a song that reminds you of your relationship."
  ];

  const challengeElement = document.getElementById("dailyChallenge");

  if (challengeElement) {
    const dayNumber = getKenyaDayNumber();

    challengeElement.textContent =
      dailyChallenges[dayNumber % dailyChallenges.length];
  }


  // =======================================
  // 5. OUR ANNIVERSARY COUNTDOWN
  // Anniversary: 1 July every year.
  // =======================================

  function updateAnniversaryCountdown() {

    const anniversaryElement =
      document.getElementById("anniversaryCountdown");

    if (!anniversaryElement) return;

    const { year, month, day } = getKenyaDateParts();

    const todayUtc = Date.UTC(year, month, day);

    let anniversaryYear = year;

    let nextAnniversaryUtc = Date.UTC(
      anniversaryYear,
      6,
      1
    );

    // If this year's anniversary has passed,
    // count down to next year's anniversary.

    if (nextAnniversaryUtc < todayUtc) {
      anniversaryYear++;

      nextAnniversaryUtc = Date.UTC(
        anniversaryYear,
        6,
        1
      );
    }

    const daysRemaining = Math.round(
      (nextAnniversaryUtc - todayUtc) / DAY_MS
    );

    if (daysRemaining === 0) {

      anniversaryElement.textContent =
        "Happy Anniversary, Simon & Leslie! ❤️";

    } else if (daysRemaining === 1) {

      anniversaryElement.textContent =
        "Tomorrow is our anniversary! ❤️";

    } else {

      anniversaryElement.textContent =
        `${daysRemaining} days to our anniversary ❤️`;

    }
  }

  updateAnniversaryCountdown();


  // =======================================
  // 6. AUTOMATIC COUNTDOWN REFRESH
  // =======================================

  setInterval(() => {
    updateAnniversaryCountdown();
    updateBirthdayCountdowns();
  }, 60000);


  // =======================================
  // DASHBOARD INITIALIZATION
  // =======================================

  console.log("EverUs dashboard initialized ❤️");

});
