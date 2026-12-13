/*
  Free Trials Finder
  ------------------
  This file runs in the browser. It is plain JavaScript: no React, no
  npm packages, no build step.

  Flow:
  1. Find the boxes already written in index.html.
  2. Ask the server for data/trials.json (fetch).
  3. Remember the visitor's filters in one object named state.
  4. Whenever a filter changes, draw the matching offers again.

  Words used below, if you last wrote C++:
  - const     a binding you will not point at a different value
  - let       a binding you will reassign
  - function  a reusable block of steps, like a C++ function
  - ===       equal value and equal type (1 === "1" is false)
*/

// The filters. One object so every control writes to the same place.
// `state` itself stays this object; the fields inside it change.
const state = {
  query: "",
  category: "All",
  noCard: false,
  sort: "longest",
  view: "all",
};

// Filled in after trials.json loads. null means "not loaded yet".
let catalog = null;

// A lookup of service names that the catalog calls best picks.
// Set is a collection of unique values with a fast .has() check.
let bestNames = new Set();

const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const sortSelect = document.getElementById("sort");
const noCardInput = document.getElementById("no-card");
const clearButton = document.getElementById("clear");
const results = document.getElementById("results");
const countLine = document.getElementById("count");
const emptyLine = document.getElementById("empty");
const errorLine = document.getElementById("error");
const viewTitle = document.getElementById("view-title");
const viewNote = document.getElementById("view-note");
const statsLine = document.getElementById("stats");

// Wire the controls first, then load the data. A click that happens
// during the load still updates `state`, and the first draw uses it.
wireControls();
loadCatalog();

function loadCatalog() {
  // Relative path on purpose: no leading slash.
  // It resolves to data/trials.json next to this site, both on
  // http://localhost:8000/ and at
  // https://mckelvey-labs.github.io/free-trials/
  // A leading slash would ask the domain root and 404 on GitHub Pages.
  fetch("data/trials.json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("trials.json returned " + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      catalog = data;
      bestNames = new Set(data.groupings.bestPicks.services);
      fillHeader(data);
      fillCategories(data.offers);
      render();
    })
    .catch(function () {
      // Opening index.html as a file:// URL makes fetch fail.
      // A local server (Live Server or python -m http.server) fixes it.
      showError(
        "The offer list could not be loaded from data/trials.json. " +
          "Start a local server from this folder, then open the site " +
          "at that server's address. Double-clicking index.html leaves " +
          "the page on a file:// address, and browsers block fetch there."
      );
    });
}

function fillHeader(data) {
  const meta = data.meta;
  document.getElementById("cadence").textContent = meta.refreshCadence;
  const updated = document.getElementById("last-updated");
  updated.setAttribute("datetime", meta.lastUpdated);
  updated.textContent = meta.lastUpdatedLabel;
  document.getElementById("verification-note").textContent = meta.verificationNote;

  const noCardValue = data.groupings.noCardTrials.card;
  const minDays = data.groupings.longestTrials.minDays;
  let noCardCount = 0;
  let longCount = 0;
  data.offers.forEach(function (offer) {
    if (offer.card === noCardValue) noCardCount += 1;
    if (offer.days >= minDays) longCount += 1;
  });

  // Separate spans so a phone wraps a whole phrase, not the word "longer".
  statsLine.replaceChildren(
    el("span", "", data.offers.length + " offers"),
    el("span", "", noCardCount + " need no card"),
    el("span", "", longCount + " are " + minDays + " days or longer")
  );
}

// Add one <option> per category. "All" is already in the HTML.
function fillCategories(offers) {
  const seen = [];
  offers.forEach(function (offer) {
    if (seen.indexOf(offer.category) === -1) seen.push(offer.category);
  });
  seen.sort();
  seen.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categorySelect.appendChild(option);
  });
}

function wireControls() {
  searchInput.addEventListener("input", function () {
    state.query = searchInput.value;
    render();
  });

  categorySelect.addEventListener("change", function () {
    state.category = categorySelect.value;
    render();
  });

  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render();
  });

  noCardInput.addEventListener("change", function () {
    state.noCard = noCardInput.checked;
    render();
  });

  clearButton.addEventListener("click", function () {
    state.query = "";
    state.category = "All";
    state.noCard = false;
    state.sort = "longest";
    state.view = "all";
    searchInput.value = "";
    categorySelect.value = "All";
    noCardInput.checked = false;
    sortSelect.value = "longest";
    setPressedView("all");
    render();
  });

  const viewButtons = document.querySelectorAll(".view");
  viewButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.view = button.getAttribute("data-view");
      setPressedView(state.view);
      render();
    });
  });

  // Pressing Enter in the form must not reload the page.
  document.getElementById("filters").addEventListener("submit", function (event) {
    event.preventDefault();
  });
}

