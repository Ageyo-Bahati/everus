
/* =========================================================
   EVERUS — READING CORNER
   Shared Supabase library and private reading progress
   Built-in sample books removed
   Author: Seymoh
   ========================================================= */

(() => {
  "use strict";

  const BUCKET = "everus-books";
  const MAX_BOOK_SIZE = 50 * 1024 * 1024;
  const MAX_COVER_SIZE = 5 * 1024 * 1024;

  const $ = id => document.getElementById(id);

  /* -------------------- SAMPLE BOOKS -------------------- */

  // Built-in sample books removed.
  // Only books uploaded to the shared Supabase library are displayed.

  const sampleBooks = [];

  /* -------------------- STATE -------------------- */

  let supabase = null;
  let currentUser = null;
  let membership = null;
  let coupleId = null;

  let books = [];
  let uploadedBooks = [];
  let progress = {};

  let activeBook = null;
  let activeChapter = 0;
  let fontSize = 18;

  let selectedCoverFile = null;
  let selectedCoverPreview = "";
  let selectedFile = null;

  let toastTimer = null;
  let readerObjectURL = null;
  let realtimeChannel = null;
  let progressSaveQueue = Promise.resolve();
  let tusLibraryPromise = null;

  /* -------------------- UTILITIES -------------------- */

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);

  function makeId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
      const random = Math.random() * 16 | 0;
      return (character === "x" ? random : (random & 3 | 8)).toString(16);
    });
  }

  function safeFilename(filename) {
    return String(filename || "book")
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(-120) || "book";
  }

  function notify(message) {
    let toast = $("readingToast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "readingToast";
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
  }

  function categoryName(category) {
    return ({
      intimacy: "Intimacy & Sexuality",
      relationships: "Psychology & Relationships",
      comics: "Comics & Graphic Novels",
      finance: "Building Wealth Together",
      growth: "Personal Growth",
      custom: "Our Added Books"
    })[category] || "Our Library";
  }

  function getProgress(book) {
    return progress[book.id] || {
      status: "want",
      chapter: 0,
      completed: false
    };
  }

  function updateProgress(book, changes) {
    if (!book || !currentUser || !coupleId) return;

    progress[book.id] = {
      ...getProgress(book),
      ...changes
    };

    renderBooks();
    renderStats();

    const row = {
      couple_id: coupleId,
      user_id: currentUser.id,
      book_id: String(book.id),
      status: progress[book.id].status,
      chapter: Math.max(0, Number(progress[book.id].chapter) || 0),
      completed: Boolean(progress[book.id].completed),
      updated_at: new Date().toISOString()
    };

    progressSaveQueue = progressSaveQueue
      .catch(() => {})
      .then(async () => {
        const { error } = await supabase
          .from("reading_progress")
          .upsert(row, {
            onConflict: "couple_id,user_id,book_id"
          });

        if (error) throw error;
      })
      .catch(error => {
        console.error("Reading progress save failed:", error);
        notify("Your progress could not be synchronised. Please try again.");
      });
  }

  async function loadProgress() {
    const { data, error } = await supabase
      .from("reading_progress")
      .select("book_id,status,chapter,completed")
      .eq("couple_id", coupleId)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    progress = {};

    (data || []).forEach(row => {
      progress[row.book_id] = {
        status: row.status,
        chapter: Number(row.chapter) || 0,
        completed: Boolean(row.completed)
      };
    });
  }

  /* -------------------- DYNAMIC READER STYLES -------------------- */

  function injectStyles() {
    if ($("everusReadingDynamicStyles")) return;

    const style = document.createElement("style");
    style.id = "everusReadingDynamicStyles";

    style.textContent = `
      #booksGrid .reading-book-info h3 {
        white-space:normal!important;
        overflow:visible!important;
        overflow-wrap:anywhere;
        display:block!important;
        -webkit-line-clamp:unset!important;
        max-height:none!important;
        line-height:1.4;
      }
      #booksGrid .reading-book-cover {
        aspect-ratio:3/4;
        overflow:hidden;
        position:relative;
      }
      #booksGrid .reading-cover-art {
        width:100%;
        height:100%;
        display:block;
        object-fit:cover;
      }
      #booksGrid .reading-book-actions {
        display:flex;
        flex-wrap:wrap;
        gap:9px;
        margin-top:16px;
      }
      #booksGrid .reading-book-actions button {
        min-height:42px;
        padding:10px 16px;
        border-radius:8px;
        cursor:pointer;
        font-family:inherit;
        font-weight:600;
      }
      #booksGrid .view-book-btn {
        background:#593b48;
        color:#fff;
        border:1px solid #593b48;
      }
      #booksGrid .delete-book-btn {
        background:#f8e8e9;
        color:#593b48;
        border:1px solid #ead4d9;
      }
      .everus-reader {
        position:fixed!important;
        inset:0!important;
        z-index:2147483000!important;
        display:none!important;
        flex-direction:column;
        background:#f7f2ed;
        color:#392631;
        overflow:hidden;
        visibility:hidden;
      }
      .everus-reader.active {
        display:flex!important;
        visibility:visible!important;
      }
      .everus-reader-header {
        min-height:72px;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:15px;
        padding:12px 4%;
        background:#fffaf7;
        border-bottom:1px solid #eadfe1;
      }
      .everus-reader-heading { min-width:0; }
      .everus-reader-heading strong {
        display:block;
        font-family:'Playfair Display',Georgia,serif;
        font-size:18px;
        line-height:1.35;
        overflow-wrap:anywhere;
      }
      .everus-reader-heading small {
        display:block;
        margin-top:4px;
        color:#927b84;
      }
      .everus-reader-tools {
        display:flex;
        gap:7px;
        flex-shrink:0;
      }
      .everus-reader-tools button {
        min-width:40px;
        height:40px;
        border:1px solid #eadde0;
        border-radius:8px;
        background:white;
        color:#593b48;
        cursor:pointer;
      }
      .everus-reader-body {
        flex:1;
        min-height:0;
        display:grid;
        grid-template-columns:250px minmax(0,1fr);
      }
      .everus-reader-sidebar {
        overflow-y:auto;
        padding:25px 18px;
        background:#f0e7e4;
        border-right:1px solid #e5d9d7;
      }
      .everus-reader-sidebar h3 {
        margin:0 0 15px;
        font-family:'Playfair Display',Georgia,serif;
        color:#593b48;
      }
      .everus-reader-chapter {
        display:block;
        width:100%;
        text-align:left;
        padding:12px;
        margin-bottom:7px;
        border:0;
        border-radius:8px;
        background:transparent;
        color:#6f5961;
        line-height:1.5;
        cursor:pointer;
        font-family:inherit;
      }
      .everus-reader-chapter:hover { background:#fff9f6; }
      .everus-reader-chapter.active {
        background:#593b48;
        color:white;
      }
      .everus-reader-page {
        overflow-y:auto;
        padding:35px 6%;
      }
      .everus-reader-paper {
        width:100%;
        max-width:850px;
        min-height:100%;
        margin:auto;
        padding:clamp(24px,5vw,65px);
        background:#fffdfb;
        border:1px solid #eee5df;
        border-radius:12px;
        box-shadow:0 15px 50px rgba(57,38,49,.07);
      }
      .everus-reader-kicker {
        display:block;
        margin-bottom:17px;
        color:#ae7e8d;
        font-size:11px;
        letter-spacing:3px;
        font-weight:700;
        text-transform:uppercase;
      }
      .everus-reader-paper h1 {
        margin:0 0 28px;
        color:#593b48;
        font-family:'Playfair Display',Georgia,serif;
        font-size:clamp(28px,4vw,43px);
        line-height:1.25;
      }
      .everus-reader-text {
        color:#51454a;
        font-family:'DM Sans',Arial,sans-serif;
        font-size:18px;
        line-height:2;
      }
      .everus-reader-text p { margin:0 0 23px; }
      .everus-reader-quote {
        margin-top:38px;
        padding:20px 24px;
        border-left:3px solid #c99ba8;
        background:#fbf1ef;
        color:#795b66;
        font-family:'Playfair Display',Georgia,serif;
        font-style:italic;
        line-height:1.8;
      }
      .everus-reader-footer {
        min-height:68px;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        padding:10px 4%;
        background:#fffaf7;
        border-top:1px solid #eadfe1;
      }
      .everus-reader-footer button {
        border:1px solid #593b48;
        border-radius:8px;
        padding:11px 18px;
        background:#593b48;
        color:white;
        font-family:inherit;
        font-weight:600;
        cursor:pointer;
      }
      .everus-reader-footer button:disabled {
        opacity:.35;
        cursor:not-allowed;
      }
      .everus-reader-footer .reader-finish {
        background:#b78391;
        border-color:#b78391;
      }
      .everus-reader-progress {
        flex:1;
        max-width:280px;
        text-align:center;
        color:#927b84;
        font-size:12px;
      }
      .everus-reader-progress-track {
        height:5px;
        margin-top:7px;
        border-radius:20px;
        background:#eadfe1;
        overflow:hidden;
      }
      .everus-reader-progress-track span {
        display:block;
        height:100%;
        background:#b78391;
        transition:width .2s ease;
      }
      .everus-details-cover {
        width:180px;
        aspect-ratio:3/4;
        margin:0 auto 22px;
        overflow:hidden;
        border-radius:7px;
      }
      .everus-details-cover img {
        width:100%;
        height:100%;
        object-fit:cover;
      }
      #readingToast {
        position:fixed;
        z-index:2147483001;
        right:24px;
        bottom:24px;
        max-width:calc(100vw - 40px);
        padding:14px 20px;
        border-radius:9px;
        background:#392631;
        color:white;
        opacity:0;
        transform:translateY(10px);
        pointer-events:none;
        transition:.2s;
      }
      #readingToast.show {
        opacity:1;
        transform:translateY(0);
      }
      @media(max-width:760px) {
        .everus-reader-header { padding:10px 13px; }
        .everus-reader-body {
          grid-template-columns:1fr;
          grid-template-rows:auto minmax(0,1fr);
        }
        .everus-reader-sidebar {
          max-height:125px;
          padding:10px 13px;
          border-right:0;
          border-bottom:1px solid #e5d9d7;
        }
        .everus-reader-sidebar h3 {
          margin-bottom:7px;
          font-size:16px;
        }
        .everus-reader-chapter {
          display:inline-block;
          width:auto;
          max-width:85%;
          margin:0 4px 4px 0;
          padding:8px 10px;
        }
        .everus-reader-page { padding:12px; }
        .everus-reader-paper { padding:24px 19px; }
        .everus-reader-footer {
          gap:6px;
          padding:8px;
        }
        .everus-reader-footer button {
          padding:9px 10px;
          font-size:12px;
        }
        .everus-reader-progress { font-size:10px; }
      }
      @media(max-width:430px) {
        .everus-reader-heading strong { font-size:14px; }
        .everus-reader-tools button {
          min-width:34px;
          height:36px;
        }
        .everus-reader-footer button { padding:8px 7px; }
      }
    `;

    document.head.appendChild(style);
  }

  /* -------------------- BOOK COVERS -------------------- */

  function coverSVG(book) {
    if (book.coverUrl || book.coverData) {
      return `
        <img class="reading-cover-art"
          src="${escapeHTML(book.coverUrl || book.coverData)}"
          alt="${escapeHTML(book.title)} cover">
      `;
    }

    const colors = book.palette || ["#593b48", "#b98291", "#f8e9e5"];
    const title = escapeHTML(book.title || "EverUs Book").toUpperCase();
    const words = title.split(/\s+/);
    const lines = [];
    let line = "";

    words.forEach(word => {
      if ((line + " " + word).trim().length > 19 && line) {
        lines.push(line);
        line = word;
      } else {
        line = (line + " " + word).trim();
      }
    });

    if (line) lines.push(line);

    const titleSVG = lines.slice(0, 7).map((item, index) =>
      `<text x="30" y="${220 + index * 30}" fill="${colors[2]}" font-size="22" font-family="Georgia" font-weight="bold">${item}</text>`
    ).join("");

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 500">
        <defs>
          <linearGradient id="coverbg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${colors[0]}"/>
            <stop offset="1" stop-color="${colors[1]}"/>
          </linearGradient>
        </defs>
        <rect width="360" height="500" fill="url(#coverbg)"/>
        <circle cx="285" cy="120" r="105" fill="${colors[2]}" opacity=".12"/>
        <circle cx="285" cy="120" r="70" fill="none" stroke="${colors[2]}" opacity=".5"/>
        <rect x="12" y="12" width="336" height="476" fill="none" stroke="${colors[2]}" opacity=".55"/>
        <text x="30" y="65" fill="${colors[2]}" font-size="12" letter-spacing="3">EVERUS LIBRARY</text>
        <text x="30" y="165" fill="${colors[2]}" font-size="11" letter-spacing="3">A BOOK FOR US</text>
        ${titleSVG}
        <text x="30" y="455" fill="${colors[2]}" font-size="15" letter-spacing="3">SEYMOH</text>
        <text x="30" y="476" fill="${colors[2]}" font-size="9" letter-spacing="2">LOVE · LEARNING · GROWTH</text>
      </svg>
    `;

    return `
      <img class="reading-cover-art"
        alt="${escapeHTML(book.title)} cover"
        src="data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}">
    `;
  }

  /* -------------------- SUPABASE LIBRARY -------------------- */

  function mapUploadedBook(row, coverUrl = "") {
    return {
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category || "custom",
      description: row.description || "",
      priority: row.priority || "normal",
      fileName: row.file_name,
      fileType: row.file_type || "",
      fileSize: Number(row.file_size) || 0,
      storagePath: row.storage_path,
      coverPath: row.cover_path,
      coverUrl,
      createdAt: row.created_at,
      createdBy: row.created_by,
      isUploaded: true
    };
  }

  async function createCoverURL(path) {
    if (!path) return "";

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);

    if (error) {
      console.warn("Could not create book cover URL:", error);
      return "";
    }

    return data?.signedUrl || "";
  }

  async function loadUploadedBooks() {
    const { data, error } = await supabase
      .from("reading_books")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const rows = data || [];

    uploadedBooks = await Promise.all(
      rows.map(async row => {
        const coverUrl = await createCoverURL(row.cover_path);
        return mapUploadedBook(row, coverUrl);
      })
    );

    books = [...uploadedBooks];
  }

  async function loadLibrary() {
    await Promise.all([
      loadUploadedBooks(),
      loadProgress()
    ]);

    renderBooks();
    renderStats();
  }

  function subscribeToLibrary() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }

    realtimeChannel = supabase
      .channel(`reading-corner-${coupleId}-${currentUser.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "reading_books",
        filter: `couple_id=eq.${coupleId}`
      }, async () => {
        try {
          await loadUploadedBooks();
          renderBooks();
          renderStats();

          if (activeBook?.isUploaded) {
            const refreshed = books.find(book => book.id === activeBook.id);

            if (!refreshed) {
              closeReader();
              $("bookDetailsModal")?.classList.remove("active");
              notify("This book is no longer in the shared library.");
            } else {
              activeBook = refreshed;
            }
          }
        } catch (error) {
          console.error("Reading library update failed:", error);
        }
      })
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "reading_progress",
        filter: `user_id=eq.${currentUser.id}`
      }, async () => {
        try {
          await loadProgress();
          renderBooks();
          renderStats();
        } catch (error) {
          console.error("Reading progress update failed:", error);
        }
      })
      .subscribe();
  }

  /* -------------------- LIBRARY FILTERS -------------------- */

  function getVisibleBooks() {
    let result = [...books];

    const category =
      $("bookCategories")?.querySelector(".active")?.dataset.category || "all";

    const status =
      document.querySelector(".reading-status-filter.active")?.dataset.status || "all";

    const query = ($("bookSearch")?.value || "").trim().toLowerCase();
    const sort = $("bookSort")?.value || "recommended";

    if (category === "custom") {
      result = result.filter(book => book.isUploaded);
    } else if (category !== "all") {
      result = result.filter(book => book.category === category);
    }

    if (status !== "all") {
      result = result.filter(book => getProgress(book).status === status);
    }

    if (query) {
      result = result.filter(book =>
        `${book.title} ${book.author} ${book.description}`.toLowerCase().includes(query)
      );
    }

    if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "author") result.sort((a, b) => a.author.localeCompare(b.author));

    if (sort === "newest") {
      result.sort((a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    }

    return result;
  }

  function renderBooks() {
    const grid = $("booksGrid");
    const empty = $("libraryEmpty");

    if (!grid) return;

    const results = getVisibleBooks();

    if ($("libraryResultsCount")) {
      $("libraryResultsCount").textContent =
        `${results.length} ${results.length === 1 ? "book" : "books"} in our collection`;
    }

    grid.innerHTML = "";

    if (!results.length) {
      grid.style.display = "none";
      empty?.classList.remove("hidden");
      return;
    }

    grid.style.display = "";
    empty?.classList.add("hidden");

    results.forEach(book => {
      const saved = getProgress(book);
      const total = book.chapters?.length || 0;

      const percentage = saved.completed
        ? 100
        : total
          ? Math.round((saved.chapter / total) * 100)
          : 0;

      const card = document.createElement("article");
      card.className = "reading-book-card";

      card.innerHTML = `
        <div class="reading-book-cover">${coverSVG(book)}</div>
        <div class="reading-book-info">
          <span class="reading-book-category">${escapeHTML(categoryName(book.category))}</span>
          <h3>${escapeHTML(book.title)}</h3>
          <p class="reading-book-author">By ${escapeHTML(book.author)}</p>
          <p class="reading-book-description">${escapeHTML(book.description || "")}</p>
          <span class="reading-book-status">${
            saved.completed ? "Completed" :
            saved.status === "reading" ? "Currently reading" : "Want to read"
          }</span>
          <div class="reading-book-progress">
            <div class="reading-progress-track">
              <span style="width:${percentage}%"></span>
            </div>
            <small>${percentage}% complete</small>
          </div>
          <div class="reading-book-actions">
            <button type="button" class="view-book-btn"
              data-action="read" data-id="${escapeHTML(book.id)}">
              ${
                saved.completed ? "Read again" :
                saved.status === "reading" ? "Continue reading" : "Start reading"
              }
            </button>
            <button type="button" class="delete-book-btn"
              data-action="details" data-id="${escapeHTML(book.id)}">
              Details
            </button>
          </div>
        </div>
      `;

      grid.appendChild(card);
    });
  }

  function renderStats() {
    const completed = books.filter(book => getProgress(book).completed).length;
    const reading = books.filter(book => getProgress(book).status === "reading").length;

    if ($("totalBooks")) $("totalBooks").textContent = books.length;
    if ($("readingBooks")) $("readingBooks").textContent = reading;
    if ($("completedBooks")) $("completedBooks").textContent = completed;
    if ($("customBooks")) $("customBooks").textContent = uploadedBooks.length;

    if ($("goalCompleted")) $("goalCompleted").textContent = completed;
    if ($("goalTarget")) $("goalTarget").textContent = "12";

    if ($("readingGoalFill")) {
      $("readingGoalFill").style.width = `${Math.min(100, completed / 12 * 100)}%`;
    }
  }

  /* -------------------- READER CREATION -------------------- */

  function createReader() {
    const oldReader = $("bookReader");
    if (oldReader) oldReader.remove();

    const reader = document.createElement("section");
    reader.id = "bookReader";
    reader.className = "everus-reader";
    reader.setAttribute("aria-hidden", "true");

    reader.innerHTML = `
      <header class="everus-reader-header">
        <div class="everus-reader-heading">
          <strong id="readerBookTitle">Our book</strong>
          <small id="readerBookAuthor">By Seymoh</small>
        </div>
        <div class="everus-reader-tools">
          <button type="button" id="readerFontDecrease" aria-label="Decrease text size">A−</button>
          <button type="button" id="readerFontIncrease" aria-label="Increase text size">A+</button>
          <button type="button" id="closeReader" aria-label="Close reader">×</button>
        </div>
      </header>
      <div class="everus-reader-body">
        <aside class="everus-reader-sidebar">
          <h3>In this book</h3>
          <div id="readerContents"></div>
        </aside>
        <main class="everus-reader-page">
          <article class="everus-reader-paper">
            <div id="readerContent" class="everus-reader-text"></div>
          </article>
        </main>
      </div>
      <footer class="everus-reader-footer">
        <button type="button" id="readerPrevious">Previous</button>
        <div class="everus-reader-progress">
          <span id="readerProgressText">Chapter 1</span>
          <div class="everus-reader-progress-track">
            <span id="readerProgressFill" style="width:0%"></span>
          </div>
        </div>
        <button type="button" id="readerNext">Next chapter</button>
        <button type="button" class="reader-finish" id="readerFinish">Finish book</button>
      </footer>
    `;

    document.body.appendChild(reader);
    return reader;
  }

  /* -------------------- OPEN AND DISPLAY BOOKS -------------------- */

  function openReader(book) {
    if (!book) {
      notify("We could not find that book. Please refresh the library.");
      return;
    }

    const reader = $("bookReader") || createReader();
    activeBook = book;

    const saved = getProgress(book);

    activeChapter = Math.max(
      0,
      Math.min(Number(saved.chapter) || 0, Math.max(0, (book.chapters?.length || 1) - 1))
    );

    fontSize = 18;

    $("readerBookTitle").textContent = book.title;
    $("readerBookAuthor").textContent = `By ${book.author || "Seymoh"}`;

    reader.classList.add("active");
    reader.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    reader.style.display = "flex";

    if (book.isUploaded) {
      renderUploadedBook(book);
    } else {
      renderChapter();
      updateProgress(book, { status: "reading", completed: false });
    }
  }

  function renderChapter() {
    if (!activeBook || activeBook.isUploaded) return;

    const chapters = activeBook.chapters || [];
    const chapter = chapters[activeChapter];

    if (!chapter) {
      $("readerContent").innerHTML =
        "<h1>Chapter unavailable</h1><p>This chapter could not be loaded.</p>";
      return;
    }

    const content = $("readerContent");
    const contents = $("readerContents");

    content.innerHTML = `
      <span class="everus-reader-kicker">
        CHAPTER ${String(activeChapter + 1).padStart(2, "0")}
      </span>
      <h1>${escapeHTML(chapter.title)}</h1>
      ${(chapter.paragraphs || []).map(paragraph =>
        `<p>${escapeHTML(paragraph)}</p>`
      ).join("")}
      <div class="everus-reader-quote">
        Every page is another opportunity to understand, grow and love a little better.
      </div>
    `;

    content.style.fontSize = `${fontSize}px`;
    contents.innerHTML = "";

    chapters.forEach((item, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className =
        `everus-reader-chapter ${index === activeChapter ? "active" : ""}`;
      button.textContent = `${String(index + 1).padStart(2, "0")}  ${item.title}`;

      button.addEventListener("click", () => {
        activeChapter = index;
        saveChapterProgress();
        renderChapter();
        $("readerContent").scrollIntoView({ block: "start", behavior: "smooth" });
      });

      contents.appendChild(button);
    });

    updateReaderNavigation();
  }

  function updateReaderNavigation() {
    if (!activeBook || activeBook.isUploaded) return;

    const total = activeBook.chapters.length;

    $("readerPrevious").disabled = activeChapter === 0;
    $("readerNext").disabled = activeChapter >= total - 1;
    $("readerFinish").style.display = activeChapter === total - 1 ? "" : "none";
    $("readerProgressText").textContent = `Chapter ${activeChapter + 1} of ${total}`;
    $("readerProgressFill").style.width = `${((activeChapter + 1) / total) * 100}%`;
  }

  function saveChapterProgress() {
    if (!activeBook || activeBook.isUploaded) return;

    updateProgress(activeBook, {
      chapter: activeChapter,
      status: "reading",
      completed: false
    });
  }

  function previousChapter() {
    if (!activeBook || activeBook.isUploaded || activeChapter <= 0) return;

    activeChapter--;
    saveChapterProgress();
    renderChapter();
    $("readerContent").scrollIntoView({ block: "start" });
  }

  function nextChapter() {
    if (!activeBook || activeBook.isUploaded ||
        activeChapter >= activeBook.chapters.length - 1) return;

    activeChapter++;
    saveChapterProgress();
    renderChapter();
    $("readerContent").scrollIntoView({ block: "start" });
  }

  function finishBook() {
    if (!activeBook) return;

    const book = activeBook;

    updateProgress(book, {
      chapter: Math.max(0, (book.chapters?.length || 1) - 1),
      status: "completed",
      completed: true
    });

    closeReader();
    notify("You have completed this book. Well done.");
  }

  function closeReader() {
    const reader = $("bookReader");
    if (!reader) return;

    if (readerObjectURL) {
      URL.revokeObjectURL(readerObjectURL);
      readerObjectURL = null;
    }

    reader.classList.remove("active");
    reader.setAttribute("aria-hidden", "true");
    reader.style.display = "none";
    document.body.style.overflow = "";
    activeBook = null;
  }

  /* -------------------- UPLOADED BOOK READER -------------------- */

  async function renderUploadedBook(book) {
    const content = $("readerContent");
    const contents = $("readerContents");

    contents.innerHTML = `
      <p style="line-height:1.7;color:#806d75">
        This book is stored in your shared EverUs library.
      </p>
    `;

    content.style.fontSize = `${fontSize}px`;
    content.innerHTML = `
      <span class="everus-reader-kicker">YOUR SHARED LIBRARY</span>
      <h1>${escapeHTML(book.title)}</h1>
      <p>Preparing your book...</p>
    `;

    $("readerPrevious").disabled = true;
    $("readerNext").disabled = true;
    $("readerFinish").style.display = "none";
    $("readerProgressText").textContent = "Uploaded book";
    $("readerProgressFill").style.width = "100%";

    try {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(book.storagePath, 3600);

      if (error) throw error;

      const signedUrl = data?.signedUrl;
      if (!signedUrl) throw new Error("Could not create a secure book link.");

      const filename = (book.fileName || "").toLowerCase();
      const type = book.fileType || "";

      if (type === "application/pdf" || filename.endsWith(".pdf")) {
        content.innerHTML = `
          <span class="everus-reader-kicker">YOUR UPLOADED BOOK</span>
          <h1>${escapeHTML(book.title)}</h1>
          <p>Your PDF is ready. If the preview does not appear, use the button below.</p>
          <a href="${escapeHTML(signedUrl)}" target="_blank" rel="noopener"
            style="display:inline-block;padding:12px 18px;background:#593b48;color:white;border-radius:8px;text-decoration:none">
            Open PDF in a new tab
          </a>
          <iframe title="${escapeHTML(book.title)}" src="${escapeHTML(signedUrl)}"
            style="display:block;width:100%;height:70vh;margin-top:22px;border:1px solid #eadfe1;border-radius:8px">
          </iframe>
        `;
      } else if (filename.endsWith(".txt") || type.startsWith("text/")) {
        const response = await fetch(signedUrl);
        if (!response.ok) throw new Error("Could not download the text file.");

        const text = await response.text();

        content.innerHTML = `
          <span class="everus-reader-kicker">YOUR UPLOADED BOOK</span>
          <h1>${escapeHTML(book.title)}</h1>
          <div style="white-space:pre-wrap;line-height:2">${escapeHTML(text)}</div>
        `;
      } else {
        content.innerHTML = `
          <span class="everus-reader-kicker">YOUR UPLOADED BOOK</span>
          <h1>${escapeHTML(book.title)}</h1>
          <p>EPUB files need an EPUB-compatible reader. You can open the original file with an EPUB reader.</p>
          <a href="${escapeHTML(signedUrl)}"
            download="${escapeHTML(book.fileName || "book.epub")}"
            target="_blank" rel="noopener"
            style="display:inline-block;padding:12px 18px;background:#593b48;color:white;border-radius:8px;text-decoration:none">
            Download EPUB
          </a>
        `;
      }
    } catch (error) {
      console.error("Uploaded book reader:", error);
      content.innerHTML = `
        <h1>Unable to open this book</h1>
        <p>${escapeHTML(error.message || "Please try again.")}</p>
        <p>You can close the reader and try opening the book again.</p>
      `;
    }
  }

  /* -------------------- BOOK DETAILS -------------------- */

  function openDetails(book) {
    const content = $("bookDetailsContent");
    if (!content) return;

    const saved = getProgress(book);
    const canRemove = book.isUploaded && book.createdBy === currentUser.id;

    content.innerHTML = `
      <div class="everus-details-body">
        <div class="everus-details-cover">${coverSVG(book)}</div>
        <span class="reading-section-eyebrow">${escapeHTML(categoryName(book.category))}</span>
        <h2>${escapeHTML(book.title)}</h2>
        <p><strong>By ${escapeHTML(book.author)}</strong></p>
        <p>${escapeHTML(book.description || "A new addition to our library.")}</p>
        <p style="font-size:13px">
          Uploaded file: ${escapeHTML(book.fileName)}
        </p>
        <label for="detailBookStatus">Your reading status</label>
        <select id="detailBookStatus"
          style="width:100%;padding:12px;margin-top:8px;border:1px solid #e5d4d9;border-radius:8px;background:white;color:#392631">
          <option value="want" ${saved.status === "want" ? "selected" : ""}>Want to read</option>
          <option value="reading" ${saved.status === "reading" ? "selected" : ""}>Currently reading</option>
          <option value="completed" ${saved.status === "completed" ? "selected" : ""}>Completed</option>
        </select>
        <div class="reading-book-actions">
          <button type="button" id="detailsReadBook">
            ${saved.completed ? "Read again" : "Open book"}
          </button>
          ${canRemove
            ? `<button type="button" class="detail-remove" id="removeUploadedBook">Remove book</button>`
            : ""}
        </div>
        ${book.isUploaded && !canRemove
          ? `<p style="font-size:12px;color:#927b84;margin-top:12px">Only the person who uploaded this book can remove it.</p>`
          : ""}
      </div>
    `;

    $("bookDetailsModal")?.classList.add("active");

    $("detailBookStatus")?.addEventListener("change", event => {
      const status = event.target.value;
      updateProgress(book, {
        status,
        completed: status === "completed"
      });
    });

    $("detailsReadBook")?.addEventListener("click", () => {
      $("bookDetailsModal")?.classList.remove("active");
      openReader(book);
    });

    $("removeUploadedBook")?.addEventListener("click", () => removeBook(book));
  }

  /* -------------------- REMOVE UPLOADED BOOK -------------------- */

  async function removeBook(book) {
    if (!book.isUploaded || book.createdBy !== currentUser.id) {
      notify("Only the person who uploaded this book can remove it.");
      return;
    }

    if (!window.confirm(`Remove "${book.title}" from the shared library?`)) return;

    try {
      const { error } = await supabase
        .from("reading_books")
        .delete()
        .eq("id", book.id)
        .eq("couple_id", coupleId)
        .eq("created_by", currentUser.id);

      if (error) throw error;

      const paths = [book.storagePath, book.coverPath].filter(Boolean);

      if (paths.length) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove(paths);

        if (storageError) {
          console.error("Book file cleanup failed:", storageError);
          notify("Book removed, but its stored files could not be cleaned up.");
        }
      }

      const { error: progressError } = await supabase
        .from("reading_progress")
        .delete()
        .eq("couple_id", coupleId)
        .eq("user_id", currentUser.id)
        .eq("book_id", String(book.id));

      if (progressError) {
        console.warn("Could not remove personal progress:", progressError);
      }

      uploadedBooks = uploadedBooks.filter(item => item.id !== book.id);
      books = [...uploadedBooks];
      delete progress[book.id];

      $("bookDetailsModal")?.classList.remove("active");

      if (activeBook?.id === book.id) closeReader();

      renderBooks();
      renderStats();

      notify("Book removed from your shared library.");
    } catch (error) {
      console.error("Could not remove book:", error);
      notify(error.message || "Could not remove this book.");
    }
  }

  /* -------------------- FILE INPUT -------------------- */

  function addFileInput() {
    const form = $("addBookForm");
    if (!form || $("newBookFile")) return;

    const group = document.createElement("div");
    group.className = "reading-book-file-group";

    group.innerHTML = `
      <label for="newBookFile">Book file *</label>
      <input type="file" id="newBookFile"
        accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain"
        required>
      <small>PDF, EPUB or TXT. Maximum size: 50 MB.</small>
      <small id="selectedBookFile">No book file selected.</small>
    `;

    const description = $("newBookDescription");

    if (description?.parentElement) {
      description.parentElement.insertBefore(group, description);
    } else {
      form.appendChild(group);
    }

    $("newBookFile").addEventListener("change", event => {
      selectedFile = event.target.files[0] || null;

      $("selectedBookFile").textContent = selectedFile
        ? `${selectedFile.name} — ${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
        : "No book file selected.";
    });
  }

  /* -------------------- COVER UPLOAD -------------------- */

  function clearCoverPreview() {
    if (selectedCoverPreview) {
      URL.revokeObjectURL(selectedCoverPreview);
      selectedCoverPreview = "";
    }

    selectedCoverFile = null;

    if ($("coverPreview")) {
      $("coverPreview").src = "";
      $("coverPreview").classList.add("hidden");
    }

    $("coverPlaceholder")?.classList.remove("hidden");
    $("removeCover")?.classList.add("hidden");
  }

  function setupCoverUpload() {
    const area = $("coverUploadArea");
    const input = $("newBookCover");

    if (!area || !input || area.dataset.initialised) return;

    area.dataset.initialised = "true";

    area.addEventListener("click", event => {
      if (event.target.closest("#removeCover")) return;
      input.click();
    });

    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        notify("Please select a valid image.");
        input.value = "";
        return;
      }

      if (file.size > MAX_COVER_SIZE) {
        notify("Cover image must be smaller than 5 MB.");
        input.value = "";
        return;
      }

      clearCoverPreview();

      selectedCoverFile = file;
      selectedCoverPreview = URL.createObjectURL(file);

      if ($("coverPreview")) {
        $("coverPreview").src = selectedCoverPreview;
        $("coverPreview").classList.remove("hidden");
      }

      $("coverPlaceholder")?.classList.add("hidden");
      $("removeCover")?.classList.remove("hidden");
    });

    $("removeCover")?.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      clearCoverPreview();
      input.value = "";
    });
  }

  function resetUploadForm() {
    $("addBookForm")?.reset();
    clearCoverPreview();
    selectedFile = null;

    if ($("selectedBookFile")) {
      $("selectedBookFile").textContent = "No book file selected.";
    }
  }

  /* -------------------- RESUMABLE UPLOAD LIBRARY -------------------- */

  function loadTusLibrary() {
    if (window.tus?.Upload) return Promise.resolve(window.tus);

    if (tusLibraryPromise) return tusLibraryPromise;

    tusLibraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");

      script.src = "https://cdn.jsdelivr.net/npm/tus-js-client@4/dist/tus.min.js";
      script.async = true;

      script.onload = () => {
        if (window.tus?.Upload) {
          resolve(window.tus);
        } else {
          tusLibraryPromise = null;
          reject(new Error("The resumable upload library did not initialise."));
        }
      };

      script.onerror = () => {
        tusLibraryPromise = null;
        reject(new Error("Could not load the resumable upload library. Check your internet connection."));
      };

      document.head.appendChild(script);
    });

    return tusLibraryPromise;
  }

  /* -------------------- SUPABASE RESUMABLE BOOK UPLOAD -------------------- */

  async function uploadStorageFile(path, file, contentType) {
    if (!file) throw new Error("No file was selected.");

    const isCover = path.includes("/cover-");
    const allowedSize = isCover ? MAX_COVER_SIZE : MAX_BOOK_SIZE;

    if (file.size > allowedSize) {
      throw new Error(
        isCover
          ? "Cover image must be smaller than 5 MB."
          : "The book file must be smaller than 50 MB."
      );
    }

    const tus = await loadTusLibrary();

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    const accessToken = sessionData?.session?.access_token;

    if (!accessToken) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const endpoint =
      `${supabase.supabaseUrl}/storage/v1/upload/resumable`;

    return new Promise((resolve, reject) => {
      const upload = new tus.Upload(file, {
        endpoint,

        headers: {
          authorization: `Bearer ${accessToken}`,
          apikey: supabase.supabaseKey,
          "x-upsert": "false"
        },

        metadata: {
          bucketName: BUCKET,
          objectName: path,
          contentType: contentType || file.type || "application/octet-stream",
          cacheControl: "3600"
        },

        chunkSize: 6 * 1024 * 1024,

        retryDelays: [0, 1000, 3000, 5000, 10000, 20000],

        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,

        onError(error) {
          console.error("Resumable upload error:", error);
          reject(error);
        },

        onProgress(bytesUploaded, bytesTotal) {
          const percentage = bytesTotal
            ? Math.round((bytesUploaded / bytesTotal) * 100)
            : 0;

          const submit = $("addBookForm")
            ?.querySelector('[type="submit"]');

          if (submit) {
            submit.textContent = `Uploading... ${percentage}%`;
          }

          const status = $("selectedBookFile");

          if (status) {
            status.textContent =
              `${file.name} — ${percentage}% uploaded`;
          }
        },

        onSuccess() {
          resolve({
            path,
            uploadUrl: upload.url
          });
        }
      });

      upload.findPreviousUploads()
        .then(previousUploads => {
          if (previousUploads.length) {
            upload.resumeFromPreviousUpload(previousUploads[0]);
          }

          upload.start();
        })
        .catch(error => reject(error));
    });
  }

  /* -------------------- SAVE UPLOADED BOOK -------------------- */

  async function saveUploadedBook(event) {
    event.preventDefault();

    if (!supabase || !currentUser || !coupleId) {
      notify("Your EverUs session is not ready. Please refresh the page.");
      return;
    }

    const title = $("newBookTitle")?.value.trim();
    const author = $("newBookAuthor")?.value.trim();
    const category = $("newBookCategory")?.value;
    const description = $("newBookDescription")?.value.trim();
    const status = $("newBookStatus")?.value || "want";
    const priority = $("newBookPriority")?.value || "normal";

    if (!title || !author || !category || !selectedFile) {
      notify("Please complete the required details and select a book file.");
      return;
    }

    const extension = selectedFile.name.split(".").pop().toLowerCase();

    if (!["pdf", "epub", "txt"].includes(extension)) {
      notify("Please choose a PDF, EPUB or TXT file.");
      return;
    }

    if (selectedFile.size > MAX_BOOK_SIZE) {
      notify("The book file must be smaller than 50 MB.");
      return;
    }

    if (selectedCoverFile && selectedCoverFile.size > MAX_COVER_SIZE) {
      notify("Cover image must be smaller than 5 MB.");
      return;
    }

    const submit = $("addBookForm")?.querySelector('[type="submit"]');

    if (submit) {
      submit.disabled = true;
      submit.textContent = "Preparing upload...";
    }

    const bookId = makeId();
    const safeBookName = safeFilename(selectedFile.name);
    const storagePath =
      `${coupleId}/${bookId}/book-${Date.now()}-${safeBookName}`;

    let coverPath = null;
    let bookUploaded = false;
    let coverUploaded = false;
    let databaseSaved = false;

    try {
      await uploadStorageFile(
        storagePath,
        selectedFile,
        selectedFile.type || "application/octet-stream"
      );

      bookUploaded = true;

      if (selectedCoverFile) {
        if (submit) submit.textContent = "Uploading cover...";

        const coverName = safeFilename(selectedCoverFile.name);

        coverPath =
          `${coupleId}/${bookId}/cover-${Date.now()}-${coverName}`;

        await uploadStorageFile(
          coverPath,
          selectedCoverFile,
          selectedCoverFile.type
        );

        coverUploaded = true;
      }

      if (submit) submit.textContent = "Saving book details...";

      const row = {
        id: bookId,
        couple_id: coupleId,
        title,
        author,
        category,
        description: description || "",
        file_name: selectedFile.name,
        file_type: selectedFile.type || "application/octet-stream",
        file_size: selectedFile.size,
        storage_path: storagePath,
        cover_path: coverPath,
        priority,
        created_by: currentUser.id
      };

      const { data, error } = await supabase
        .from("reading_books")
        .insert(row)
        .select()
        .single();

      if (error) throw error;

      databaseSaved = true;

      const { error: progressError } = await supabase
        .from("reading_progress")
        .upsert({
          couple_id: coupleId,
          user_id: currentUser.id,
          book_id: bookId,
          status,
          chapter: 0,
          completed: status === "completed",
          updated_at: new Date().toISOString()
        }, {
          onConflict: "couple_id,user_id,book_id"
        });

      if (progressError) {
        console.error("Initial progress could not be saved:", progressError);
        notify("Book uploaded. Its initial reading status could not be saved.");
      } else {
        progress[bookId] = {
          status,
          chapter: 0,
          completed: status === "completed"
        };
      }

      const coverUrl = await createCoverURL(data.cover_path);
      const newBook = mapUploadedBook(data, coverUrl);

      uploadedBooks.unshift(newBook);
      books = [...uploadedBooks];

      renderBooks();
      renderStats();

      resetUploadForm();
      $("addBookModal")?.classList.remove("active");

      notify("Your book has been added to the shared library.");
    } catch (error) {
      console.error("Book upload failed:", error);

      if (!databaseSaved) {
        const cleanup = [];

        if (bookUploaded) cleanup.push(storagePath);
        if (coverUploaded && coverPath) cleanup.push(coverPath);

        if (cleanup.length) {
          const { error: cleanupError } = await supabase.storage
            .from(BUCKET)
            .remove(cleanup);

          if (cleanupError) {
            console.error("Upload rollback failed:", cleanupError);
          }
        }
      }

      notify(error.message || "The book could not be uploaded. Please try again.");
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = "Add to our library";
      }
    }
  }

  /* -------------------- EVENTS -------------------- */

  function setupEvents() {
    $("bookSearch")?.addEventListener("input", renderBooks);
    $("bookSort")?.addEventListener("change", renderBooks);

    document.querySelectorAll(".reading-category").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".reading-category")
          .forEach(item => item.classList.remove("active"));

        button.classList.add("active");
        renderBooks();
      });
    });

    document.querySelectorAll(".reading-status-filter").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".reading-status-filter")
          .forEach(item => item.classList.remove("active"));

        button.classList.add("active");
        renderBooks();
      });
    });

    document.addEventListener("click", event => {
      const button = event.target.closest("#booksGrid [data-action]");
      if (!button) return;

      const book = books.find(item => item.id === button.dataset.id);

      if (!book) {
        notify("That book could not be found. Refresh the library and try again.");
        return;
      }

      if (button.dataset.action === "read") {
        event.preventDefault();
        openReader(book);
      } else if (button.dataset.action === "details") {
        event.preventDefault();
        openDetails(book);
      }
    });

    ["openAddBook", "libraryAddBook", "emptyAddBook"].forEach(id => {
      $(id)?.addEventListener("click", () => {
        $("addBookModal")?.classList.add("active");
      });
    });

    ["closeAddBook", "cancelAddBook", "closeAddBookBackdrop"].forEach(id => {
      $(id)?.addEventListener("click", () => {
        $("addBookModal")?.classList.remove("active");
        resetUploadForm();
      });
    });

    ["closeBookDetails", "closeBookDetailsBackdrop"].forEach(id => {
      $(id)?.addEventListener("click", () => {
        $("bookDetailsModal")?.classList.remove("active");
      });
    });

    $("addBookForm")?.addEventListener("submit", saveUploadedBook);

    document.addEventListener("click", event => {
      const id = event.target.closest("button")?.id;
      if (!id) return;

      if (id === "closeReader") closeReader();
      if (id === "readerPrevious") previousChapter();
      if (id === "readerNext") nextChapter();
      if (id === "readerFinish") finishBook();

      if (id === "readerFontDecrease") {
        fontSize = Math.max(14, fontSize - 1);
        if ($("readerContent")) $("readerContent").style.fontSize = `${fontSize}px`;
      }

      if (id === "readerFontIncrease") {
        fontSize = Math.min(28, fontSize + 1);
        if ($("readerContent")) $("readerContent").style.fontSize = `${fontSize}px`;
      }
    });

    $("emptyResetFilters")?.addEventListener("click", () => {
      if ($("bookSearch")) $("bookSearch").value = "";
      if ($("bookSort")) $("bookSort").value = "recommended";

      document.querySelectorAll(".reading-category").forEach(button => {
        button.classList.toggle("active", button.dataset.category === "all");
      });

      document.querySelectorAll(".reading-status-filter").forEach(button => {
        button.classList.toggle("active", button.dataset.status === "all");
      });

      renderBooks();
    });

    document.addEventListener("keydown", event => {
      if (!$("bookReader")?.classList.contains("active")) return;

      if (event.key === "Escape") closeReader();
      if (event.key === "ArrowLeft") previousChapter();
      if (event.key === "ArrowRight") nextChapter();
    });
  }

  /* -------------------- INITIALISE -------------------- */

  async function initialise() {
    injectStyles();
    createReader();
    setupEvents();
    setupCoverUpload();
    addFileInput();

    try {
      if (window.everUsAuthReady) {
        const ready = await window.everUsAuthReady;

        if (ready === false) {
          throw new Error("Your EverUs session could not be verified.");
        }
      }

      supabase = window.everUsSupabase;
      currentUser = window.everUsCurrentUser;
      membership = window.everUsMembership;
      coupleId = window.everUsCoupleId || membership?.couple_id;

      if (!supabase || !currentUser?.id || !coupleId) {
        throw new Error("EverUs authentication details are missing. Please sign in again.");
      }

      await loadLibrary();
      subscribeToLibrary();
    } catch (error) {
      console.error("EverUs Reading Corner:", error);

      books = [];
      uploadedBooks = [];

      renderBooks();
      renderStats();

      notify(error.message || "The shared library could not be loaded.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
