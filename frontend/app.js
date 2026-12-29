(() => {
  const API = (window.FLIPPLAY_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");
  const $ = (s) => document.querySelector(s);
  const state = {
    token: localStorage.getItem("flipplay_token"),
    user: null,
    page: 1,
    lastPage: 1,
    authMode: "login",
    media: [],
  };

  const headers = (extra = {}) => ({
    Accept: "application/json",
    ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    ...extra,
  });

  function message(el, text, type = "") {
    el.textContent = text;
    el.className = `status ${type}`;
  }

  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2600);
  }

  function safeImage(url, alt) {
    const img = document.createElement("img");
    img.className = "poster";
    img.alt = alt || "Cover";
    img.loading = "lazy";
    img.src = url;
    img.onerror = () => {
      const ph = document.createElement("div");
      ph.className = "poster-placeholder";
      ph.textContent = "F";
      img.replaceWith(ph);
    };
    return img;
  }

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: headers(options.headers || {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const e = new Error(data.message || `Request gagal (${response.status})`);
      e.status = response.status;
      e.errors = data.errors || {};
      throw e;
    }
    return data;
  }

  function clearErrors(prefix) {
    document.querySelectorAll(`[id^="${prefix}"]`).forEach((e) => {
      if (e.classList.contains("field-error")) e.textContent = "";
    });
  }

  function showErrors(errors, prefix = "err-") {
    Object.entries(errors || {}).forEach(([key, val]) => {
      const el = $(`#${prefix}${key}`);
      if (el) el.textContent = Array.isArray(val) ? val[0] : String(val);
    });
  }

  function setView(name) {
    if (name === "studio" && state.user?.role !== "creator") {
      toast("Creator Studio hanya untuk creator.");
      name = "catalog";
    }
    if (name === "collection" && !state.user) {
      toast("Silakan login terlebih dahulu.");
      openAuth("login");
      name = "catalog";
    }
    document.querySelectorAll(".view").forEach((v) => (v.hidden = true));
    $(`#${name}-view`).hidden = false;
    document
      .querySelectorAll(".nav-link")
      .forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    if (name === "collection") loadCollection();
    if (name === "studio") loadStudio();
  }

  function renderAccount() {
    const area = $("#account-area");
    area.replaceChildren();
    if (!state.user) {
      const login = document.createElement("button");
      login.className = "btn btn-outline";
      login.textContent = "Log in";
      login.onclick = () => openAuth("login");
      const reg = document.createElement("button");
      reg.className = "btn btn-primary";
      reg.textContent = "Sign up";
      reg.onclick = () => openAuth("register");
      area.append(login, reg);
    } else {
      const chip = document.createElement("span");
      chip.className = "user-chip";
      chip.textContent = `${state.user.name} · ${state.user.role}`;
      const out = document.createElement("button");
      out.className = "btn btn-outline";
      out.textContent = "Log out";
      out.onclick = logout;
      area.append(chip, out);
    }

    
    $("#collection-link").hidden = !state.user;
    $("#studio-link").hidden = state.user?.role !== "creator";
  }

  function openAuth(mode) {
    state.authMode = mode;
    const reg = mode === "register";
    $("#auth-heading").textContent = reg ? "Create account" : "Welcome back";
    $("#auth-caption").textContent = reg
      ? "Register as a FlipPlay user."
      : "Log in to continue exploring.";
    $("#register-name-wrap").hidden = !reg;
    $("#confirm-wrap").hidden = !reg;
    $("#auth-submit").textContent = reg ? "Create account" : "Log in";
    $("#switch-auth").firstChild.textContent = reg ? "Already have an account? " : "New here? ";
    $("#switch-auth-button").textContent = reg ? "Log in" : "Create an account";
    $("#auth-message").textContent = "";
    clearErrors("err-");
    $("#auth-modal").hidden = false;
  }

  function closeAuth() {
    $("#auth-modal").hidden = true;
    $("#auth-form").reset();
  }

  async function submitAuth(event) {
    event.preventDefault();
    clearErrors("err-");
    message(
      $("#auth-message"),
      state.authMode === "register" ? "Creating account…" : "Signing in…",
    );
    $("#auth-submit").disabled = true;
    const register = state.authMode === "register";
    const payload = { email: $("#auth-email").value, password: $("#auth-password").value };
    if (register) {
      payload.name = $("#auth-name").value;
      payload.password_confirmation = $("#auth-confirm").value;
    }
    try {
      const result = await api(register ? "/auth/register" : "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      state.token = result.access_token;
      state.user = result.user;

      localStorage.setItem("flipplay_token", state.token);

      closeAuth();
      renderAccount();
      setView("catalog");
      await loadCatalog();
      toast(register ? "Account created. Welcome!" : "Login successful.");
    } catch (e) {
      showErrors(e.errors);
      message($("#auth-message"), e.message, "error");
    } finally {
      $("#auth-submit").disabled = false;
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      toast("You have logged out.");
    } catch (e) {
      toast(`Logout API: ${e.message}`);
    } finally {
      localStorage.removeItem("flipplay_token");
      state.token = null;
      state.user = null;
      renderAccount();
      setView("catalog");
    }
  }

  async function restoreSession() {
    if (!state.token) {
      renderAccount();
      return;
    }
    try {
      const result = await api("/me");
      state.user = result.data;
    } catch (e) {
      localStorage.removeItem("flipplay_token");
      state.token = null;
      state.user = null;
    }
    renderAccount();
  }

  function mediaCard(item, actions = false) {
    const card = document.createElement("article");
    card.className = "media-card";
    card.append(
      item.cover_url
        ? safeImage(item.cover_url, item.title)
        : Object.assign(document.createElement("div"), {
            className: "poster-placeholder",
            textContent: "F",
          }),
    );

    const meta = document.createElement("div");
    meta.className = "media-meta";
    const type = document.createElement("span");
    type.textContent = item.type || "Media";
    const year = document.createElement("span");
    year.textContent = item.release_year || "";
    meta.append(type, year);
    const title = document.createElement("h3");
    title.textContent = item.title;
    const desc = document.createElement("p");
    desc.textContent = item.genre || item.description || "Discover this title on FlipPlay.";
    card.append(meta, title, desc);
    if (actions && state.user) {
      const box = document.createElement("div");
      box.className = "card-actions";
      const btn = document.createElement("button");
      btn.className = "btn btn-outline";
      btn.textContent = "Add to collection";
      btn.onclick = () => attachMedia(item.id);
      box.append(btn);
      card.append(box);
    }
    return card;
  }

  async function loadCatalog() {
    message($("#catalog-status"), "Loading catalog…");
    $("#media-grid").replaceChildren();
    try {
      const q = new URLSearchParams({ page: state.page });
      if ($("#search-input").value.trim()) q.set("search", $("#search-input").value.trim());
      if ($("#type-filter").value) q.set("type", $("#type-filter").value);
      const result = await api(`/media?${q}`);
      state.media = result.data || [];
      state.lastPage = result.meta?.last_page || 1;
      state.page = result.meta?.current_page || state.page;
      state.media.forEach((m) => $("#media-grid").append(mediaCard(m, true)));
      message(
        $("#catalog-status"),
        state.media.length
          ? `${result.meta?.total ?? state.media.length} titles found.`
          : "No titles found.",
      );
      $("#page-label").textContent = `Page ${state.page} of ${state.lastPage}`;
      $("#prev-page").disabled = state.page <= 1;
      $("#next-page").disabled = state.page >= state.lastPage;
    } catch (e) {
      message($("#catalog-status"), `Could not load catalog: ${e.message}`, "error");
    }
  }

  async function attachMedia(id) {
    try {
      await api(`/users/${state.user.id}/collection/${id}`, { method: "POST" });
      toast("Added to your collection.");
    } catch (e) {
      toast(e.message);
    }
  }

  async function loadCollection() {
    message($("#collection-status"), "Loading your collection…");
    $("#collection-grid").replaceChildren();
    try {
      const result = await api(`/users/${state.user.id}/collection`);


      const payload = result.data ?? result;
      const collection = payload.collection ?? payload.data?.collection ?? [];
      const items = Array.isArray(collection)
        ? collection
        : Array.isArray(collection?.data)
          ? collection.data
          : [];

      items.forEach((item) => $("#collection-grid").append(mediaCard(item)));
      message(
        $("#collection-status"),
        items.length ? `${items.length} saved titles.` : "Your collection is empty.",
      );
    } catch (e) {
      message($("#collection-status"), `Could not load collection: ${e.message}`, "error");
    }
  }

  function clearStudioForm() {
    $("#media-form").reset();
    $("#edit-id").value = "";
    $("#form-title").textContent = "Publish new content";
    $("#save-media").textContent = "Publish";
    $("#cancel-edit").hidden = true;
    $("#cover-preview").hidden = true;
    clearErrors("err-");
  }

  function editMedia(item) {
    $("#edit-id").value = item.id;
    $("#media-title").value = item.title || "";
    $("#media-type").value = item.type || "";
    $("#media-genre").value = item.genre || "";
    $("#media-year").value = item.release_year || "";
    $("#media-description").value = item.description || "";
    $("#form-title").textContent = "Edit content";
    $("#save-media").textContent = "Save changes";
    $("#cancel-edit").hidden = false;
    if (item.cover_url) {
      $("#cover-preview").src = item.cover_url;
      $("#cover-preview").hidden = false;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadStudio() {
    if (state.user?.role !== "creator") {
      setView("catalog");
      return;
    }
    message($("#studio-status"), "Loading creator content…");
    $("#studio-list").replaceChildren();
    try {
      const result = await api("/creator/media");
      const items = result.data || [];
      items.forEach((item) => {
        const row = document.createElement("div");
        row.className = "studio-row";
        if (item.cover_url) {
          const img = document.createElement("img");
          img.src = item.cover_url;
          img.alt = item.title;
          img.onerror = () => img.remove();
          row.append(img);
        }
        const grow = document.createElement("div");
        grow.className = "grow";
        const title = document.createElement("strong");
        title.textContent = item.title;
        const small = document.createElement("small");
        small.textContent = item.type;
        grow.append(title, small);
        const edit = document.createElement("button");
        edit.className = "btn btn-outline";
        edit.textContent = "Edit";
        edit.onclick = () => editMedia(item);
        const del = document.createElement("button");
        del.className = "btn btn-outline";
        del.textContent = "Delete";
        del.onclick = () => deleteMedia(item.id);
        row.append(grow, edit, del);
        $("#studio-list").append(row);
      });
      message(
        $("#studio-status"),
        items.length ? `${items.length} published items.` : "No published content yet.",
      );
    } catch (e) {
      message($("#studio-status"), `Could not load Creator Studio: ${e.message}`, "error");
    }
  }

  async function saveMedia(event) {
    event.preventDefault();
    clearErrors("err-");
    message($("#studio-message"), "Saving content…");
    const id = $("#edit-id").value;
    const fd = new FormData($("#media-form"));
    if (!fd.get("cover")?.size) fd.delete("cover");
    let method = id ? "POST" : "POST";
    if (id) fd.append("_method", "PATCH");
    $("#save-media").disabled = true;
    try {
      await api(id ? `/creator/media/${id}` : "/creator/media", { method, body: fd });
      message(
        $("#studio-message"),
        id ? "Content updated." : "Content published successfully.",
        "success",
      );
      clearStudioForm();
      await Promise.all([loadStudio(), loadCatalog()]);
      toast("Content saved.");
    } catch (e) {
      showErrors(e.errors);
      message($("#studio-message"), e.message, "error");
    } finally {
      $("#save-media").disabled = false;
    }
  }

  async function deleteMedia(id) {
    if (!confirm("Delete this content?")) return;
    try {
      await api(`/creator/media/${id}`, { method: "DELETE" });
      toast("Content deleted.");
      await Promise.all([loadStudio(), loadCatalog()]);
    } catch (e) {
      toast(e.message);
    }
  }

  function bind() {
    document
      .querySelectorAll("[data-view]")
      .forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    $("#open-login").onclick = () => openAuth("login");
    $("#open-register").onclick = () => openAuth("register");
    $("#close-auth").onclick = closeAuth;
    $("#switch-auth-button").onclick = () =>
      openAuth(state.authMode === "login" ? "register" : "login");
    $("#auth-modal").addEventListener("click", (e) => {
      if (e.target === $("#auth-modal")) closeAuth();
    });
    $("#auth-form").addEventListener("submit", submitAuth);
    $("#search-button").onclick = () => {
      state.page = 1;
      loadCatalog();
    };
    $("#type-filter").onchange = () => {
      state.page = 1;
      loadCatalog();
    };
    $("#prev-page").onclick = () => {
      state.page = Math.max(1, state.page - 1);
      loadCatalog();
    };
    $("#next-page").onclick = () => {
      state.page = Math.min(state.lastPage, state.page + 1);
      loadCatalog();
    };
    $("#media-form").addEventListener("submit", saveMedia);
    $("#cancel-edit").onclick = clearStudioForm;
    $("#media-cover").onchange = () => {
      const file = $("#media-cover").files[0];
      if (file) {
        $("#cover-preview").src = URL.createObjectURL(file);
        $("#cover-preview").hidden = false;
      }
    };
  }


  async function init() {
    bind();
    await restoreSession();
    await loadCatalog();
  }
  init();
})();