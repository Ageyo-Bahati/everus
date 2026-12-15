
/* =========================================
   EVERUS — MEMORIES MIGRATION ENGINE
   Copies local IndexedDB data to Supabase.
   Original local records are never deleted.
========================================= */

(function () {
    "use strict";

    const DB_NAME = "EverUsMemoriesDB";
    const DB_VERSION = 4;

    const MEMORY_STORE = "memories";
    const ALBUM_STORE = "albums";

    const STORAGE_BUCKET = "everus-memories";

    const elements = {
        albumCount: document.getElementById("albumCount"),
        memoryCount: document.getElementById("memoryCount"),
        photoCount: document.getElementById("photoCount"),
        videoCount: document.getElementById("videoCount"),
        missingCount: document.getElementById("missingCount"),
        totalSize: document.getElementById("totalSize"),

        accountStatus: document.getElementById("accountStatus"),
        coupleStatus: document.getElementById("coupleStatus"),
        databaseStatus: document.getElementById("databaseStatus"),
        migrationStatus: document.getElementById("migrationStatus"),

        refreshPreview: document.getElementById("refreshPreview"),
        startMigration: document.getElementById("startMigration"),

        progressSection: document.getElementById("progressSection"),
        progressFill: document.getElementById("progressFill"),
        progressMessage: document.getElementById("progressMessage"),
        progressPercent: document.getElementById("progressPercent"),

        migrationLog: document.getElementById("migrationLog")
    };

    let database = null;
    let currentUser = null;
    let coupleId = null;

    let localAlbums = [];
    let localMemories = [];

    let previewReady = false;
    let migrationRunning = false;

    function setText(element, value) {
        if (element) element.textContent = value;
    }

    function log(message, type) {
        elements.migrationLog.style.display = "block";

        const entry = document.createElement("div");
        entry.className = "log-entry";

        if (type === "success") {
            entry.classList.add("log-success");
        }

        if (type === "error") {
            entry.classList.add("log-error");
        }

        entry.textContent = message;
        elements.migrationLog.appendChild(entry);

        elements.migrationLog.scrollTop =
            elements.migrationLog.scrollHeight;
    }

    function showProgress(percent, message) {
        const safePercent = Math.max(0, Math.min(100, percent));

        elements.progressSection.style.display = "block";
        elements.progressFill.style.width = safePercent + "%";

        setText(elements.progressPercent, Math.round(safePercent) + "%");
        setText(elements.progressMessage, message);
    }

    function formatBytes(bytes) {
        if (!bytes || bytes <= 0) return "0 B";

        const units = ["B", "KB", "MB", "GB"];

        const index = Math.min(
            Math.floor(Math.log(bytes) / Math.log(1024)),
            units.length - 1
        );

        return (
            (bytes / Math.pow(1024, index)).toFixed(2) +
            " " +
            units[index]
        );
    }

    function isVideo(item) {
        const type = String(
            item?.type || item?.mimeType || ""
        ).toLowerCase();

        return type.startsWith("video/") || type === "video";
    }

    function getMedia(memory) {
        if (Array.isArray(memory?.media)) {
            return memory.media;
        }

        if (memory?.file) {
            return [{
                id: memory.id + "-legacy",
                file: memory.file,
                type: memory.type || memory.file.type,
                name: memory.name || memory.file.name,
                size: memory.size || memory.file.size,
                mimeType: memory.mimeType || memory.file.type
            }];
        }

        return [];
    }

    function getDateValue(value) {
        if (!value) {
            return new Date().toISOString().slice(0, 10);
        }

        // Preserve date-only values without timezone conversion.
        if (
            typeof value === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(value)
        ) {
            return value;
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return new Date().toISOString().slice(0, 10);
        }

        return date.toISOString().slice(0, 10);
    }

    function getTimestamp(value) {
        if (!value) return new Date().toISOString();

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return new Date().toISOString();
        }

        return date.toISOString();
    }

    function sanitizeFilename(filename) {
        const cleaned = String(filename || "memory-file")
            .normalize("NFKD")
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .replace(/_+/g, "_")
            .replace(/^[_\.]+|[_\.]+$/g, "")
            .slice(0, 120);

        return cleaned || "memory-file";
    }

    function getMediaType(item) {
        return isVideo(item) ? "video" : "photo";
    }

    // Open existing database without creating or upgrading it.
    function openLocalDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME);

            request.onsuccess = () => {
                const db = request.result;

                if (db.version !== DB_VERSION) {
                    db.close();

                    reject(
                        new Error(
                            "Unexpected Memories database version. " +
                            "Expected version " + DB_VERSION + "."
                        )
                    );

                    return;
                }

                if (
                    !db.objectStoreNames.contains(MEMORY_STORE) ||
                    !db.objectStoreNames.contains(ALBUM_STORE)
                ) {
                    db.close();

                    reject(
                        new Error(
                            "Required local Memories stores were not found."
                        )
                    );

                    return;
                }

                if (database) {
                    database.close();
                }

                database = db;

                database.onversionchange = () => {
                    database.close();
                    database = null;
                };

                resolve(db);
            };

            request.onerror = () => {
                reject(
                    request.error ||
                    new Error("Could not open the local Memories database.")
                );
            };

            request.onupgradeneeded = () => {
                request.transaction.abort();

                reject(
                    new Error(
                        "The local database does not exist at version 4. " +
                        "Open the existing Memories page first."
                    )
                );
            };

            request.onblocked = () => {
                reject(
                    new Error(
                        "The local database is busy. Close other Memories tabs and retry."
                    )
                );
            };
        });
    }

    function readStore(storeName) {
        return new Promise((resolve, reject) => {
            if (!database) {
                reject(new Error("Local database is not open."));
                return;
            }

            const transaction = database.transaction(
                storeName,
                "readonly"
            );

            const request = transaction
                .objectStore(storeName)
                .getAll();

            request.onsuccess = () => {
                resolve(request.result || []);
            };

            request.onerror = () => {
                reject(
                    request.error ||
                    new Error("Could not read " + storeName + ".")
                );
            };
        });
    }

    async function loadLocalData() {
        await openLocalDatabase();

        const results = await Promise.all([
            readStore(ALBUM_STORE),
            readStore(MEMORY_STORE)
        ]);

        localAlbums = results[0];
        localMemories = results[1];

        setText(elements.databaseStatus, "Connected — version 4");

        return {
            albums: localAlbums,
            memories: localMemories
        };
    }

    async function checkAccount() {
        const client = window.everUsSupabase;

        if (!client) {
            throw new Error(
                "Supabase is not initialized. Check js/config.js."
            );
        }

        const { data, error } = await client.auth.getUser();

        if (error) throw error;

        if (!data?.user) {
            throw new Error("You are not signed in to EverUs.");
        }

        currentUser = data.user;

        const { data: membership, error: membershipError } =
            await client
                .from("couple_members")
                .select("couple_id, display_name, member_role")
                .eq("user_id", currentUser.id)
                .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership?.couple_id) {
            throw new Error(
                "Your account is not connected to an EverUs couple space."
            );
        }

        coupleId = membership.couple_id;

        window.everUsCoupleId = coupleId;
        window.everUsCurrentUser = currentUser;
        window.everUsMembership = membership;

        setText(
            elements.accountStatus,
            membership.display_name + " — " + currentUser.email
        );

        setText(
            elements.coupleStatus,
            "Connected — " + coupleId
        );

        return membership;
    }

    function calculatePreview() {
        let photos = 0;
        let videos = 0;
        let missing = 0;
        let totalBytes = 0;

        localMemories.forEach(memory => {
            getMedia(memory).forEach(item => {
                if (isVideo(item)) {
                    videos++;
                } else {
                    photos++;
                }

                const file = item?.file;

                if (!(file instanceof Blob)) {
                    missing++;
                    return;
                }

                totalBytes += file.size || 0;
            });
        });

        setText(elements.albumCount, localAlbums.length);
        setText(elements.memoryCount, localMemories.length);
        setText(elements.photoCount, photos);
        setText(elements.videoCount, videos);
        setText(elements.missingCount, missing);
        setText(elements.totalSize, formatBytes(totalBytes));

        return {
            albums: localAlbums.length,
            memories: localMemories.length,
            photos,
            videos,
            missing,
            totalBytes
        };
    }

    async function refreshPreview() {
        if (migrationRunning) return;

        previewReady = false;
        elements.startMigration.disabled = true;

        setText(
            elements.migrationStatus,
            "Inspecting local collection..."
        );

        try {
            await checkAccount();
            await loadLocalData();

            const preview = calculatePreview();

            previewReady = preview.missing === 0;

            if (preview.missing > 0) {
                setText(
                    elements.migrationStatus,
                    "Review required — missing media"
                );

                log(
                    preview.missing +
                    " media item(s) have no available local file.",
                    "error"
                );
            } else {
                setText(elements.migrationStatus, "Preview ready");

                elements.startMigration.disabled = false;

                log(
                    "Preview complete. Your local records are ready for migration.",
                    "success"
                );
            }

            if (
                preview.albums === 0 &&
                preview.memories === 0
            ) {
                setText(
                    elements.migrationStatus,
                    "No local memories found"
                );

                elements.startMigration.disabled = true;
                previewReady = false;
            }

        } catch (error) {
            console.error("EverUs migration preview:", error);

            setText(elements.migrationStatus, "Preview failed");
            setText(elements.databaseStatus, "Not ready");

            elements.startMigration.disabled = true;

            log(
                error.message || "Could not inspect local data.",
                "error"
            );
        }
    }

    function getValidAlbumId(memory, albumIds) {
        const id = memory?.albumId;

        if (!id || id === "all") return null;

        const normalizedId = String(id);

        return albumIds.has(normalizedId)
            ? normalizedId
            : null;
    }

    async function upsertAlbum(album) {
        const row = {
            id: String(album.id),
            couple_id: coupleId,
            name: String(album.name || "Untitled album"),
            description: String(album.description || ""),
            created_by: currentUser.id,
            created_at: getTimestamp(album.createdAt),
            updated_at: getTimestamp(
                album.updatedAt || album.createdAt
            )
        };

        const { error } = await window.everUsSupabase
            .from("memory_albums")
            .upsert(row, {
                onConflict: "id,couple_id"
            });

        if (error) throw error;
    }

    async function upsertMemory(memory, albumIds) {
        const row = {
            id: String(memory.id),
            couple_id: coupleId,
            caption: String(memory.caption || ""),
            memory_date: getDateValue(memory.date),
            album_id: getValidAlbumId(memory, albumIds),
            created_by: currentUser.id,
            created_at: getTimestamp(memory.createdAt),
            updated_at: getTimestamp(
                memory.updatedAt || memory.createdAt
            )
        };

        const { error } = await window.everUsSupabase
            .from("memories")
            .upsert(row, {
                onConflict: "id,couple_id"
            });

        if (error) throw error;
    }

    async function uploadMedia(memory, item, sortOrder) {
        const file = item?.file;

        if (!(file instanceof Blob)) {
            throw new Error(
                "The original media file is unavailable: " +
                (item?.name || item?.id || "unnamed file")
            );
        }

        const mediaId = String(
            item.id || (memory.id + "-media-" + sortOrder)
        );

        const filename = sanitizeFilename(
            item.name || file.name || "memory-file"
        );

        const storagePath =
            coupleId + "/" +
            String(memory.id) + "/" +
            mediaId + "-" + filename;

        const mimeType =
            item.mimeType ||
            file.type ||
            "application/octet-stream";

        // Upload the actual file to the private Storage bucket.
        const { error: uploadError } =
            await window.everUsSupabase.storage
                .from(STORAGE_BUCKET)
                .upload(storagePath, file, {
                    upsert: true,
                    contentType: mimeType,
                    cacheControl: "3600"
                });

        if (uploadError) throw uploadError;

        // Save metadata after the Storage upload succeeds.
        const row = {
            id: mediaId,
            memory_id: String(memory.id),
            couple_id: coupleId,
            storage_path: storagePath,
            media_type: getMediaType(item),
            file_name: filename,
            mime_type: mimeType,
            file_size: file.size || item.size || 0,
            sort_order: sortOrder,
            created_by: currentUser.id,
            created_at: getTimestamp(memory.createdAt)
        };

        const { error: metadataError } =
            await window.everUsSupabase
                .from("memory_media")
                .upsert(row, {
                    onConflict: "id"
                });

        if (metadataError) throw metadataError;
    }

    async function migrateAll() {
        if (migrationRunning || !previewReady) return;

        migrationRunning = true;

        elements.startMigration.disabled = true;
        elements.refreshPreview.disabled = true;

        elements.migrationLog.innerHTML = "";
        elements.migrationLog.style.display = "block";

        setText(
            elements.migrationStatus,
            "Migration in progress"
        );

        const report = {
            albumsSucceeded: 0,
            albumsFailed: 0,
            memoriesSucceeded: 0,
            memoriesFailed: 0,
            mediaSucceeded: 0,
            mediaFailed: 0
        };

        try {
            // Verify the account again before any writes.
            await checkAccount();
            await loadLocalData();

            const albumIds = new Set(
                localAlbums.map(album => String(album.id))
            );

            const successfulAlbumIds = new Set();
            const successfulMemoryIds = new Set();

            const totalSteps =
                localAlbums.length +
                localMemories.length +
                localMemories.reduce(
                    (total, memory) =>
                        total + getMedia(memory).length,
                    0
                );

            let completed = 0;

            function advance(message) {
                completed++;

                const percentage = totalSteps
                    ? (completed / totalSteps) * 100
                    : 100;

                showProgress(percentage, message);
            }

            // STEP 1: ALBUMS
            log("Starting album transfer...");

            for (const album of localAlbums) {
                try {
                    await upsertAlbum(album);

                    successfulAlbumIds.add(String(album.id));
                    report.albumsSucceeded++;

                    log(
                        "Album transferred: " + album.name,
                        "success"
                    );

                } catch (error) {
                    report.albumsFailed++;

                    log(
                        "Album failed (" +
                        album.name +
                        "): " +
                        error.message,
                        "error"
                    );
                }

                advance("Transferring albums...");
            }

            // STEP 2: MEMORIES
            log("Starting memory transfer...");

            for (const memory of localMemories) {
                try {
                    const albumId = getValidAlbumId(
                        memory,
                        albumIds
                    );

                    if (
                        albumId &&
                        !successfulAlbumIds.has(albumId)
                    ) {
                        throw new Error(
                            "The associated album was not transferred."
                        );
                    }

                    await upsertMemory(memory, albumIds);

                    successfulMemoryIds.add(
                        String(memory.id)
                    );

                    report.memoriesSucceeded++;

                    log(
                        "Memory transferred: " +
                        (memory.caption || memory.id),
                        "success"
                    );

                } catch (error) {
                    report.memoriesFailed++;

                    log(
                        "Memory failed (" +
                        memory.id +
                        "): " +
                        error.message,
                        "error"
                    );
                }

                advance("Transferring memories...");
            }

            // STEP 3: MEDIA FILES AND METADATA
            log("Starting media transfer...");

            for (const memory of localMemories) {
                const media = getMedia(memory);

                for (let index = 0; index < media.length; index++) {
                    const item = media[index];

                    if (
                        !successfulMemoryIds.has(
                            String(memory.id)
                        )
                    ) {
                        report.mediaFailed++;

                        log(
                            "Media skipped because its parent memory failed: " +
                            (item.name || item.id),
                            "error"
                        );

                        advance("Checking media...");
                        continue;
                    }

                    try {
                        await uploadMedia(
                            memory,
                            item,
                            index
                        );

                        report.mediaSucceeded++;

                        log(
                            "Media uploaded: " +
                            (item.name || item.id),
                            "success"
                        );

                    } catch (error) {
                        report.mediaFailed++;

                        log(
                            "Media failed (" +
                            (item.name || item.id) +
                            "): " +
                            error.message,
                            "error"
                        );
                    }

                    advance("Uploading photos and videos...");
                }
            }

            const failed =
                report.albumsFailed +
                report.memoriesFailed +
                report.mediaFailed;

            showProgress(
                100,
                failed === 0
                    ? "Transfer finished."
                    : "Transfer finished with errors."
            );

            if (failed === 0) {
                setText(
                    elements.migrationStatus,
                    "Migration completed"
                );

                log(
                    "All albums, memories and media were transferred successfully.",
                    "success"
                );

            } else {
                setText(
                    elements.migrationStatus,
                    "Completed with " + failed + " error(s)"
                );

                log(
                    "Some records need attention. Review the errors before retrying.",
                    "error"
                );
            }

            log(
                "FINAL REPORT — Albums: " +
                report.albumsSucceeded +
                " successful, " +
                report.albumsFailed +
                " failed."
            );

            log(
                "FINAL REPORT — Memories: " +
                report.memoriesSucceeded +
                " successful, " +
                report.memoriesFailed +
                " failed."
            );

            log(
                "FINAL REPORT — Media: " +
                report.mediaSucceeded +
                " successful, " +
                report.mediaFailed +
                " failed."
            );

            log(
                "Your original local IndexedDB records were not deleted.",
                "success"
            );

        } catch (error) {
            console.error("EverUs migration error:", error);

            setText(
                elements.migrationStatus,
                "Migration interrupted"
            );

            log(
                error.message ||
                "An unexpected migration error occurred.",
                "error"
            );

            log(
                "Refresh the preview and retry after resolving the error. " +
                "Your original local data remains untouched."
            );

        } finally {
            migrationRunning = false;

            elements.refreshPreview.disabled = false;

            // Require a fresh preview before another attempt.
            previewReady = false;
            elements.startMigration.disabled = true;
        }
    }

    elements.refreshPreview.addEventListener(
        "click",
        refreshPreview
    );

    elements.startMigration.addEventListener(
        "click",
        migrateAll
    );

    async function initialize() {
        setText(
            elements.accountStatus,
            "Checking account..."
        );

        setText(
            elements.coupleStatus,
            "Checking shared space..."
        );

        setText(
            elements.databaseStatus,
            "Checking local database..."
        );

        await refreshPreview();
    }

    initialize();

})();
