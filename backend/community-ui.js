(() => {
  "use strict";

  const paths = {
    person: '<circle cx="32" cy="21" r="10"/><path d="M12 54v-5c0-10 9-17 20-17s20 7 20 17v5"/>',
    star: '<path d="m32 8 7 15 17 2-12 12 3 18-15-8-15 8 3-18L8 25l17-2Z"/>',
    planet: '<circle cx="32" cy="32" r="17"/><ellipse cx="32" cy="32" rx="29" ry="9" transform="rotate(-30 32 32)"/>',
    bolt: '<path d="M36 5 13 36h17l-2 23 23-32H34Z"/>'
  };

  function icon(kind) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "3");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths[kind] || paths.person;
    return svg;
  }

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function modal(title) {
    const dialog = node("dialog", "gggs-community-dialog");
    dialog.dataset.noScramble = "";
    const heading = node("h2", "", title);
    heading.id = "community-title-" + Math.random().toString(36).slice(2);
    dialog.setAttribute("aria-labelledby", heading.id);
    const close = node("button", "quiet-button", "Close");
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    const footer = node("div", "community-actions");
    footer.append(close);
    dialog.append(heading);
    document.body.append(dialog);
    return { dialog, footer };
  }

  const account = modal("Account");
  const accountBody = node("div");
  const accountStatus = node("p", "community-status");
  accountStatus.setAttribute("role", "status");
  account.dialog.append(accountBody, accountStatus, account.footer);

  const directory = modal("Public Profiles");
  directory.dialog.classList.add("community-directory");
  const search = node("input", "community-input");
  search.type = "search";
  search.placeholder = "Search usernames";
  search.maxLength = 24;
  search.setAttribute("aria-label", "Search public profiles");
  const directoryStatus = node("p", "community-status");
  directoryStatus.setAttribute("role", "status");
  const grid = node("div", "community-grid");
  const more = node("button", "quiet-button", "Load more");
  more.type = "button";
  more.hidden = true;
  directory.dialog.append(search, directoryStatus, grid, more, directory.footer);

  const detail = modal("Profile");
  const detailBody = node("div");
  detail.dialog.append(detailBody, detail.footer);

  let signedIn = false;
  let accountBusy = false;
  let directoryVersion = 0;
  let nextOffset = null;
  let currentQuery = "";

  function badgeList(profile) {
    const list = node("div", "community-badges");
    for (const badge of profile.badges) {
      const item = node("span", "community-badge");
      item.title = badge.description;
      item.append(icon("star"), document.createTextNode(badge.name));
      list.append(item);
    }
    return list;
  }

  function profileSummary(profile) {
    const box = node("div", "community-profile");
    const avatar = node("div", "community-avatar");
    avatar.append(icon(profile.avatar));
    const name = node("h3", "", profile.username);
    const subtitle = node("p", "community-status", `${profile.title} · Level ${profile.level}`);
    const points = node("p", "community-status", `${profile.points} lifetime points`);
    box.append(avatar, name, subtitle, points, badgeList(profile));
    return box;
  }

  async function task(operation) {
    if (accountBusy) return;
    accountBusy = true;
    accountStatus.textContent = "Please wait...";
    for (const control of accountBody.querySelectorAll("input, select, button")) control.disabled = true;
    try {
      await operation();
    } catch (error) {
      accountStatus.textContent = error.message;
    } finally {
      accountBusy = false;
      for (const control of accountBody.querySelectorAll("input, select, button")) control.disabled = false;
    }
  }

  function renderLogin() {
    accountBody.replaceChildren();
    const form = node("form", "community-form");
    const username = node("input", "community-input");
    username.id = "community-username";
    username.autocomplete = "username";
    username.setAttribute("autocapitalize", "none");
    username.spellcheck = false;
    username.required = true;
    username.pattern = "[A-Za-z0-9_]{3,24}";
    username.maxLength = 24;
    const password = node("input", "community-input");
    password.id = "community-password";
    password.type = "password";
    password.autocomplete = "current-password";
    password.required = true;
    password.minLength = 12;
    const userLabel = node("label", "", "Username:");
    userLabel.htmlFor = username.id;
    const passLabel = node("label", "", "Password:");
    passLabel.htmlFor = password.id;
    const login = node("button", "quiet-button community-primary", "Log in");
    login.type = "submit";
    const register = node("button", "quiet-button", "Create account");
    register.type = "button";
    const actions = node("div", "community-actions");
    actions.append(login, register);
    form.append(userLabel, username, passLabel, password, actions);
    accountBody.append(form);

    function authenticate(action) {
      if (!form.reportValidity()) return;
      const fields = { username: username.value.trim(), password: password.value };
      task(async () => {
        await accountRequest(action, fields);
        password.value = "";
        signedIn = true;
        await loadAccount();
        if (action === "register") accountStatus.textContent = "Account created. Your 100-point welcome reward is ready.";
      });
    }
    form.addEventListener("submit", event => {
      event.preventDefault();
      authenticate("login");
    });
    register.addEventListener("click", () => authenticate("register"));
  }

  function renderAccount(profile) {
    accountBody.replaceChildren(profileSummary(profile));
    accountBody.append(node("p", "community-status", `Balance: ${profile.balance} points`));

    const form = node("form", "community-form");
    const avatarLabel = node("label", "", "Profile icon:");
    avatarLabel.htmlFor = "community-avatar-choice";
    const avatar = node("select", "community-input");
    avatar.id = avatarLabel.htmlFor;
    for (const kind of Object.keys(paths)) {
      const option = node("option", "", kind[0].toUpperCase() + kind.slice(1));
      option.value = kind;
      avatar.append(option);
    }
    avatar.value = profile.avatar;
    const titleLabel = node("label", "", "Profile title:");
    titleLabel.htmlFor = "community-title-choice";
    const title = node("select", "community-input");
    title.id = titleLabel.htmlFor;
    for (const name of profile.titles) {
      const option = node("option", "", name);
      option.value = name;
      title.append(option);
    }
    title.value = profile.title;
    const hiddenLabel = node("label", "community-check");
    const hidden = node("input");
    hidden.type = "checkbox";
    hidden.checked = profile.hidden;
    hiddenLabel.append(hidden, document.createTextNode("Hide from profiles list"));
    const note = node("p", "community-status", "This hides your listing; it does not make your profile private.");
    const save = node("button", "quiet-button community-primary", "Save profile");
    save.type = "submit";
    form.append(avatarLabel, avatar, titleLabel, title, hiddenLabel, note, save);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fields = { avatar: avatar.value, title: title.value, hidden: hidden.checked };
      task(async () => {
        const result = await accountRequest("profile-save", fields);
        renderAccount(result.profile);
        accountStatus.textContent = "Profile saved.";
      });
    });
    accountBody.append(form);

    const actions = node("div", "community-actions");
    const daily = node("button", "quiet-button", profile.dailyAvailable ? "Claim daily reward: 25 points" : "Daily reward claimed");
    daily.type = "button";
    if (profile.dailyAvailable) {
      daily.addEventListener("click", () => task(async () => {
        const result = await accountRequest("daily");
        renderAccount(result.profile);
        accountStatus.textContent = "25 points awarded. Daily rewards reset at midnight UTC.";
      }));
    } else {
      daily.setAttribute("aria-disabled", "true");
    }
    const profiles = node("button", "quiet-button", "Public profiles");
    profiles.type = "button";
    profiles.addEventListener("click", () => {
      account.dialog.close();
      window.openGGGSProfiles();
    });
    const logout = node("button", "quiet-button", "Log out");
    logout.type = "button";
    logout.addEventListener("click", () => task(async () => {
      await accountRequest("logout");
      signedIn = false;
      renderLogin();
      accountStatus.textContent = "Signed out.";
    }));
    actions.append(daily, profiles, logout);
    const info = node("details", "community-rules");
    const summary = node("summary", "", "Rewards and badges");
    const rules = node("p", "community-status", "Welcome: 100 points once. Daily claim: 25 points. Each of your first five different games per UTC day: 5 points. Time in a game: 20 points per five minutes, capped at 100 daily. Music, Credits, Notes and Focus: 5 points each per day. Badges: Member on joining; Explorer after five different games; Regular after seven daily claims; Dedicated at 1,000 lifetime points. Every 100 lifetime points adds a level. These are cosmetic points, not money.");
    info.append(summary, rules);
    accountBody.append(actions, info);
  }

  async function loadAccount() {
    const session = await accountRequest("session");
    signedIn = Boolean(session.username);
    if (!signedIn) {
      renderLogin();
    } else {
      const result = await accountRequest("profile");
      renderAccount(result.profile);
    }
    accountStatus.textContent = "";
  }

  window.openGGGSAccount = function () {
    if (!account.dialog.open) account.dialog.showModal();
    task(loadAccount);
  };

  async function loadDirectory(reset) {
    const version = ++directoryVersion;
    if (reset) {
      grid.replaceChildren();
      nextOffset = 0;
      currentQuery = search.value.trim();
    }
    more.hidden = true;
    directoryStatus.textContent = "Loading profiles...";
    try {
      const result = await accountRequest("profiles", { query: currentQuery, offset: nextOffset || 0 });
      if (version !== directoryVersion) return;
      for (const profile of result.profiles) {
        if (profile.hidden) continue;
        const card = node("button", "community-person-card");
        card.type = "button";
        card.append(profileSummary(profile));
        card.addEventListener("click", () => {
          detailBody.replaceChildren(profileSummary(profile));
          if (!detail.dialog.open) detail.dialog.showModal();
        });
        grid.append(card);
      }
      nextOffset = result.next;
      more.hidden = nextOffset === null;
      directoryStatus.textContent = grid.children.length
        ? `${grid.children.length} profiles shown.`
        : nextOffset === null ? "No listed profiles found." : "No listed profiles on this page. Load more to continue.";
    } catch (error) {
      if (version !== directoryVersion) return;
      directoryStatus.textContent = error.message;
      more.textContent = "Retry";
      more.hidden = false;
    }
  }

  let searchTimer;
  search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    directoryVersion++;
    searchTimer = setTimeout(() => loadDirectory(true), 300);
  });
  more.addEventListener("click", () => {
    more.textContent = "Load more";
    loadDirectory(false);
  });
  window.openGGGSProfiles = function () {
    if (!directory.dialog.open) directory.dialog.showModal();
    loadDirectory(true);
  };

  let heartbeatBusy = false;
  let lastSeenId = "";
  let lastSentAt = 0;
  async function trackActivity() {
    if (!signedIn || heartbeatBusy || document.hidden || !document.hasFocus()) return;
    const address = document.getElementById("browser-address");
    if (!address) return;
    const route = address.value.toLowerCase();
    let id = "";
    if (route.startsWith("gggs://games/")) {
      const frame = document.querySelector(".browser-view:not([hidden]) iframe.game-frame");
      if (!frame) return;
      id = route.split("/").pop();
    } else {
      const sections = {
        "gggs://music": "music", "gggs://credits": "credits",
        "gggs://apps/notes": "notes", "gggs://apps/focus": "focus"
      };
      id = sections[route] || "";
    }
    if (!id) {
      lastSeenId = "";
      return;
    }
    const now = Date.now();
    if (id === lastSeenId && now - lastSentAt < 19000) return;
    heartbeatBusy = true;
    lastSeenId = id;
    lastSentAt = now;
    try {
      await accountRequest("activity", { id });
    } catch (error) {
      console.warn("[GGGS rewards]", error.message);
    } finally {
      heartbeatBusy = false;
    }
  }

  accountRequest("session").then(session => {
    signedIn = Boolean(session.username);
  }).catch(() => {});
  window.setInterval(trackActivity, 5000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) trackActivity();
  });
})();