function setPressedView(view) {
  document.querySelectorAll(".view").forEach(function (button) {
    const on = button.getAttribute("data-view") === view;
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function render() {
  if (!catalog) return;

  const matches = filterOffers(catalog.offers);
  sortOffers(matches);

  const copy = viewCopy();
  viewTitle.textContent = copy.title;
  viewNote.textContent = copy.text;
  countLine.textContent = matches.length + " of " + catalog.offers.length + " offers";

  // Drop the previous cards, then build the new list.
  results.textContent = "";
  emptyLine.hidden = matches.length !== 0;
  errorLine.hidden = true;

  matches.forEach(function (offer) {
    results.appendChild(renderCard(offer));
  });
}

// Keep an offer only when every active filter agrees.
// This mirrors the original catalog: search looks at the service,
// category, catch, and price-after text. "No card" means card === "No".
function filterOffers(offers) {
  const query = state.query.trim().toLowerCase();
  const noCardValue = catalog.groupings.noCardTrials.card;
  const minDays = catalog.groupings.longestTrials.minDays;

  return offers.filter(function (offer) {
    if (state.view === "best" && !bestNames.has(offer.service)) return false;
    if (state.view === "longest" && offer.days < minDays) return false;
    if (state.view === "nocard" && offer.card !== noCardValue) return false;
    if (state.noCard && offer.card !== noCardValue) return false;
    if (state.category !== "All" && offer.category !== state.category) return false;
    if (!query) return true;

    const haystack = [offer.service, offer.category, offer.catch, offer.after]
      .join(" ")
      .toLowerCase();
    return haystack.indexOf(query) !== -1;
  });
}

// Sort changes the array it is given. filterOffers already returned a
// new array, so the catalog's original order stays intact.
// Same length: fall back to the service name, A to Z.
function sortOffers(offers) {
  offers.sort(function (a, b) {
    if (a.days !== b.days) {
      if (state.sort === "shortest") return a.days - b.days;
      return b.days - a.days;
    }
    return a.service.localeCompare(b.service);
  });
}

function viewCopy() {
  if (state.view === "best") {
    return {
      title: "Best picks",
      text: catalog.groupings.bestPicks.description,
    };
  }
  if (state.view === "longest") {
    return {
      title: "Longest trials",
      text: catalog.groupings.longestTrials.description,
    };
  }
  if (state.view === "nocard") {
    return {
      title: "No-card trials",
      text: catalog.groupings.noCardTrials.description,
    };
  }
  return {
    title: "All offers",
    text: "Every offer in the catalog. The sections and filters narrow the list.",
  };
}

function renderCard(offer) {
  const card = el("article", "card");
  if (bestNames.has(offer.service)) card.classList.add("is-best");

  // Category gets the full width. The card badge sits beside the day
  // count below, where a phone has room for both without squeezing
  // a long category onto two lines.
  card.appendChild(el("p", "category", offer.category));

  const title = el("h3", "service");
  const url = safeHttpUrl(offer.url);
  if (url) {
    title.appendChild(makeLink(url, offer.service, "service-link"));
  } else {
    title.textContent = offer.service;
  }
  card.appendChild(title);

  if (bestNames.has(offer.service)) {
    card.appendChild(el("p", "best-tag", "Best pick"));
  }

  // The big number is `days`, which is what the sort uses.
  // `length` is the human phrase ("3 months at $0"). Skip it when it
  // would repeat the number, as in length "30 days" with days 30.
  const lengthRow = el("div", "length-row");
  const length = el("p", "length");
  length.appendChild(el("span", "days-num", String(offer.days)));
  length.appendChild(document.createTextNode(" days"));
  lengthRow.appendChild(length);
  lengthRow.appendChild(el("p", "badge " + badgeClass(offer.card), cardLabel(offer.card)));
  card.appendChild(lengthRow);
  if (offer.length !== offer.days + " days") {
    card.appendChild(el("p", "length-phrase", offer.length));
  }

  card.appendChild(el("p", "after", "Price after trial: " + offer.after));
  card.appendChild(el("p", "catch", offer.catch));

  const foot = el("div", "card-foot");
  foot.appendChild(el("p", "verified", "Verified " + formatDate(offer.verified)));
  if (url) {
    const provider = makeLink(url, "Provider page", "provider-link");
    provider.setAttribute(
      "aria-label",
      "Open the " + offer.service + " provider page in a new tab"
    );
    foot.appendChild(provider);
  }
  card.appendChild(foot);
  return card;
}

// Build an element and, optionally, set its text.
// textContent escapes < and & for us, so offer text cannot become HTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Every outbound link opens a new tab and uses rel="noopener" so the
// other site cannot reach back into this tab with window.opener.
function makeLink(url, label, className) {
  const link = el("a", className, label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

// Only http(s) addresses become links. Anything else is shown as text.
function safeHttpUrl(url) {
  if (typeof url !== "string") return "";
  if (url.indexOf("https://") === 0 || url.indexOf("http://") === 0) return url;
  return "";
}

function cardLabel(card) {
  if (card === "No") return "No card required";
  if (card === "Yes") return "Card required";
  if (card === "Typically") return "Card typically required";
  return card;
}

function badgeClass(card) {
  if (card === "No") return "badge-no";
  if (card === "Yes") return "badge-yes";
  return "badge-typical";
}

// "2026-11-30" -> "Nov 30, 2026".
// Splitting the string avoids the Date object, which can show the
// previous day when the clock is behind UTC.
function formatDate(iso) {
  const parts = String(iso).split("-");
  if (parts.length !== 3) return String(iso);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIndex = Number(parts[1]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return String(iso);
  return months[monthIndex] + " " + Number(parts[2]) + ", " + parts[0];
}

function showError(message) {
  statsLine.textContent = "Offers unavailable";
  errorLine.hidden = false;
  errorLine.textContent = message;
  results.textContent = "";
  emptyLine.hidden = true;
}
