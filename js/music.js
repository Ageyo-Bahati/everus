
/* =========================================
   EVERUS — MUSIC ROOM
   Simon & Leslie
   Supabase Shared Music Room
   Private Storage + Resumable Uploads
   Central Music Player
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    /* =====================================
       CONFIGURATION
    ===================================== */

    const BUCKET = "everus-music";
    const SECTION = "music";
    const SETTINGS_SECTION = "music_settings";
    const FEATURED_ID = "__everus_music_featured__";

    const MAX_AUDIO_SIZE = 1024 * 1024 * 1024;
    const SIGNED_URL_SECONDS = 3600;
    const UPLOAD_CHUNK_SIZE = 6 * 1024 * 1024;

    const $ = id => document.getElementById(id);

    const elements = {
        totalSongs: $("totalSongs"),
        favoriteSongs: $("favoriteSongs"),
        dedicatedSongs: $("dedicatedSongs"),

        featuredTitle: $("featuredSongTitle"),
        featuredArtist: $("featuredSongArtist"),
        changeFeatured: $("changeFeaturedSong"),

        grid: $("songGrid"),
        empty: $("musicEmpty"),
        dedications: $("dedicationsList"),
        dedicationsEmpty: $("dedicationsEmpty"),

        search: $("songSearch"),
        filters: $("musicFilters"),

        modal: $("songModal"),
        modalTitle: $("songModalTitle"),
        form: $("songForm"),

        id: $("songId"),
        title: $("songTitle"),
        artist: $("songArtist"),
        link: $("songLink"),
        reason: $("songReason"),
        addedBy: $("songAddedBy"),
        dedication: $("songDedication"),
        favorite: $("songFavorite"),

        file: $("songFile"),
        fileName: $("songFileName"),
        uploadProgress: $("songUploadProgress"),
        progressBar: $("songUploadProgressBar"),
        uploadStatus: $("songUploadStatus"),

        openModal: $("openSongModal"),
        emptyAdd: $("emptyAddSong"),
        closeModal: $("closeSongModal"),
        closeOverlay: $("closeSongOverlay"),
        cancel: $("cancelSong"),

        toast: $("musicToast"),
        saveButton: $("saveSongButton")
    };

    let supabase = null;
    let currentUser = null;
    let coupleId = null;
    let memberName = "Unknown";

    let songs = [];
    let featuredSongId = null;

    let currentFilter = "all";
    let toastTimeout = null;

    let playerAudio = new Audio();
    let playerQueue = [];
    let currentSongIndex = -1;
    let playerContainer = null;

    let currentUpload = null;
    let currentUploadObjectPath = null;
    let currentObjectURL = null;
    let currentRealtimeChannel = null;

    let loading = false;
    let saving = false;

    /* =====================================
       ELEMENT VALIDATION
    ===================================== */

    function validateElements() {
        const required = [
            "totalSongs",
            "favoriteSongs",
            "dedicatedSongs",
            "featuredTitle",
            "featuredArtist",
            "changeFeatured",
            "grid",
            "empty",
            "dedications",
            "dedicationsEmpty",
            "search",
            "filters",
            "modal",
            "modalTitle",
            "form",
            "id",
            "title",
            "artist",
            "link",
            "reason",
            "addedBy",
            "dedication",
            "favorite",
            "file",
            "openModal",
            "emptyAdd",
            "closeModal",
            "closeOverlay",
            "cancel",
            "toast",
            "saveButton"
        ];

        const missing = required.filter(key => !elements[key]);

        if (missing.length) {
            console.error(
                "EverUs Music Room: Missing HTML elements:",
                missing
            );

            return false;
        }

        return true;
    }

    if (!validateElements()) return;

    /* =====================================
       SUPABASE AUTHENTICATION
    ===================================== */

    async function initializeAuthentication() {
        if (!window.everUsAuthReady) {
            throw new Error(
                "EverUs authentication is not ready. Please refresh."
            );
        }

        const authenticated = await window.everUsAuthReady;

        if (!authenticated) {
            throw new Error(
                "Your EverUs session could not be verified."
            );
        }

        supabase = window.everUsSupabase;
        currentUser = window.everUsCurrentUser;
        coupleId = window.everUsCoupleId;

        const membership = window.everUsMembership;

        if (!supabase || !currentUser || !coupleId || !membership) {
            throw new Error(
                "Your couple membership could not be loaded."
            );
        }

        memberName = membership.display_name || "Unknown";

        elements.addedBy.value = memberName;

        return true;
    }

    /* =====================================
       HELPERS
    ===================================== */

    function createId() {
        return window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : Date.now().toString(36) +
              Math.random().toString(36).slice(2);
    }

    function showToast(message) {
        elements.toast.textContent = message;
        elements.toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            elements.toast.classList.remove("show");
        }, 3500);
    }

    function escapeText(value) {
        return String(value ?? "");
    }

    function isValidSongLink(value) {
        if (!value) return true;

        try {
            const url = new URL(value);

            return ["http:", "https:"].includes(url.protocol);
        } catch {
            return false;
        }
    }

    function getSafeSongLink(value) {
        return isValidSongLink(value) ? value.trim() : "";
    }

    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) return "0:00";

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return minutes + ":" +
            String(remaining).padStart(2, "0");
    }

    function setSavingState(active) {
        saving = active;

        elements.saveButton.disabled = active;
        elements.saveButton.textContent = active
            ? "Saving..."
            : "Save Song";
    }

    function updateUploadProgress(percent, message) {
        if (elements.uploadProgress) {
            elements.uploadProgress.hidden = false;
            elements.uploadProgress.style.display = "block";
        }

        if (elements.progressBar) {
            elements.progressBar.style.width =
                Math.max(0, Math.min(100, percent)) + "%";
        }

        if (elements.uploadStatus) {
            elements.uploadStatus.textContent = message;
        }
    }

    function resetUploadProgress() {
        if (elements.uploadProgress) {
            elements.uploadProgress.hidden = true;
            elements.uploadProgress.style.display = "none";
        }

        if (elements.progressBar) {
            elements.progressBar.style.width = "0%";
        }

        if (elements.uploadStatus) {
            elements.uploadStatus.textContent = "";
        }

        if (elements.fileName) {
            elements.fileName.textContent = "";
            elements.fileName.hidden = true;
        }
    }

    function safeFileName(name) {
        return String(name || "audio-file")
            .normalize("NFKD")
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .replace(/_+/g, "_")
            .slice(-120);
    }

    function getStoragePath(songId, fileName) {
        return [
            coupleId,
            songId,
            createId() + "_" + safeFileName(fileName)
        ].join("/");
    }

    function getAudioPath(song) {
        return song?.audioPath || null;
    }

    function getAudioSongs() {
        return songs.filter(song => song.audioPath);
    }

    /* =====================================
       DATA MAPPING
    ===================================== */

    function mapSong(row) {
        const content = row.content || {};

        return {
            id: row.id,
            title: row.title || content.title || "",
            artist: content.artist || "",
            link: content.link || "",
            reason: content.reason || "",
            addedBy: content.addedBy || "Unknown",
            dedication: content.dedication || "",
            favorite: Boolean(content.favorite),

            audioPath: content.audioPath || null,
            audioName: content.audioName || null,
            audioType: content.audioType || null,
            audioSize: content.audioSize || null,

            createdBy: row.created_by,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        };
    }

    function songToContent(song) {
        return {
            artist: song.artist,
            link: song.link,
            reason: song.reason,
            addedBy: song.addedBy,
            dedication: song.dedication,
            favorite: song.favorite,

            audioPath: song.audioPath || null,
            audioName: song.audioName || null,
            audioType: song.audioType || null,
            audioSize: song.audioSize || null
        };
    }

    /* =====================================
       LOAD SONGS
    ===================================== */

    async function loadSongs() {
        const { data, error } = await supabase
            .from("couple_content")
            .select(
                "id, couple_id, section, title, content, created_by, created_at, updated_at"
            )
            .eq("couple_id", coupleId)
            .eq("section", SECTION)
            .order("created_at", { ascending: true });

        if (error) throw error;

        songs = (data || [])
            .filter(row => row.id !== FEATURED_ID)
            .map(mapSong);

        await loadFeaturedSong();

        refreshInterface();
    }

    /* =====================================
       FEATURED SONG SETTINGS
    ===================================== */

    async function loadFeaturedSong() {
        const { data, error } = await supabase
            .from("couple_content")
            .select("id, content")
            .eq("couple_id", coupleId)
            .eq("section", SETTINGS_SECTION)
            .eq("id", FEATURED_ID)
            .maybeSingle();

        if (error) throw error;

        featuredSongId =
            data?.content?.featuredSongId || null;
    }

    async function saveFeaturedSong(id) {
        const payload = {
            id: FEATURED_ID,
            couple_id: coupleId,
            section: SETTINGS_SECTION,
            title: "Music Room Settings",
            content: {
                featuredSongId: id
            },
            created_by: currentUser.id
        };

        const { error } = await supabase
            .from("couple_content")
            .upsert(payload, {
                onConflict: "id,couple_id"
            });

        if (error) throw error;

        featuredSongId = id;
        updateFeaturedSong();
    }

    /* =====================================
       SAVE SONG METADATA
    ===================================== */

    async function saveSongRecord(song, isNew) {
        const payload = {
            id: song.id,
            couple_id: coupleId,
            section: SECTION,
            title: song.title,
            content: songToContent(song)
        };

        if (isNew) {
            payload.created_by = currentUser.id;
        }

        const { error } = await supabase
            .from("couple_content")
            .upsert(payload, {
                onConflict: "id,couple_id"
            });

        if (error) throw error;
    }

    /* =====================================
       DELETE AUDIO OBJECT
    ===================================== */

    async function deleteStoredAudio(path) {
        if (!path) return;

        const { error } = await supabase
            .storage
            .from(BUCKET)
            .remove([path]);

        if (error) {
            console.error(
                "Audio cleanup failed:",
                error
            );

            throw error;
        }
    }

    /* =====================================
       RESUMABLE AUDIO UPLOAD
    ===================================== */

    async function uploadAudioFile(file, songId) {
        if (!window.tus || !window.tus.Upload) {
            throw new Error(
                "The resumable upload library did not load. Refresh and try again."
            );
        }

        if (file.size > MAX_AUDIO_SIZE) {
            throw new Error(
                "This audio file exceeds the 1 GB upload limit."
            );
        }

        const extensionAllowed =
            /\.(mp3|m4a|wav|aac|ogg)$/i.test(file.name);

        if (!extensionAllowed) {
            throw new Error(
                "Choose an MP3, M4A, WAV, AAC or OGG audio file."
            );
        }

        const projectUrl = supabase.supabaseUrl;
        const publishableKey = supabase.supabaseKey;

        if (!projectUrl || !publishableKey) {
            throw new Error(
                "Supabase upload configuration is unavailable."
            );
        }

        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        const accessToken =
            sessionData?.session?.access_token;

        if (!accessToken) {
            throw new Error(
                "Your session expired. Please sign in again."
            );
        }

        const objectPath = getStoragePath(songId, file.name);

        const endpoint =
            projectUrl.replace(/\/$/, "") +
            "/storage/v1/upload/resumable";

        currentUploadObjectPath = objectPath;

        updateUploadProgress(
            0,
            "Preparing your audio upload..."
        );

        return new Promise((resolve, reject) => {
            const upload = new window.tus.Upload(file, {
                endpoint,

                retryDelays: [
                    0,
                    3000,
                    5000,
                    10000,
                    20000
                ],

                chunkSize: UPLOAD_CHUNK_SIZE,

                uploadDataDuringCreation: true,
                removeFingerprintOnSuccess: true,

                headers: {
                    authorization: "Bearer " + accessToken,
                    apikey: publishableKey,
                    "x-upsert": "false"
                },

                metadata: {
                    bucketName: BUCKET,
                    objectName: objectPath,
                    contentType:
                        file.type || "application/octet-stream",
                    cacheControl: "3600"
                },

                onError(error) {
                    currentUpload = null;

                    reject(error);
                },

                onProgress(bytesUploaded, bytesTotal) {
                    const percent = bytesTotal
                        ? (bytesUploaded / bytesTotal) * 100
                        : 0;

                    updateUploadProgress(
                        percent,
                        "Uploading audio: " +
                        percent.toFixed(1) +
                        "% (" +
                        (bytesUploaded / 1024 / 1024).toFixed(1) +
                        " MB of " +
                        (bytesTotal / 1024 / 1024).toFixed(1) +
                        " MB)"
                    );
                },

                onSuccess() {
                    currentUpload = null;

                    updateUploadProgress(
                        100,
                        "Audio uploaded successfully."
                    );

                    resolve({
                        path: objectPath,
                        name: file.name,
                        type: file.type || null,
                        size: file.size
                    });
                }
            });

            currentUpload = upload;

            upload.findPreviousUploads()
                .then(previousUploads => {
                    if (previousUploads.length) {
                        upload.resumeFromPreviousUpload(
                            previousUploads[0]
                        );
                    }

                    upload.start();
                })
                .catch(error => {
                    currentUpload = null;
                    reject(error);
                });
        });
    }

    function cancelCurrentUpload() {
        if (!currentUpload) return;

        currentUpload.abort();
        currentUpload = null;

        showToast("Audio upload cancelled.");
    }

    /* =====================================
       PRIVATE AUDIO PLAYBACK
    ===================================== */

    async function getAudioSignedUrl(song) {
        const path = getAudioPath(song);

        if (!path) {
            throw new Error("No uploaded audio is attached to this song.");
        }

        const { data, error } = await supabase
            .storage
            .from(BUCKET)
            .createSignedUrl(path, SIGNED_URL_SECONDS);

        if (error) throw error;

        if (!data?.signedUrl) {
            throw new Error("Could not generate the audio playback link.");
        }

        return data.signedUrl;
    }

    async function playSong(id) {
        const song = songs.find(item => item.id === id);

        if (!song) return;

        if (!song.audioPath) {
            showToast("This song has no uploaded audio file.");
            return;
        }

        try {
            const signedUrl = await getAudioSignedUrl(song);

            playerQueue = getAudioSongs();

            currentSongIndex = playerQueue.findIndex(
                item => item.id === id
            );

            playerAudio.pause();

            if (currentObjectURL) {
                URL.revokeObjectURL(currentObjectURL);
                currentObjectURL = null;
            }

            playerAudio.src = signedUrl;
            playerAudio.load();

            $("playerSongTitle").textContent = song.title;
            $("playerSongArtist").textContent = song.artist;

            updatePlayerProgress();

            await playerAudio.play();

        } catch (error) {
            console.error("Playback error:", error);

            showToast(
                "Could not play this song. Check your connection and try again."
            );
        }
    }

    /* =====================================
       CENTRAL MUSIC PLAYER
    ===================================== */

    function createMusicPlayer() {
        if (playerContainer) return;

        playerContainer = document.createElement("section");

        playerContainer.id = "everUsPlayer";
        playerContainer.className = "everus-player";

        playerContainer.innerHTML = `
            <div class="everus-player-info">
                <div class="everus-player-art">♫</div>

                <div class="everus-player-details">
                    <strong id="playerSongTitle">Our soundtrack</strong>
                    <small id="playerSongArtist">
                        Choose a song to begin
                    </small>
                </div>
            </div>

            <div class="everus-player-controls">
                <button type="button"
                    id="playerPrevious"
                    aria-label="Previous song"
                    title="Previous song">
                    |◀
                </button>

                <button type="button"
                    id="playerPlay"
                    class="player-main-button"
                    aria-label="Play">
                    ▶
                </button>

                <button type="button"
                    id="playerNext"
                    aria-label="Next song"
                    title="Next song">
                    ▶|
                </button>
            </div>

            <div class="everus-player-progress">
                <span id="playerCurrentTime">0:00</span>

                <input
                    type="range"
                    id="playerSeek"
                    min="0"
                    max="100"
                    value="0"
                    step="0.1"
                    aria-label="Song playback position"
                >

                <span id="playerDuration">0:00</span>
            </div>
        `;

        const gridParent = elements.grid.parentElement;

        if (gridParent) {
            gridParent.insertBefore(
                playerContainer,
                elements.grid
            );
        }

        $("playerPlay").addEventListener(
            "click",
            togglePlayback
        );

        $("playerPrevious").addEventListener(
            "click",
            playPrevious
        );

        $("playerNext").addEventListener(
            "click",
            playNext
        );

        $("playerSeek").addEventListener("input", event => {
            if (
                Number.isFinite(playerAudio.duration) &&
                playerAudio.duration > 0
            ) {
                playerAudio.currentTime =
                    (Number(event.target.value) / 100) *
                    playerAudio.duration;
            }
        });

        playerAudio.addEventListener(
            "timeupdate",
            updatePlayerProgress
        );

        playerAudio.addEventListener(
            "loadedmetadata",
            updatePlayerProgress
        );

        playerAudio.addEventListener("ended", playNext);

        playerAudio.addEventListener("play", () => {
            $("playerPlay").textContent = "Ⅱ";
            $("playerPlay").setAttribute("aria-label", "Pause");
        });

        playerAudio.addEventListener("pause", () => {
            $("playerPlay").textContent = "▶";
            $("playerPlay").setAttribute("aria-label", "Play");
        });

        playerAudio.addEventListener("error", () => {
            showToast("Unable to play this audio file.");
        });
    }

    function updatePlayerProgress() {
        if (!$("playerSeek")) return;

        const duration = playerAudio.duration || 0;
        const current = playerAudio.currentTime || 0;

        $("playerCurrentTime").textContent = formatTime(current);
        $("playerDuration").textContent = formatTime(duration);

        $("playerSeek").value = duration
            ? (current / duration) * 100
            : 0;
    }

    function togglePlayback() {
        if (!playerAudio.src) {
            const firstSong = getAudioSongs()[0];

            if (firstSong) {
                playSong(firstSong.id);
            } else {
                showToast("Upload a song to start playing.");
            }

            return;
        }

        if (playerAudio.paused) {
            playerAudio.play().catch(() => {
                showToast("Unable to resume playback.");
            });
        } else {
            playerAudio.pause();
        }
    }

    function playNext() {
        if (!playerQueue.length) return;

        const nextIndex =
            (currentSongIndex + 1) % playerQueue.length;

        playSong(playerQueue[nextIndex].id);
    }

    function playPrevious() {
        if (!playerQueue.length) return;

        if (playerAudio.currentTime > 3) {
            playerAudio.currentTime = 0;
            return;
        }

        const previousIndex =
            (currentSongIndex - 1 + playerQueue.length) %
            playerQueue.length;

        playSong(playerQueue[previousIndex].id);
    }

    function stopPlayerForSong(id) {
        if (
            currentSongIndex < 0 ||
            playerQueue[currentSongIndex]?.id !== id
        ) {
            return;
        }

        playerAudio.pause();
        playerAudio.removeAttribute("src");
        playerAudio.load();

        if (currentObjectURL) {
            URL.revokeObjectURL(currentObjectURL);
            currentObjectURL = null;
        }

        currentSongIndex = -1;
        playerQueue = [];

        $("playerSongTitle").textContent = "Our soundtrack";
        $("playerSongArtist").textContent = "Choose a song to begin";

        updatePlayerProgress();
    }

    /* =====================================
       STATISTICS
    ===================================== */

    function updateStatistics() {
        elements.totalSongs.textContent = songs.length;

        elements.favoriteSongs.textContent =
            songs.filter(song => song.favorite).length;

        elements.dedicatedSongs.textContent =
            songs.filter(song => song.dedication).length;
    }

    /* =====================================
       FEATURED SONG
    ===================================== */

    function updateFeaturedSong() {
        const featured = songs.find(
            song => song.id === featuredSongId
        );

        if (!featured) {
            elements.featuredTitle.textContent = songs.length
                ? "Choose a song for our story"
                : "Our story needs a soundtrack";

            elements.featuredArtist.textContent = songs.length
                ? "Select one of our songs to feature here."
                : "Add a song to make this space yours.";

            elements.changeFeatured.textContent = songs.length
                ? "Choose Featured Song"
                : "Add Our First Song";

            return;
        }

        elements.featuredTitle.textContent = featured.title;
        elements.featuredArtist.textContent = featured.artist;

        elements.changeFeatured.textContent =
            "Change Featured Song";
    }

    async function chooseFeaturedSong() {
        if (!songs.length) {
            openAddModal();
            return;
        }

        const choices = songs.map((song, index) =>
            `${index + 1}. ${song.title} — ${song.artist}`
        ).join("\n");

        const answer = window.prompt(
            "Enter the number of the song to feature:\n\n" +
            choices
        );

        if (answer === null || answer.trim() === "") return;

        const selectedIndex = Number(answer) - 1;

        if (
            !Number.isInteger(selectedIndex) ||
            selectedIndex < 0 ||
            selectedIndex >= songs.length
        ) {
            showToast("Please enter a valid song number.");
            return;
        }

        try {
            await saveFeaturedSong(songs[selectedIndex].id);

            showToast("Our featured song has been updated.");
        } catch (error) {
            console.error(error);
            showToast("Could not update the featured song.");
        }
    }

    /* =====================================
       FILTERING
    ===================================== */

    function getFilteredSongs() {
        const searchTerm = elements.search.value
            .trim()
            .toLowerCase();

        return songs.filter(song => {
            const searchable = [
                song.title,
                song.artist,
                song.reason,
                song.addedBy,
                song.dedication
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchable.includes(searchTerm);

            let matchesFilter = true;

            if (currentFilter === "favorite") {
                matchesFilter = song.favorite === true;
            }

            if (currentFilter === "dedicated") {
                matchesFilter = Boolean(song.dedication);
            }

            return matchesSearch && matchesFilter;
        });
    }

    /* =====================================
       AUDIO PLAY BUTTON
    ===================================== */

    function attachAudioPlayer(card, song) {
        if (!song.audioPath) return;

        const button = document.createElement("button");

        button.type = "button";
        button.className = "song-play-button";
        button.textContent = "▶ Play Song";

        button.addEventListener("click", () => {
            playSong(song.id);
        });

        const body = card.querySelector(".song-card-body");

        if (body) {
            body.insertBefore(
                button,
                body.firstChild.nextSibling
            );
        }
    }

    /* =====================================
       SONG CARDS
    ===================================== */

    function createSongCard(song) {
        const card = document.createElement("article");
        card.className = "song-card";

        const art = document.createElement("div");
        art.className = "song-card-art";

        const icon = document.createElement("span");
        icon.textContent = "♫";

        const label = document.createElement("small");
        label.textContent = "EVERUS";

        art.append(icon, label);

        const body = document.createElement("div");
        body.className = "song-card-body";

        const title = document.createElement("h3");
        title.className = "song-card-title";
        title.textContent = escapeText(song.title);

        const artist = document.createElement("p");
        artist.className = "song-card-artist";
        artist.textContent = escapeText(song.artist);

        body.append(title, artist);

        if (song.reason) {
            const reason = document.createElement("p");
            reason.className = "song-card-reason";
            reason.textContent = escapeText(song.reason);

            body.appendChild(reason);
        }

        const meta = document.createElement("div");
        meta.className = "song-card-meta";

        if (song.favorite) {
            const favouriteTag = document.createElement("span");
            favouriteTag.className = "song-tag";
            favouriteTag.textContent = "♥ Favourite";

            meta.appendChild(favouriteTag);
        }

        if (song.dedication) {
            const dedicationTag = document.createElement("span");
            dedicationTag.className = "song-tag";

            dedicationTag.textContent = "For " +
                (song.dedication === "Both"
                    ? "Both of Us"
                    : song.dedication);

            meta.appendChild(dedicationTag);
        }

        const addedTag = document.createElement("span");
        addedTag.className = "song-tag";
        addedTag.textContent =
            "By " + (song.addedBy || "Unknown");

        meta.appendChild(addedTag);
        body.appendChild(meta);

        attachAudioPlayer(card, song);

        const actions = document.createElement("div");
        actions.className = "song-card-actions";

        const group = document.createElement("div");
        group.className = "song-action-group";

        const favoriteButton = document.createElement("button");
        favoriteButton.type = "button";
        favoriteButton.className =
            "song-action-btn" +
            (song.favorite ? " favorite" : "");

        favoriteButton.textContent =
            song.favorite ? "♥" : "♡";

        favoriteButton.setAttribute(
            "aria-label",
            song.favorite
                ? "Remove from favourites"
                : "Add to favourites"
        );

        favoriteButton.addEventListener("click", () => {
            toggleFavorite(song.id);
        });

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "song-action-btn";
        editButton.textContent = "✎";
        editButton.setAttribute("aria-label", "Edit song");

        editButton.addEventListener("click", () => {
            openEditModal(song.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "song-action-btn";
        deleteButton.textContent = "×";
        deleteButton.setAttribute("aria-label", "Delete song");

        deleteButton.addEventListener("click", () => {
            deleteSong(song.id);
        });

        group.append(
            favoriteButton,
            editButton,
            deleteButton
        );

        actions.appendChild(group);

        if (song.link) {
            const openLink = document.createElement("a");

            openLink.className = "song-open-link";
            openLink.href = song.link;
            openLink.target = "_blank";
            openLink.rel = "noopener noreferrer";
            openLink.textContent = "Open Song ↗";

            actions.appendChild(openLink);
        }

        body.appendChild(actions);

        card.append(art, body);

        return card;
    }

    function renderSongs() {
        const filtered = getFilteredSongs();

        elements.grid.innerHTML = "";

        elements.empty.style.display =
            filtered.length ? "none" : "block";

        if (!filtered.length) {
            const hasSongs = songs.length > 0;

            const heading = elements.empty.querySelector("h3");
            const paragraph = elements.empty.querySelector("p");
            const button = elements.empty.querySelector("button");

            if (heading) {
                heading.textContent = hasSongs
                    ? "No matching songs"
                    : "Our soundtrack starts here";
            }

            if (paragraph) {
                paragraph.textContent = hasSongs
                    ? "Try another search or filter to find a song."
                    : "Add the songs that make you smile, bring back memories, or remind you of each other.";
            }

            if (button) {
                button.style.display =
                    hasSongs ? "none" : "inline-flex";
            }

            return;
        }

        const emptyButton =
            elements.empty.querySelector("button");

        if (emptyButton) {
            emptyButton.style.display = "inline-flex";
        }

        filtered.forEach(song => {
            elements.grid.appendChild(
                createSongCard(song)
            );
        });
    }

    /* =====================================
       DEDICATIONS
    ===================================== */

    function renderDedications() {
        const dedicatedSongs = songs.filter(
            song => song.dedication
        );

        elements.dedications.innerHTML = "";

        elements.dedicationsEmpty.style.display =
            dedicatedSongs.length ? "none" : "block";

        dedicatedSongs.forEach(song => {
            const card = document.createElement("article");
            card.className = "dedication-card";

            const label = document.createElement("span");
            label.className = "dedication-label";

            label.textContent = "A SONG FOR " +
                (song.dedication === "Both"
                    ? "BOTH OF US"
                    : song.dedication.toUpperCase());

            const title = document.createElement("h3");
            title.textContent = escapeText(song.title);

            const artist = document.createElement("p");
            artist.textContent = "By " + escapeText(song.artist);

            const message = document.createElement("p");
            message.textContent =
                song.reason || "A little melody, a little love.";

            const author = document.createElement("small");
            author.textContent =
                "Dedicated by " + (song.addedBy || "Unknown");

            card.append(
                label,
                title,
                artist,
                message,
                author
            );

            elements.dedications.appendChild(card);
        });
    }

    /* =====================================
       REFRESH
    ===================================== */

    function refreshInterface() {
        updateStatistics();
        updateFeaturedSong();
        renderSongs();
        renderDedications();
    }

    /* =====================================
       MODAL
    ===================================== */

    function openAddModal() {
        if (saving) return;

        elements.form.reset();

        elements.id.value = "";
        elements.modalTitle.textContent = "Add a Song";
        elements.addedBy.value = memberName;
        elements.favorite.checked = false;

        elements.file.value = "";

        resetUploadProgress();

        elements.modal.classList.add("open");
        document.body.style.overflow = "hidden";

        setTimeout(() => elements.title.focus(), 100);
    }

    function closeSongModal() {
        if (saving) return;

        elements.modal.classList.remove("open");
        document.body.style.overflow = "";

        elements.form.reset();
        elements.id.value = "";

        resetUploadProgress();
    }

    function openEditModal(id) {
        if (saving) return;

        const song = songs.find(item => item.id === id);

        if (!song) return;

        elements.id.value = song.id;
        elements.title.value = song.title;
        elements.artist.value = song.artist;
        elements.link.value = song.link || "";
        elements.reason.value = song.reason || "";
        elements.addedBy.value = song.addedBy || memberName;
        elements.dedication.value = song.dedication || "";
        elements.favorite.checked = Boolean(song.favorite);

        elements.file.value = "";

        resetUploadProgress();

        if (song.audioPath && elements.fileName) {
            elements.fileName.textContent =
                "Existing audio: " +
                (song.audioName || "Uploaded song");

            elements.fileName.hidden = false;
        }

        elements.modalTitle.textContent = "Edit Song";

        elements.modal.classList.add("open");
        document.body.style.overflow = "hidden";

        setTimeout(() => elements.title.focus(), 100);
    }

    /* =====================================
       AUDIO FILE SELECTION
    ===================================== */

    elements.file.addEventListener("change", () => {
        const file = elements.file.files[0];

        resetUploadProgress();

        if (!file) return;

        if (!/\.(mp3|m4a|wav|aac|ogg)$/i.test(file.name)) {
            showToast(
                "Please select an MP3, M4A, WAV, AAC or OGG file."
            );

            elements.file.value = "";
            return;
        }

        if (file.size > MAX_AUDIO_SIZE) {
            showToast(
                "Audio files must be 1 GB or smaller."
            );

            elements.file.value = "";
            return;
        }

        if (elements.fileName) {
            elements.fileName.textContent =
                "Selected: " + file.name +
                " (" +
                (file.size / 1024 / 1024).toFixed(2) +
                " MB)";

            elements.fileName.hidden = false;
        }

        updateUploadProgress(
            0,
            "Ready to upload your audio."
        );
    });

    /* =====================================
       SAVE SONG
    ===================================== */

    async function handleFormSubmit(event) {
        event.preventDefault();

        if (saving) return;

        const title = elements.title.value.trim();
        const artist = elements.artist.value.trim();
        const link = elements.link.value.trim();

        if (!title || !artist) {
            showToast("Please enter the song title and artist.");
            return;
        }

        if (!isValidSongLink(link)) {
            showToast(
                "Please enter a valid HTTP or HTTPS song link."
            );

            elements.link.focus();
            return;
        }

        const existingId = elements.id.value;

        const existingSong = existingId
            ? songs.find(song => song.id === existingId)
            : null;

        if (existingId && !existingSong) {
            showToast("This song could not be found. Refresh and try again.");
            return;
        }

        const selectedFile = elements.file.files[0] || null;

        const songId = existingSong?.id || createId();

        const songData = {
            id: songId,
            title,
            artist,
            link: getSafeSongLink(link),
            reason: elements.reason.value.trim(),
            addedBy: elements.addedBy.value,
            dedication: elements.dedication.value,
            favorite: elements.favorite.checked,

            audioPath: existingSong?.audioPath || null,
            audioName: existingSong?.audioName || null,
            audioType: existingSong?.audioType || null,
            audioSize: existingSong?.audioSize || null,

            createdBy: existingSong?.createdBy || currentUser.id
        };

        let newAudioPath = null;
        let oldAudioPath = null;

        setSavingState(true);

        try {
            /* Upload replacement audio first. */

            if (selectedFile) {
                const uploaded = await uploadAudioFile(
                    selectedFile,
                    songId
                );

                newAudioPath = uploaded.path;

                songData.audioPath = uploaded.path;
                songData.audioName = uploaded.name;
                songData.audioType = uploaded.type;
                songData.audioSize = uploaded.size;

                oldAudioPath = existingSong?.audioPath || null;
            }

            /* Save the shared song record. */

            await saveSongRecord(songData, !existingSong);

            /* Replace the old file only after the new record saves. */

            if (oldAudioPath && oldAudioPath !== newAudioPath) {
                try {
                    await deleteStoredAudio(oldAudioPath);
                } catch (cleanupError) {
                    console.error(
                        "Old audio could not be removed:",
                        cleanupError
                    );
                }
            }

            await loadSongs();

            closeModalAfterSave();

            showToast(
                existingSong
                    ? "Song updated successfully."
                    : "A new song joined our soundtrack."
            );

        } catch (error) {
            console.error("Could not save song:", error);

            if (newAudioPath) {
                try {
                    await deleteStoredAudio(newAudioPath);
                } catch (cleanupError) {
                    console.error(
                        "Uploaded file cleanup failed:",
                        cleanupError
                    );
                }
            }

            showToast(
                error.message || "Unable to save this song."
            );

        } finally {
            setSavingState(false);
        }
    }

    function closeModalAfterSave() {
        elements.modal.classList.remove("open");
        document.body.style.overflow = "";

        elements.form.reset();
        elements.id.value = "";

        resetUploadProgress();
    }

    /* =====================================
       FAVOURITES
    ===================================== */

    async function toggleFavorite(id) {
        const song = songs.find(item => item.id === id);

        if (!song) return;

        const updatedSong = {
            ...song,
            favorite: !song.favorite
        };

        try {
            await saveSongRecord(updatedSong, false);

            songs = songs.map(item =>
                item.id === id ? updatedSong : item
            );

            refreshInterface();

            showToast("Favourite songs updated.");

        } catch (error) {
            console.error(error);
            showToast("Could not update this favourite.");
        }
    }

    /* =====================================
       DELETE SONG
    ===================================== */

    async function deleteSong(id) {
        const song = songs.find(item => item.id === id);

        if (!song) return;

        const confirmed = window.confirm(
            `Remove "${song.title}" from our Music Room?`
        );

        if (!confirmed) return;

        try {
            const { error } = await supabase
                .from("couple_content")
                .delete()
                .eq("id", song.id)
                .eq("couple_id", coupleId)
                .eq("section", SECTION);

            if (error) throw error;

            songs = songs.filter(item => item.id !== id);

            if (featuredSongId === id) {
                try {
                    await saveFeaturedSong(null);
                } catch (error) {
                    console.error(
                        "Featured song cleanup failed:",
                        error
                    );
                }
            }

            stopPlayerForSong(id);

            if (song.audioPath) {
                try {
                    await deleteStoredAudio(song.audioPath);
                } catch (error) {
                    console.error(
                        "Audio object cleanup failed:",
                        error
                    );

                    showToast(
                        "Song deleted, but its audio file could not be removed."
                    );
                }
            }

            refreshInterface();

            showToast("Song removed from our collection.");

        } catch (error) {
            console.error("Could not delete song:", error);
            showToast("Unable to remove this song.");
        }
    }

    /* =====================================
       FILTERS
    ===================================== */

    function setFilter(filter) {
        if (!["all", "favorite", "dedicated"].includes(filter)) {
            return;
        }

        currentFilter = filter;

        document.querySelectorAll(".music-filter").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.filter === filter
            );
        });

        renderSongs();
    }

    /* =====================================
       REALTIME SYNCHRONIZATION
    ===================================== */

    function subscribeToMusicChanges() {
        if (currentRealtimeChannel) {
            supabase.removeChannel(currentRealtimeChannel);
        }

        currentRealtimeChannel = supabase
            .channel("everus-music-" + coupleId)

            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "couple_content",
                    filter: "couple_id=eq." + coupleId
                },
                async payload => {
                    const row =
                        payload.new || payload.old || {};

                    if (
                        row.section !== SECTION &&
                        row.section !== SETTINGS_SECTION
                    ) {
                        return;
                    }

                    try {
                        await loadSongs();
                    } catch (error) {
                        console.error(
                            "Music realtime refresh failed:",
                            error
                        );
                    }
                }
            )

            .subscribe(status => {
                console.log(
                    "EverUs Music realtime:",
                    status
                );
            });
    }

    /* =====================================
       EVENT LISTENERS
    ===================================== */

    elements.openModal.addEventListener(
        "click",
        openAddModal
    );

    elements.emptyAdd.addEventListener(
        "click",
        openAddModal
    );

    elements.closeModal.addEventListener(
        "click",
        closeSongModal
    );

    elements.closeOverlay.addEventListener(
        "click",
        closeSongModal
    );

    elements.cancel.addEventListener(
        "click",
        closeSongModal
    );

    elements.form.addEventListener(
        "submit",
        handleFormSubmit
    );

    elements.search.addEventListener(
        "input",
        renderSongs
    );

    elements.filters.addEventListener("click", event => {
        const button = event.target.closest(".music-filter");

        if (!button) return;

        setFilter(button.dataset.filter);
    });

    elements.changeFeatured.addEventListener(
        "click",
        chooseFeaturedSong
    );

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            elements.modal.classList.contains("open") &&
            !saving
        ) {
            closeSongModal();
        }
    });

    window.addEventListener("beforeunload", () => {
        if (currentUpload) {
            currentUpload.abort();
        }

        if (currentObjectURL) {
            URL.revokeObjectURL(currentObjectURL);
        }
    });

    /* =====================================
       INITIALIZE
    ===================================== */

    async function initialize() {
        if (loading) return;

        loading = true;

        createMusicPlayer();

        elements.grid.innerHTML = "";
        elements.empty.style.display = "block";

        const heading = elements.empty.querySelector("h3");

        if (heading) {
            heading.textContent = "Loading our soundtrack...";
        }

        try {
            await initializeAuthentication();

            await loadSongs();

            subscribeToMusicChanges();

            console.log(
                "EverUs Music Room connected to Supabase."
            );

        } catch (error) {
            console.error(
                "EverUs Music Room initialization failed:",
                error
            );

            if (heading) {
                heading.textContent = "Our Music Room could not load";
            }

            showToast(
                error.message ||
                "Could not connect to our shared Music Room."
            );

        } finally {
            loading = false;
        }
    }

    await initialize();

});
