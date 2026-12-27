/**
 * CollabRoom - Standalone JavaScript Collaborative Web App
 * Converted from "CollabRoom - Next.js App Router Complete Code & Guide"
 *
 * Includes:
 *   1. Embedded CSS styles (equivalent to globals.css + Tailwind classes)
 *   2. Room API store & handler (join / sync / update) with in-memory Map,
 *      localStorage persistence, and BroadcastChannel cross-tab sync
 *   3. RoomWorkspace component (debounced auto-save, 3s polling sync, copy Room ID, leave room)
 *   4. HomePage login/create view (Room ID & Password form, validation, error handling)
 *
 * Usage:
 *   Include <script src="jquery.js"></script> in any HTML file.
 *   It will automatically mount into #root (or document.body if #root is absent).
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "collab_room_app_rooms_v1";
  const CHANNEL_NAME = "collab_room_app_sync_channel";

  // ---------------------------------------------------------------------------
  // 1. Styles (replaces globals.css + Tailwind utility classes)
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById("collabroom-styles")) return;
    const style = document.createElement("style");
    style.id = "collabroom-styles";
    style.textContent = `
      *, *::before, *::after {
        box-sizing: border-box;
      }
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100vh;
        background-color: #0f172a;
        color: #f8fafc;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      .cr-center-screen {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
      }
      .cr-card {
        width: 100%;
        max-width: 28rem;
        background-color: #0f172a;
        border: 1px solid #1e293b;
        border-radius: 1rem;
        padding: 1.5rem;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
      }
      .cr-title {
        font-size: 1.5rem;
        font-weight: 700;
        color: #ffffff;
        text-align: center;
        margin: 0 0 0.5rem 0;
      }
      .cr-subtitle {
        font-size: 0.875rem;
        color: #94a3b8;
        text-align: center;
        margin: 0 0 1.5rem 0;
        line-height: 1.5;
      }
      .cr-form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .cr-label {
        display: block;
        font-size: 0.875rem;
        color: #cbd5e1;
        margin-bottom: 0.25rem;
      }
      .cr-input {
        width: 100%;
        border-radius: 0.5rem;
        background-color: #020617;
        border: 1px solid #334155;
        padding: 0.5rem 0.75rem;
        color: #ffffff;
        font-size: 0.95rem;
        outline: none;
        transition: box-shadow 0.15s ease, border-color 0.15s ease;
      }
      .cr-input::placeholder {
        color: #64748b;
      }
      .cr-input:focus {
        border-color: #0ea5e9;
        box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.45);
      }
      .cr-error {
        font-size: 0.875rem;
        color: #fb7185;
        background-color: rgba(76, 5, 25, 0.5);
        border: 1px solid #881337;
        border-radius: 0.5rem;
        padding: 0.625rem;
        margin: 0;
      }
      .cr-btn-primary {
        width: 100%;
        border: none;
        border-radius: 0.5rem;
        background-color: #0284c7;
        color: #ffffff;
        font-size: 0.95rem;
        font-weight: 600;
        padding: 0.625rem 1rem;
        cursor: pointer;
        transition: background-color 0.15s ease, opacity 0.15s ease;
      }
      .cr-btn-primary:hover:not(:disabled) {
        background-color: #0ea5e9;
      }
      .cr-btn-primary:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .cr-workspace {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        max-width: 56rem;
        margin: 0 auto;
        padding: 1rem;
      }
      @media (min-width: 640px) {
        .cr-workspace {
          padding: 1.5rem;
        }
      }
      .cr-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        background-color: #0f172a;
        border: 1px solid #1e293b;
        border-radius: 0.75rem;
        padding: 1rem;
        margin-bottom: 1rem;
      }
      .cr-header-title {
        font-size: 1.25rem;
        font-weight: 700;
        color: #ffffff;
        margin: 0;
      }
      .cr-room-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-top: 0.25rem;
      }
      .cr-room-label {
        font-size: 0.875rem;
        color: #94a3b8;
      }
      .cr-room-id {
        color: #38bdf8;
      }
      .cr-btn-copy {
        border: none;
        font-size: 0.75rem;
        padding: 0.125rem 0.5rem;
        border-radius: 0.25rem;
        background-color: #1e293b;
        color: #e2e8f0;
        cursor: pointer;
        transition: background-color 0.15s ease;
      }
      .cr-btn-copy:hover {
        background-color: #334155;
      }
      .cr-header-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      .cr-status-badge {
        font-size: 0.75rem;
        padding: 0.25rem 0.625rem;
        border-radius: 9999px;
        background-color: #1e293b;
        color: #cbd5e1;
      }
      .cr-btn-leave {
        border: none;
        font-size: 0.875rem;
        padding: 0.5rem 1rem;
        border-radius: 0.5rem;
        background-color: #e11d48;
        color: #ffffff;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 0.15s ease;
      }
      .cr-btn-leave:hover {
        background-color: #f43f5e;
      }
      .cr-main {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .cr-textarea {
        flex: 1;
        min-height: 65vh;
        width: 100%;
        resize: none;
        border-radius: 0.75rem;
        background-color: #0f172a;
        border: 1px solid #1e293b;
        padding: 1rem;
        color: #f1f5f9;
        font-family: inherit;
        font-size: 0.95rem;
        line-height: 1.625;
        outline: none;
        transition: box-shadow 0.15s ease, border-color 0.15s ease;
      }
      .cr-textarea::placeholder {
        color: #64748b;
      }
      .cr-textarea:focus {
        border-color: #0ea5e9;
        box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.45);
      }
    `;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // 2. Room Store & API Handler (replaces src/app/api/rooms/route.ts)
  // ---------------------------------------------------------------------------
  const rooms = global.__collabRooms instanceof Map ? global.__collabRooms : new Map();
  global.__collabRooms = rooms;

  let broadcastChannel = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      broadcastChannel = null;
    }
  }

  function loadRoomsFromStorage() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        Object.keys(parsed).forEach(function (id) {
          const entry = parsed[id];
          if (entry && typeof entry.password === "string") {
            rooms.set(id, {
              password: entry.password,
              content: typeof entry.content === "string" ? entry.content : "",
              updatedAt: typeof entry.updatedAt === "number" ? entry.updatedAt : Date.now(),
            });
          }
        });
      }
    } catch {
      // Ignore storage read errors
    }
  }

  function saveRoomsToStorage() {
    try {
      if (!global.localStorage) return;
      const serialized = {};
      rooms.forEach(function (value, key) {
        serialized[key] = value;
      });
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
    } catch {
      // Ignore storage quota/access errors
    }
  }

  loadRoomsFromStorage();

  /**
   * Handles room actions ("join" | "sync" | "update") matching the Next.js API route.
   * Returns { ok: boolean, status: number, data: object }.
   */
  async function handleRoomApi(payload) {
    try {
      // Refresh from localStorage so separate tabs stay consistent
      loadRoomsFromStorage();

      const action = payload && payload.action;
      const cleanRoomId =
        payload && typeof payload.roomId === "string"
          ? payload.roomId.trim().toLowerCase()
          : "";
      const cleanPassword =
        payload && typeof payload.password === "string"
          ? payload.password.trim()
          : "";
      const content = payload ? payload.content : undefined;

      if (!cleanRoomId || !cleanPassword) {
        return {
          ok: false,
          status: 400,
          data: { error: "Room ID এবং Password দুটিই দিতে হবে।" },
        };
      }

      const existing = rooms.get(cleanRoomId);

      if (action === "join") {
        if (!existing) {
          const newRoom = {
            password: cleanPassword,
            content: "",
            updatedAt: Date.now(),
          };
          rooms.set(cleanRoomId, newRoom);
          saveRoomsToStorage();
          return {
            ok: true,
            status: 200,
            data: {
              roomId: cleanRoomId,
              content: newRoom.content,
              updatedAt: newRoom.updatedAt,
              created: true,
            },
          };
        }

        if (existing.password !== cleanPassword) {
          return {
            ok: false,
            status: 401,
            data: { error: "ভুল Password! অনুগ্রহ করে সঠিক Password দিন।" },
          };
        }

        return {
          ok: true,
          status: 200,
          data: {
            roomId: cleanRoomId,
            content: existing.content,
            updatedAt: existing.updatedAt,
            created: false,
          },
        };
      }

      if (!existing) {
        return {
          ok: false,
          status: 404,
          data: { error: "রুমটি পাওয়া যায়নি।" },
        };
      }

      if (existing.password !== cleanPassword) {
        return {
          ok: false,
          status: 401,
          data: { error: "Unauthorized: ভুল Password।" },
        };
      }

      if (action === "sync") {
        return {
          ok: true,
          status: 200,
          data: {
            roomId: cleanRoomId,
            content: existing.content,
            updatedAt: existing.updatedAt,
          },
        };
      }

      if (action === "update") {
        existing.content = typeof content === "string" ? content : "";
        existing.updatedAt = Date.now();
        rooms.set(cleanRoomId, existing);
        saveRoomsToStorage();

        if (broadcastChannel) {
          try {
            broadcastChannel.postMessage({
              type: "ROOM_UPDATED",
              roomId: cleanRoomId,
              content: existing.content,
              updatedAt: existing.updatedAt,
            });
          } catch {
            // Ignore broadcast errors
          }
        }

        return {
          ok: true,
          status: 200,
          data: {
            ok: true,
            updatedAt: existing.updatedAt,
          },
        };
      }

      return {
        ok: false,
        status: 400,
        data: { error: "Invalid action." },
      };
    } catch {
      return {
        ok: false,
        status: 500,
        data: { error: "Server error occurred." },
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 3. RoomWorkspace Component (replaces src/components/RoomWorkspace.tsx)
  // ---------------------------------------------------------------------------
  function renderRoomWorkspace(container, props) {
    const roomId = props.roomId;
    const password = props.password;
    let content = props.initialContent || "";
    const onLeave = props.onLeave;

    let isDirty = false;
    let saveTimer = null;
    let copyTimer = null;
    let syncInterval = null;

    container.innerHTML = "";

    const wrapper = document.createElement("div");
    wrapper.className = "cr-workspace";

    // Header
    const header = document.createElement("header");
    header.className = "cr-header";

    const leftDiv = document.createElement("div");
    const h1 = document.createElement("h1");
    h1.className = "cr-header-title";
    h1.textContent = "CollabRoom";

    const roomRow = document.createElement("div");
    roomRow.className = "cr-room-row";

    const roomLabel = document.createElement("span");
    roomLabel.className = "cr-room-label";
    roomLabel.appendChild(document.createTextNode("Room ID: "));
    const strongId = document.createElement("strong");
    strongId.className = "cr-room-id";
    strongId.textContent = roomId;
    roomLabel.appendChild(strongId);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "cr-btn-copy";
    copyBtn.textContent = "Copy";

    roomRow.appendChild(roomLabel);
    roomRow.appendChild(copyBtn);
    leftDiv.appendChild(h1);
    leftDiv.appendChild(roomRow);

    const rightDiv = document.createElement("div");
    rightDiv.className = "cr-header-actions";

    const statusBadge = document.createElement("span");
    statusBadge.className = "cr-status-badge";

    const leaveBtn = document.createElement("button");
    leaveBtn.type = "button";
    leaveBtn.className = "cr-btn-leave";
    leaveBtn.textContent = "Leave Room";

    rightDiv.appendChild(statusBadge);
    rightDiv.appendChild(leaveBtn);

    header.appendChild(leftDiv);
    header.appendChild(rightDiv);

    // Main textarea
    const main = document.createElement("main");
    main.className = "cr-main";

    const textarea = document.createElement("textarea");
    textarea.className = "cr-textarea";
    textarea.value = content;
    textarea.placeholder =
      "এখানে আপনার নোট বা কোড লিখুন... একই Room ID ও Password দিয়ে যারা ঢুকবেন তারা সবাই এটি দেখতে ও এডিট করতে পারবেন।";

    main.appendChild(textarea);
    wrapper.appendChild(header);
    wrapper.appendChild(main);
    container.appendChild(wrapper);

    function setStatus(state) {
      if (state === "saving") statusBadge.textContent = "Saving...";
      else if (state === "saved") statusBadge.textContent = "Saved";
      else if (state === "synced") statusBadge.textContent = "Synced";
      else statusBadge.textContent = "Sync Error";
    }

    setStatus("synced");

    // Periodic sync every 3 seconds
    async function syncFromStore() {
      if (isDirty) return;
      try {
        const res = await handleRoomApi({
          action: "sync",
          roomId: roomId,
          password: password,
        });
        if (res.ok && res.data) {
          content = res.data.content;
          if (textarea.value !== content) {
            textarea.value = content;
          }
          setStatus("synced");
        }
      } catch {
        setStatus("error");
      }
    }

    syncInterval = global.setInterval(syncFromStore, 3000);

    // Real-time cross-tab sync listener
    function onBroadcastMessage(event) {
      const msg = event && event.data;
      if (!msg || msg.type !== "ROOM_UPDATED" || msg.roomId !== roomId) return;
      if (isDirty) return;
      content = msg.content;
      if (textarea.value !== content) {
        textarea.value = content;
      }
      setStatus("synced");
    }

    if (broadcastChannel) {
      broadcastChannel.addEventListener("message", onBroadcastMessage);
    }

    // Debounced auto-save (500ms)
    textarea.addEventListener("input", function (e) {
      content = e.target.value;
      isDirty = true;
      setStatus("saving");

      if (saveTimer) {
        global.clearTimeout(saveTimer);
      }

      saveTimer = global.setTimeout(async function () {
        try {
          const res = await handleRoomApi({
            action: "update",
            roomId: roomId,
            password: password,
            content: content,
          });
          if (res.ok) {
            isDirty = false;
            setStatus("saved");
          } else {
            setStatus("error");
          }
        } catch {
          setStatus("error");
        }
      }, 500);
    });

    // Copy Room ID
    copyBtn.addEventListener("click", async function () {
      try {
        if (global.navigator && global.navigator.clipboard) {
          await global.navigator.clipboard.writeText(roomId);
        }
        copyBtn.textContent = "Copied!";
        if (copyTimer) global.clearTimeout(copyTimer);
        copyTimer = global.setTimeout(function () {
          copyBtn.textContent = "Copy";
        }, 2000);
      } catch {
        copyBtn.textContent = "Failed";
      }
    });

    function cleanup() {
      if (syncInterval) global.clearInterval(syncInterval);
      if (saveTimer) global.clearTimeout(saveTimer);
      if (copyTimer) global.clearTimeout(copyTimer);
      if (broadcastChannel) {
        broadcastChannel.removeEventListener("message", onBroadcastMessage);
      }
    }

    leaveBtn.addEventListener("click", function () {
      cleanup();
      if (typeof onLeave === "function") onLeave();
    });

    return cleanup;
  }

  // ---------------------------------------------------------------------------
  // 4. HomePage Component (replaces src/app/page.tsx)
  // ---------------------------------------------------------------------------
  function renderHomePage(container) {
    let roomId = "";
    let password = "";
    let loading = false;

    container.innerHTML = "";

    const main = document.createElement("main");
    main.className = "cr-center-screen";

    const card = document.createElement("div");
    card.className = "cr-card";

    const h1 = document.createElement("h1");
    h1.className = "cr-title";
    h1.textContent = "CollabRoom";

    const subtitle = document.createElement("p");
    subtitle.className = "cr-subtitle";
    subtitle.textContent =
      "একটি Room ID এবং Password দিয়ে নতুন রুম তৈরি করুন অথবা আগের রুমে যোগ দিন।";

    const form = document.createElement("form");
    form.className = "cr-form";

    // Room ID field
    const roomGroup = document.createElement("div");
    const roomLabel = document.createElement("label");
    roomLabel.className = "cr-label";
    roomLabel.textContent = "Room ID";
    const roomInput = document.createElement("input");
    roomInput.type = "text";
    roomInput.required = true;
    roomInput.placeholder = "যেমন: team-alpha-2026";
    roomInput.className = "cr-input";
    roomInput.value = roomId;
    roomGroup.appendChild(roomLabel);
    roomGroup.appendChild(roomInput);

    // Password field
    const passGroup = document.createElement("div");
    const passLabel = document.createElement("label");
    passLabel.className = "cr-label";
    passLabel.textContent = "Password";
    const passInput = document.createElement("input");
    passInput.type = "password";
    passInput.required = true;
    passInput.placeholder = "আপনার গোপন পাসওয়ার্ড";
    passInput.className = "cr-input";
    passInput.value = password;
    passGroup.appendChild(passLabel);
    passGroup.appendChild(passInput);

    // Error banner
    const errorEl = document.createElement("p");
    errorEl.className = "cr-error";
    errorEl.style.display = "none";

    // Submit button
    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "cr-btn-primary";
    submitBtn.textContent = "Enter Room";

    form.appendChild(roomGroup);
    form.appendChild(passGroup);
    form.appendChild(errorEl);
    form.appendChild(submitBtn);

    card.appendChild(h1);
    card.appendChild(subtitle);
    card.appendChild(form);
    main.appendChild(card);
    container.appendChild(main);

    function showError(message) {
      if (message) {
        errorEl.textContent = message;
        errorEl.style.display = "block";
      } else {
        errorEl.textContent = "";
        errorEl.style.display = "none";
      }
    }

    function setLoading(state) {
      loading = state;
      submitBtn.disabled = loading;
      submitBtn.textContent = loading ? "প্রবেশ করা হচ্ছে..." : "Enter Room";
    }

    roomInput.addEventListener("input", function (e) {
      roomId = e.target.value;
    });

    passInput.addEventListener("input", function (e) {
      password = e.target.value;
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      showError("");
      setLoading(true);

      try {
        const res = await handleRoomApi({
          action: "join",
          roomId: roomId,
          password: password,
        });

        if (!res.ok) {
          showError(
            (res.data && res.data.error) || "রুমে প্রবেশ করা যায়নি।"
          );
          return;
        }

        renderRoomWorkspace(container, {
          roomId: res.data.roomId,
          password: password,
          initialContent: res.data.content || "",
          onLeave: function () {
            password = "";
            renderHomePage(container);
          },
        });
      } catch {
        showError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      } finally {
        setLoading(false);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Bootstrap & Public API
  // ---------------------------------------------------------------------------
  function mount(target) {
    injectStyles();
    const root =
      typeof target === "string"
        ? document.querySelector(target)
        : target || document.getElementById("root") || document.body;

    if (!root) return;
    document.title = "CollabRoom - Room ID & Password Workspace";
    renderHomePage(root);
  }

  global.CollabRoom = {
    mount: mount,
    api: handleRoomApi,
    renderHomePage: renderHomePage,
    renderRoomWorkspace: renderRoomWorkspace,
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        mount();
      });
    } else {
      mount();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
