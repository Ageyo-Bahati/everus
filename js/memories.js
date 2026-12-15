
/* =========================================
   EVERUS — OUR MEMORIES
   Shared Supabase Gallery
   Original-quality photo and video uploads
   Owner-only editing and deletion
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  const supabase = window.everUsSupabase;
  const BUCKET = "everus-memories";
  const $ = id => document.getElementById(id);

  const elements = {
    openForm: $("openMemoryForm"),
    emptyUpload: $("emptyUploadButton"),
    closeForm: $("closeMemoryForm"),
    cancelForm: $("cancelMemory"),
    modal: $("memoryModal"),
    backdrop: $("closeMemoryBackdrop"),
    form: $("memoryForm"),
    files: $("memoryFiles"),
    preview: $("memoryPreview"),
    caption: $("memoryCaption"),
    date: $("memoryDate"),
    album: $("memoryAlbum"),
    gallery: $("memoriesGallery"),
    total: $("totalMemories"),
    photos: $("totalPhotos"),
    videos: $("totalVideos"),
    albumCount: $("totalAlbums"),
    albumsGrid: $("albumsGrid"),
    createAlbum: $("createAlbumButton"),
    albumModal: $("albumModal"),
    closeAlbum: $("closeAlbumForm"),
    cancelAlbum: $("cancelAlbum"),
    albumBackdrop: $("closeAlbumBackdrop"),
    albumForm: $("albumForm"),
    albumName: $("albumName"),
    albumDescription: $("albumDescription"),
    filters: document.querySelectorAll(".gallery-filter"),
    sort: $("memorySort"),
    viewer: $("memoryViewer"),
    viewerContent: $("viewerContent"),
    viewerCaption: $("viewerCaption"),
    viewerClose: $("closeViewer"),
    viewerPrevious: $("previousMemory"),
    viewerNext: $("nextMemory"),
    slideshow: $("startSlideshow")
  };

  let currentUser = null;
  let coupleId = null;
  let memories = [];
  let albums = [];

  let activeFilter = "all";
  let activeAlbum = "all";

  let editingMemoryId = null;
  let existingMediaDraft = [];
  let newFiles = [];

  let viewerMemoryIndex = 0;
  let viewerMediaIndex = 0;

  let slideshowTimer = null;
  let previewURLs = [];
  let isSaving = false;
  let isLoading = false;
  let refreshPending = false;
  let realtimeChannel = null;

  /* =========================================
     HELPERS
  ========================================= */

  function createId() {
    return crypto.randomUUID();
  }

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function showMessage(message) {
    alert(message);
  }

  function formatDate(value) {
    if (!value) return "A special moment";

    const date = new Date(value + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
      return "A special moment";
    }

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function revokeURLs(urls) {
    urls.forEach(url => URL.revokeObjectURL(url));
    urls.length = 0;
  }

  function getMedia(memory) {
    return Array.isArray(memory.media) ? memory.media : [];
  }

  function isVideo(item) {
    return item.mediaType === "video" ||
      (item.mimeType || "").startsWith("video/");
  }

  function getAlbumName(id) {
    const album = albums.find(item => item.id === id);
    return album ? album.name : "All our memories";
  }

  function validMediaFile(file) {
    return file.type.startsWith("image/") ||
      file.type.startsWith("video/");
  }

  function safeFileName(name) {
    return String(name || "memory-file")
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 100);
  }

  function makeMediaItem(file) {
    return {
      id: createId(),
      file,
      mediaType: file.type.startsWith("video/") ? "video" : "photo",
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size
    };
  }

  function isMemoryOwner(memory) {
    return Boolean(
      memory &&
      currentUser &&
      memory.createdBy &&
      memory.createdBy === currentUser.id
    );
  }

  function getStoragePath(item) {
    return item.storagePath;
  }

  /* =========================================
     AUTHENTICATION
  ========================================= */

  async function initialiseAccount() {
    if (!supabase) {
      throw new Error("Supabase has not loaded. Check js/config.js.");
    }

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    currentUser = sessionData.session?.user;

    if (!currentUser) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const { data: membership, error } = await supabase
      .from("couple_members")
      .select("couple_id")
      .eq("user_id", currentUser.id)
      .single();

    if (error) throw error;

    coupleId = membership.couple_id;

    if (!coupleId) {
      throw new Error("Your EverUs couple space could not be found.");
    }
  }

  /* =========================================
     ALBUM DATA
  ========================================= */

  async function loadAlbums() {
    const { data, error } = await supabase
      .from("memory_albums")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    albums = (data || []).map(album => ({
      id: album.id,
      name: album.name,
      description: album.description || "",
      createdBy: album.created_by,
      createdAt: album.created_at
    }));
  }

  /* =========================================
     MEMORY DATA
  ========================================= */

  async function loadMemories() {
    const { data: memoryRows, error: memoryError } = await supabase
      .from("memories")
      .select("*")
      .eq("couple_id", coupleId)
      .order("memory_date", { ascending: false });

    if (memoryError) throw memoryError;

    const { data: mediaRows, error: mediaError } = await supabase
      .from("memory_media")
      .select("*")
      .eq("couple_id", coupleId)
      .order("sort_order", { ascending: true });

    if (mediaError) throw mediaError;

    const mediaByMemory = new Map();

    for (const row of mediaRows || []) {
      if (!mediaByMemory.has(row.memory_id)) {
        mediaByMemory.set(row.memory_id, []);
      }

      mediaByMemory.get(row.memory_id).push(row);
    }

    const paths = (mediaRows || [])
      .map(row => row.storage_path)
      .filter(Boolean);

    const signedUrls = {};

    if (paths.length) {
      const { data: signedData, error: signedError } =
        await supabase.storage
          .from(BUCKET)
          .createSignedUrls(paths, 3600);

      if (signedError) throw signedError;

      for (const item of signedData || []) {
        if (item.path && item.signedUrl && !item.error) {
          signedUrls[item.path] = item.signedUrl;
        } else if (item.error) {
          console.error("Memory media URL error:", item.path, item.error);
        }
      }
    }

    memories = (memoryRows || []).map(row => {
      const media = (mediaByMemory.get(row.id) || []).map(item => ({
        id: item.id,
        storagePath: item.storage_path,
        mediaType: item.media_type,
        fileName: item.file_name,
        mimeType: item.mime_type || "",
        fileSize: Number(item.file_size || 0),
        sortOrder: item.sort_order || 0,
        createdBy: item.created_by,
        url: signedUrls[item.storage_path] || ""
      }));

      return {
        id: row.id,
        caption: row.caption || "",
        date: row.memory_date,
        albumId: row.album_id || "all",
        createdBy: row.created_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        media
      };
    });
  }

  async function refreshData() {
    if (isLoading) {
      refreshPending = true;
      return;
    }

    isLoading = true;

    try {
      do {
        refreshPending = false;

        await Promise.all([
          loadAlbums(),
          loadMemories()
        ]);

        renderStats();
        renderAlbumOptions();
        renderAlbums();
        renderGallery();

      } while (refreshPending);

    } finally {
      isLoading = false;
    }
  }

  /* =========================================
     ORIGINAL FILE UPLOADS
     No compression or transcoding.
     Original selected File uploaded directly.
  ========================================= */

  async function uploadNewMedia(memoryId, files) {
    const uploaded = [];
    const metadata = [];

    try {
      for (let index = 0; index < files.length; index++) {
        const item = files[index];
        const mediaId = item.id || createId();

        const path =
          coupleId + "/" +
          memoryId + "/" +
          mediaId + "-" +
          safeFileName(item.file.name);

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, item.file, {
            contentType: item.file.type,
            upsert: false,
            cacheControl: "3600"
          });

        if (uploadError) throw uploadError;

        uploaded.push(path);

        metadata.push({
          id: mediaId,
          memory_id: memoryId,
          couple_id: coupleId,
          storage_path: path,
          media_type: item.mediaType,
          file_name: item.file.name,
          mime_type: item.file.type,
          file_size: item.file.size,
          sort_order: index,
          created_by: currentUser.id
        });
      }

      return { uploaded, metadata };

    } catch (error) {
      if (uploaded.length) {
        await supabase.storage.from(BUCKET).remove(uploaded);
      }

      throw error;
    }
  }

  async function deleteMediaItems(items) {
    if (!items.length) return;

    const ids = items.map(item => item.id);
    const paths = items.map(getStoragePath).filter(Boolean);

    if (ids.length) {
      const { error } = await supabase
        .from("memory_media")
        .delete()
        .in("id", ids)
        .eq("couple_id", coupleId);

      if (error) throw error;
    }

    if (paths.length) {
      const { error } = await supabase.storage
        .from(BUCKET)
        .remove(paths);

      if (error) {
        console.error("Storage cleanup warning:", error);
      }
    }
  }

  /* =========================================
     MEDIA PREVIEW
  ========================================= */

  function renderPreview() {
    revokeURLs(previewURLs);
    elements.preview.innerHTML = "";

    const total = existingMediaDraft.length + newFiles.length;

    if (!total) {
      elements.preview.innerHTML =
        "<p>Your selected photos and videos will appear here.</p>";
      return;
    }

    const heading = document.createElement("p");
    heading.textContent = total + " media item(s) in this memory.";
    elements.preview.appendChild(heading);

    const entries = [
      ...existingMediaDraft.map(item => ({
        item,
        source: "existing"
      })),
      ...newFiles.map((file, index) => ({
        item: {
          file,
          mediaType: file.type.startsWith("video/") ? "video" : "photo",
          mimeType: file.type
        },
        source: "new",
        index
      }))
    ];

    entries.forEach(entry => {
      const item = entry.item;
      const url = item.file
        ? URL.createObjectURL(item.file)
        : item.url;

      if (!url) return;

      if (item.file) previewURLs.push(url);

      const wrapper = document.createElement("div");
      wrapper.className = "memory-preview-item";
      wrapper.style.position = "relative";
      wrapper.style.minWidth = "0";

      const media = document.createElement(
        isVideo(item) ? "video" : "img"
      );

      media.src = url;
      media.style.width = "100%";
      media.style.height = "85px";
      media.style.objectFit = "cover";
      media.style.borderRadius = "7px";

      if (media.tagName === "VIDEO") {
        media.muted = true;
        media.playsInline = true;
        media.preload = "metadata";
      }

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Remove this media";
      remove.style.cssText =
        "position:absolute;top:4px;right:4px;" +
        "width:25px;height:25px;border:0;" +
        "border-radius:50%;background:#593b48;" +
        "color:white;font-size:18px;cursor:pointer;";

      remove.addEventListener("click", () => {
        if (entry.source === "existing") {
          existingMediaDraft = existingMediaDraft.filter(
            mediaItem => mediaItem.id !== item.id
          );
        } else {
          newFiles.splice(entry.index, 1);
        }

        renderPreview();
      });

      wrapper.append(media, remove);
      elements.preview.appendChild(wrapper);
    });
  }

  /* =========================================
     MEMORY MODAL
  ========================================= */

  function openMemoryModal() {
    if (isSaving) return;

    editingMemoryId = null;
    existingMediaDraft = [];
    newFiles = [];

    elements.form.reset();
    elements.files.value = "";

    const heading = elements.modal.querySelector(".modal-heading h2");
    if (heading) heading.textContent = "Add a memory";

    const submit = elements.form.querySelector('[type="submit"]');

    if (submit) {
      submit.textContent = "Save memory ♥";
      submit.disabled = false;
    }

    elements.modal.classList.add("active");
    document.body.style.overflow = "hidden";

    renderPreview();
  }

  function closeMemoryModal() {
    if (isSaving) return;

    elements.modal.classList.remove("active");
    document.body.style.overflow = "";

    revokeURLs(previewURLs);

    editingMemoryId = null;
    existingMediaDraft = [];
    newFiles = [];

    elements.form.reset();
    elements.files.value = "";

    renderPreview();
  }

  function openEditMemory(memory) {
    if (isSaving) return;

    if (!isMemoryOwner(memory)) {
      showMessage("You can only edit memories that you posted.");
      return;
    }

    editingMemoryId = memory.id;

    existingMediaDraft = getMedia(memory).map(item => ({
      ...item
    }));

    newFiles = [];

    elements.caption.value = memory.caption || "";
    elements.date.value = memory.date || "";
    elements.album.value = memory.albumId || "all";
    elements.files.value = "";

    const heading = elements.modal.querySelector(".modal-heading h2");
    if (heading) heading.textContent = "Edit your memory";

    const submit = elements.form.querySelector('[type="submit"]');
    if (submit) submit.textContent = "Update memory ♥";

    elements.modal.classList.add("active");
    document.body.style.overflow = "hidden";

    renderPreview();
  }

  elements.openForm?.addEventListener("click", openMemoryModal);
  elements.emptyUpload?.addEventListener("click", openMemoryModal);
  elements.closeForm?.addEventListener("click", closeMemoryModal);
  elements.cancelForm?.addEventListener("click", closeMemoryModal);
  elements.backdrop?.addEventListener("click", closeMemoryModal);

  elements.files?.setAttribute("multiple", "");

  if (elements.files) {
    elements.files.removeAttribute("required");
    elements.files.required = false;

    elements.files.addEventListener("change", () => {
      const selected = Array.from(elements.files.files || []);
      const valid = selected.filter(validMediaFile);

      if (valid.length !== selected.length) {
        showMessage(
          "Some files were skipped. Choose image or video files only."
        );
      }

      newFiles.push(...valid);
      elements.files.value = "";

      renderPreview();
    });
  }

  /* =========================================
     SAVE OR UPDATE MEMORY
  ========================================= */

  elements.form?.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving) return;

    const wasEditing = editingMemoryId !== null;
    const targetId = editingMemoryId;

    const existingMemory = wasEditing
      ? memories.find(item => item.id === targetId)
      : null;

    if (wasEditing && !existingMemory) {
      showMessage("This memory could not be found. Refresh and try again.");
      return;
    }

    if (wasEditing && !isMemoryOwner(existingMemory)) {
      showMessage("You can only update memories that you posted.");
      return;
    }

    const allMedia = [
      ...existingMediaDraft,
      ...newFiles.map(makeMediaItem)
    ];

    if (!allMedia.length) {
      showMessage(
        "Please add at least one photo or video to this memory."
      );
      return;
    }

    isSaving = true;

    const submit = elements.form.querySelector('[type="submit"]');
    const originalText = submit?.textContent || "Save memory";

    if (submit) {
      submit.disabled = true;
      submit.textContent = "Saving...";
    }

    let uploadedPaths = [];

    try {
      const memoryId = targetId || createId();

      const memoryPayload = {
        caption: elements.caption.value.trim(),
        memory_date: elements.date.value ||
          new Date().toISOString().slice(0, 10),
        album_id: elements.album.value === "all"
          ? null
          : elements.album.value
      };

      if (wasEditing) {
        // UPDATE only. Never change the original creator.
        const { data: updatedMemory, error: memoryError } =
          await supabase
            .from("memories")
            .update(memoryPayload)
            .eq("id", memoryId)
            .eq("couple_id", coupleId)
            .eq("created_by", currentUser.id)
            .select("id")
            .maybeSingle();

        if (memoryError) throw memoryError;

        if (!updatedMemory) {
          throw new Error(
            "You no longer have permission to update this memory."
          );
        }

      } else {
        // New memories always belong to the signed-in creator.
        const { error: memoryError } = await supabase
          .from("memories")
          .insert({
            id: memoryId,
            couple_id: coupleId,
            ...memoryPayload,
            created_by: currentUser.id
          });

        if (memoryError) throw memoryError;
      }

      const newMediaItems = newFiles.map(makeMediaItem);

      if (newMediaItems.length) {
        const uploadResult = await uploadNewMedia(
          memoryId,
          newMediaItems
        );

        uploadedPaths = uploadResult.uploaded;

        const { error: mediaError } = await supabase
          .from("memory_media")
          .insert(uploadResult.metadata);

        if (mediaError) throw mediaError;
      }

      const originalMedia = existingMemory
        ? getMedia(existingMemory)
        : [];

      const retainedIds = new Set(
        existingMediaDraft.map(item => item.id)
      );

      const removedMedia = originalMedia.filter(
        item => !retainedIds.has(item.id)
      );

      await deleteMediaItems(removedMedia);

      editingMemoryId = null;
      existingMediaDraft = [];
      newFiles = [];

      elements.form.reset();
      elements.files.value = "";
      elements.modal.classList.remove("active");
      document.body.style.overflow = "";

      revokeURLs(previewURLs);

      await refreshData();

      showMessage(
        wasEditing
          ? "Your memory has been updated."
          : "Your memory has been saved with " +
            allMedia.length + " media items."
      );

      renderPreview();

    } catch (error) {
      console.error("Memory save error:", error);

      if (uploadedPaths.length) {
        await supabase.storage.from(BUCKET).remove(uploadedPaths);
      }

      showMessage(
        "We couldn't save your memory. " +
        (error.message || "Please check your connection and try again.")
      );

    } finally {
      isSaving = false;

      if (submit) {
        submit.disabled = false;
        submit.textContent = editingMemoryId
          ? "Update memory ♥"
          : originalText;
      }
    }
  });

  /* =========================================
     ALBUMS
  ========================================= */

  function openAlbumModal() {
    elements.albumModal.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeAlbumModal() {
    elements.albumModal.classList.remove("active");
    document.body.style.overflow = "";
    elements.albumForm.reset();
  }

  elements.createAlbum?.addEventListener("click", openAlbumModal);
  elements.closeAlbum?.addEventListener("click", closeAlbumModal);
  elements.cancelAlbum?.addEventListener("click", closeAlbumModal);
  elements.albumBackdrop?.addEventListener("click", closeAlbumModal);

  elements.albumForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const name = elements.albumName.value.trim();
    const description = elements.albumDescription.value.trim();

    if (!name) return;

    if (albums.some(album =>
      album.name.toLowerCase() === name.toLowerCase()
    )) {
      showMessage("An album with that name already exists.");
      return;
    }

    try {
      const { error } = await supabase
        .from("memory_albums")
        .insert({
          id: createId(),
          couple_id: coupleId,
          name,
          description,
          created_by: currentUser.id
        });

      if (error) throw error;

      closeAlbumModal();
      await refreshData();

      showMessage("Your album has been created.");

    } catch (error) {
      console.error("Album creation error:", error);
      showMessage("Unable to create your album.");
    }
  });

  function renderAlbumOptions() {
    const currentValue = elements.album.value || "all";

    elements.album.innerHTML =
      '<option value="all">All our memories</option>';

    albums.forEach(album => {
      const option = document.createElement("option");
      option.value = album.id;
      option.textContent = album.name;
      elements.album.appendChild(option);
    });

    elements.album.value =
      currentValue === "all" ||
      albums.some(album => album.id === currentValue)
        ? currentValue
        : "all";
  }

  function renderAlbums() {
    elements.albumsGrid.innerHTML = `
      <div class="album-card ${activeAlbum === "all" ? "active" : ""}"
        data-album="all">
        <div class="album-cover"><span>♡</span></div>
        <div class="album-details">
          <strong>All our memories</strong>
          <small>${memories.length} special moments</small>
        </div>
      </div>
    `;

    albums.forEach(album => {
      const count = memories.filter(
        memory => memory.albumId === album.id
      ).length;

      const card = document.createElement("div");

      card.className =
        "album-card " +
        (activeAlbum === album.id ? "active" : "");

      card.dataset.album = album.id;

      card.innerHTML = `
        <div class="album-cover"><span>♥</span></div>
        <div class="album-details">
          <strong>${escapeHTML(album.name)}</strong>
          <small>${count} memories</small>
        </div>
      `;

      elements.albumsGrid.appendChild(card);
    });

    elements.albumsGrid.querySelectorAll(".album-card").forEach(card => {
      card.addEventListener("click", () => {
        activeAlbum = card.dataset.album;
        renderAlbums();
        renderGallery();
      });
    });
  }

  /* =========================================
     STATISTICS
  ========================================= */

  function renderStats() {
    elements.total.textContent = memories.length;

    elements.photos.textContent = memories.reduce(
      (total, memory) =>
        total + getMedia(memory).filter(item => !isVideo(item)).length,
      0
    );

    elements.videos.textContent = memories.reduce(
      (total, memory) =>
        total + getMedia(memory).filter(item => isVideo(item)).length,
      0
    );

    elements.albumCount.textContent = albums.length;
  }

  /* =========================================
     FILTERS AND SORTING
  ========================================= */

  elements.filters.forEach(button => {
    button.addEventListener("click", () => {
      elements.filters.forEach(item => item.classList.remove("active"));

      button.classList.add("active");
      activeFilter = button.dataset.filter || "all";

      renderGallery();
    });
  });

  elements.sort?.addEventListener("change", renderGallery);

  function getFilteredMemories() {
    let filtered = [...memories];

    if (activeAlbum !== "all") {
      filtered = filtered.filter(
        memory => memory.albumId === activeAlbum
      );
    }

    if (activeFilter !== "all") {
      filtered = filtered.filter(memory =>
        getMedia(memory).some(item =>
          activeFilter === "video"
            ? isVideo(item)
            : !isVideo(item)
        )
      );
    }

    const direction =
      elements.sort?.value === "oldest" ? 1 : -1;

    filtered.sort((a, b) =>
      direction *
      (new Date(a.date).getTime() - new Date(b.date).getTime())
    );

    return filtered;
  }

  /* =========================================
     GALLERY
  ========================================= */

  function renderGallery() {
    const filtered = getFilteredMemories();

    elements.gallery.innerHTML = "";

    if (!filtered.length) {
      elements.gallery.innerHTML = `
        <div class="empty-memories">
          <div class="empty-memory-icon">♡</div>
          <h3>No memories here just yet.</h3>
          <p>This little collection is waiting for your favourite moments.</p>
          <button class="upload-memory-button" id="galleryUploadButton">
            Add a memory
          </button>
        </div>
      `;

      $("galleryUploadButton")?.addEventListener(
        "click",
        openMemoryModal
      );

      return;
    }

    filtered.forEach((memory, index) => {
      const media = getMedia(memory);

      if (!media.length) return;

      const firstMedia = media[0];
      const video = isVideo(firstMedia);

      const photoCount = media.filter(item => !isVideo(item)).length;
      const videoCount = media.filter(item => isVideo(item)).length;

      const card = document.createElement("article");
      card.className = "memory-item";

      const mediaContainer = document.createElement("div");
      mediaContainer.className = "memory-media";

      if (firstMedia.url) {
        const preview = document.createElement(
          video ? "video" : "img"
        );

        preview.src = firstMedia.url;

        if (video) {
          preview.muted = true;
          preview.playsInline = true;
          preview.preload = "metadata";
        } else {
          preview.alt = "EverUs memory";
          preview.loading = "lazy";
        }

        mediaContainer.appendChild(preview);
      } else {
        const unavailable = document.createElement("p");
        unavailable.textContent = "Media unavailable — refresh to retry.";
        mediaContainer.appendChild(unavailable);
      }

      if (video || media.length > 1) {
        const indicator = document.createElement("span");
        indicator.className = "memory-video-indicator";

        if (media.length > 1) {
          indicator.textContent = media.length + " items";
          indicator.style.left = "12px";
          indicator.style.right = "auto";
          indicator.style.width = "auto";
          indicator.style.padding = "0 10px";
          indicator.style.borderRadius = "20px";
        } else {
          indicator.textContent = "▷";
        }

        mediaContainer.appendChild(indicator);
      }

      const information = document.createElement("div");
      information.className = "memory-information";

      information.innerHTML = `
        <p>${escapeHTML(memory.caption || "A little moment of us.")}</p>
        <small>${escapeHTML(formatDate(memory.date))}</small>
        <small>${escapeHTML(getAlbumName(memory.albumId))}</small>
        <small>${photoCount} photos · ${videoCount} videos</small>
        <small>${isMemoryOwner(memory) ? "Posted by you" : "Shared by your partner"}</small>
      `;

      const actions = document.createElement("div");
      actions.className = "memory-actions";

      const viewButton = document.createElement("button");
      viewButton.type = "button";
      viewButton.className = "view-memory";
      viewButton.textContent = "View";

      actions.appendChild(viewButton);

      if (isMemoryOwner(memory)) {
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-memory";
        editButton.textContent = "Edit";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-memory";
        deleteButton.textContent = "Delete";

        actions.append(editButton, deleteButton);

        editButton.addEventListener("click", () => {
          openEditMemory(memory);
        });

        deleteButton.addEventListener("click", async () => {
          if (!isMemoryOwner(memory)) {
            showMessage("You can only delete memories that you posted.");
            return;
          }

          if (!confirm(
            "Delete this entire memory and all its photos and videos?"
          )) return;

          try {
            // Delete the memory row first. RLS verifies ownership.
            const { data: deletedMemory, error } = await supabase
              .from("memories")
              .delete()
              .eq("id", memory.id)
              .eq("couple_id", coupleId)
              .eq("created_by", currentUser.id)
              .select("id")
              .maybeSingle();

            if (error) throw error;

            if (!deletedMemory) {
              throw new Error(
                "You do not have permission to delete this memory."
              );
            }

            // Clean up its media after the owner-authorised deletion.
            try {
              await deleteMediaItems(getMedia(memory));
            } catch (cleanupError) {
              console.error(
                "Memory media cleanup warning:",
                cleanupError
              );
            }

            await refreshData();

            showMessage("Your memory has been deleted.");

          } catch (error) {
            console.error("Memory deletion error:", error);
            showMessage(
              error.message || "Unable to delete this memory."
            );
          }
        });
      }

      card.append(mediaContainer, information, actions);

      viewButton.addEventListener("click", () => openViewer(index));
      mediaContainer.addEventListener("click", () => openViewer(index));

      elements.gallery.appendChild(card);
    });
  }

  /* =========================================
     MEMORY VIEWER
  ========================================= */

  function openViewer(index) {
    const filtered = getFilteredMemories();

    if (!filtered.length) return;

    viewerMemoryIndex = index;
    viewerMediaIndex = 0;

    elements.viewer.classList.add("active");
    document.body.style.overflow = "hidden";

    showViewerMedia();
  }

  function showViewerMedia() {
    const filtered = getFilteredMemories();
    const memory = filtered[viewerMemoryIndex];

    if (!memory) return;

    const mediaItems = getMedia(memory);

    if (!mediaItems.length) return;

    viewerMediaIndex =
      (viewerMediaIndex + mediaItems.length) % mediaItems.length;

    const item = mediaItems[viewerMediaIndex];

    elements.viewerContent.innerHTML = "";

    if (!item.url) {
      const unavailable = document.createElement("p");
      unavailable.textContent =
        "This media file could not be opened. Please refresh the page.";
      elements.viewerContent.appendChild(unavailable);
      return;
    }

    const media = document.createElement(
      isVideo(item) ? "video" : "img"
    );

    media.src = item.url;

    if (isVideo(item)) {
      media.controls = true;
      media.autoplay = true;
      media.playsInline = true;
      media.preload = "auto";
    } else {
      media.alt = "EverUs memory";
    }

    elements.viewerContent.appendChild(media);

    elements.viewerCaption.textContent =
      (memory.caption || "A little moment of us.") +
      " — " + formatDate(memory.date) +
      " — Item " + (viewerMediaIndex + 1) +
      " of " + mediaItems.length;
  }

  function closeViewer() {
    stopSlideshow();

    elements.viewer.classList.remove("active");
    elements.viewerContent.innerHTML = "";

    document.body.style.overflow = "";
  }

  function nextViewerMemory() {
    const filtered = getFilteredMemories();
    if (!filtered.length) return;

    const current = filtered[viewerMemoryIndex];
    const media = getMedia(current);

    if (viewerMediaIndex < media.length - 1) {
      viewerMediaIndex++;
    } else {
      viewerMemoryIndex =
        (viewerMemoryIndex + 1) % filtered.length;

      viewerMediaIndex = 0;
    }

    showViewerMedia();
  }

  function previousViewerMemory() {
    const filtered = getFilteredMemories();
    if (!filtered.length) return;

    if (viewerMediaIndex > 0) {
      viewerMediaIndex--;
    } else {
      viewerMemoryIndex =
        (viewerMemoryIndex - 1 + filtered.length) % filtered.length;

      viewerMediaIndex =
        getMedia(filtered[viewerMemoryIndex]).length - 1;
    }

    showViewerMedia();
  }

  elements.viewerClose?.addEventListener("click", closeViewer);
  elements.viewerNext?.addEventListener("click", nextViewerMemory);
  elements.viewerPrevious?.addEventListener("click", previousViewerMemory);

  elements.viewer?.addEventListener("click", event => {
    if (event.target === elements.viewer) closeViewer();
  });

  /* =========================================
     SLIDESHOW
  ========================================= */

  function stopSlideshow() {
    if (slideshowTimer) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }

    if (elements.slideshow) {
      elements.slideshow.textContent = "▷ Slideshow";
    }
  }

  elements.slideshow?.addEventListener("click", () => {
    const filtered = getFilteredMemories();

    if (!filtered.length) {
      showMessage("Add some memories before starting a slideshow.");
      return;
    }

    if (slideshowTimer) {
      stopSlideshow();
      return;
    }

    viewerMemoryIndex = 0;
    viewerMediaIndex = 0;

    elements.viewer.classList.add("active");
    document.body.style.overflow = "hidden";

    showViewerMedia();

    slideshowTimer = setInterval(nextViewerMemory, 4000);
    elements.slideshow.textContent = "Ⅱ Stop slideshow";
  });

  /* =========================================
     KEYBOARD
  ========================================= */

  document.addEventListener("keydown", event => {
    if (!elements.viewer?.classList.contains("active")) return;

    if (event.key === "Escape") closeViewer();
    if (event.key === "ArrowRight") nextViewerMemory();
    if (event.key === "ArrowLeft") previousViewerMemory();
  });

  /* =========================================
     REALTIME SHARING
  ========================================= */

  function subscribeToChanges() {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
      .channel("everus-memories-" + coupleId)

      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "memories",
        filter: "couple_id=eq." + coupleId
      }, () => refreshData())

      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "memory_albums",
        filter: "couple_id=eq." + coupleId
      }, () => refreshData())

      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "memory_media",
        filter: "couple_id=eq." + coupleId
      }, () => refreshData())

      .subscribe();
  }

  /* =========================================
     INITIALISE
  ========================================= */

  try {
    await initialiseAccount();
    await refreshData();
    subscribeToChanges();

    console.log("EverUs Memories connected to Supabase.");
    console.log("Current account:", currentUser.id);
    console.log("Couple space:", coupleId);

  } catch (error) {
    console.error("EverUs Memories error:", error);

    elements.gallery.innerHTML = `
      <div class="empty-memories">
        <h3>We couldn't open your scrapbook.</h3>
        <p>${escapeHTML(error.message || "Please refresh and try again.")}</p>
      </div>
    `;
  }

  window.addEventListener("beforeunload", () => {
    revokeURLs(previewURLs);
    stopSlideshow();

    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }
  });

});
