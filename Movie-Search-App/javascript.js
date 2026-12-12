const API_URL = "https://www.omdbapi.com/";

const $ = (selector) => document.querySelector(selector);
const searchForm = $("#searchForm");
const searchInput = $("#searchInput");
const statusEl = $("#status");
const grid = $("#grid");
const loadMoreBtn = $("#loadMore");
const detailsDialog = $("#detailsDialog");
const detailsEl = $("#details");
const keyDialog = $("#keyDialog");
const keyInput = $("#keyInput");

// ---------- Storage ----------
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked ho to app phir bhi chalti rahe
  }
}

// OMDb key 6-10 letters/digits ki hoti hai (email nahi)
const isValidKey = (key) => /^[a-z0-9]{6,10}$/i.test(key);

// Purani galat value (jaise email) saved ho to hata do
let savedKey = load("omdbKey", "");
if (savedKey && !isValidKey(savedKey)) {
  savedKey = "";
  try {
    localStorage.removeItem("omdbKey");
  } catch {}
}

const state = {
  apiKey: savedKey,
  favorites: load("favorites", []),
  view: "search",
  query: "",
  page: 1,
  results: [],
  total: 0,
};

let searchController;
let detailsController;
let debounceTimer;

// ---------- API ----------
async function omdb(params, signal) {
  const url = new URL(API_URL);
  url.search = new URLSearchParams({ apikey: state.apiKey, ...params });

  const res = await fetch(url, { signal });
  if (res.status === 401) throw new Error("API key ghalat hai ya activate nahi hui (ya daily limit khatam).");
  if (!res.ok) throw new Error(`Server error (${res.status}).`);

  const data = await res.json();
  if (data.Response === "False") throw new Error(data.Error);
  return data;
}

async function search(page = 1) {
  if (!state.apiKey) return openKeyDialog();

  searchController?.abort(); // purani request cancel
  searchController = new AbortController();

  if (page === 1) {
    state.results = [];
    state.total = 0;
    render();
  }
  loadMoreBtn.disabled = true;
  statusEl.textContent = "Loading...";

  try {
    const data = await omdb({ s: state.query, type: "movie", page }, searchController.signal);
    const known = new Set(state.results.map((m) => m.imdbID));
    // OMDb kabhi duplicate results bhejta hai
    for (const movie of data.Search) {
      if (!known.has(movie.imdbID)) {
        known.add(movie.imdbID);
        state.results.push(movie);
      }
    }
    state.page = page;
    state.total = Number(data.totalResults);
    render();
  } catch (err) {
    if (err.name === "AbortError") return;
    render();
    if (state.view === "search") statusEl.textContent = err.message;
  }
  loadMoreBtn.disabled = false;
}

// ---------- UI ----------
// textContent use kiya hai taake API data se XSS na ho
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function poster(movie) {
  const fallback = () => el("div", { className: "poster", textContent: "No poster" });
  if (!movie.Poster || movie.Poster === "N/A") return fallback();

  const img = el("img", { className: "poster", src: movie.Poster, alt: `${movie.Title} poster`, loading: "lazy" });
  img.onerror = () => img.replaceWith(fallback());
  return img;
}

const isFavorite = (id) => state.favorites.some((m) => m.imdbID === id);

function toggleFavorite({ imdbID, Title, Year, Poster }) {
  state.favorites = isFavorite(imdbID)
    ? state.favorites.filter((m) => m.imdbID !== imdbID)
    : [...state.favorites, { imdbID, Title, Year, Poster }];
  save("favorites", state.favorites);
  render();
}

function card(movie) {
  const open = el("button", { className: "open" },
    poster(movie),
    el("h3", { textContent: movie.Title }),
    el("p", { textContent: movie.Year }));
  open.onclick = () => showDetails(movie.imdbID);

  const fav = el("button", {
    className: "fav secondary",
    textContent: isFavorite(movie.imdbID) ? "★ Remove" : "☆ Favorite",
  });
  fav.onclick = () => toggleFavorite(movie);

  return el("article", { className: "card" }, open, fav);
}

function render() {
  const isFavView = state.view === "favorites";
  const list = isFavView ? state.favorites : state.results;

  grid.replaceChildren(...list.map(card));
  $("#favCount").textContent = state.favorites.length;
  searchForm.hidden = isFavView;
  loadMoreBtn.hidden = isFavView || state.results.length === 0 || state.page * 10 >= state.total;

  if (isFavView) {
    statusEl.textContent = list.length ? "" : "Abhi koi favorite nahi.";
  } else {
    statusEl.textContent = list.length ? `${state.total} results` : "Kam az kam 3 characters likhein.";
  }
}

async function showDetails(id) {
  if (!state.apiKey) return openKeyDialog();

  detailsController?.abort();
  detailsController = new AbortController();
  detailsEl.replaceChildren(el("p", { textContent: "Loading..." }));
  detailsDialog.showModal();

  try {
    const m = await omdb({ i: id, plot: "full" }, detailsController.signal);
    const line = (label, value) =>
      el("p", {}, el("strong", { textContent: `${label}: ` }), value);

    detailsEl.replaceChildren(
      el("div", { className: "detail" },
        poster(m),
        el("div", {},
          el("h2", { textContent: `${m.Title} (${m.Year})` }),
          line("IMDb", `⭐ ${m.imdbRating}`),
          line("Genre", m.Genre),
          line("Runtime", m.Runtime),
          line("Director", m.Director),
          line("Cast", m.Actors),
          el("p", { textContent: m.Plot }))));
  } catch (err) {
    if (err.name !== "AbortError") {
      detailsEl.replaceChildren(el("p", { textContent: err.message }));
    }
  }
}

function openKeyDialog() {
  keyInput.value = state.apiKey;
  keyDialog.showModal();
}

function setView(view) {
  state.view = view;
  $("#searchTab").classList.toggle("active", view === "search");
  $("#favTab").classList.toggle("active", view === "favorites");
  render();
}

// ---------- Events ----------
function startSearch() {
  clearTimeout(debounceTimer);
  const query = searchInput.value.trim();
  if (query.length < 3) {
    searchController?.abort();
    state.query = "";
    state.results = [];
    state.total = 0;
    render();
    return;
  }
  state.query = query;
  search(1);
}

searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(startSearch, 500); // debounce
});

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  startSearch();
});

loadMoreBtn.addEventListener("click", () => search(state.page + 1));
$("#searchTab").addEventListener("click", () => setView("search"));
$("#favTab").addEventListener("click", () => setView("favorites"));
$("#keyBtn").addEventListener("click", openKeyDialog);
$("#keyCancel").addEventListener("click", () => keyDialog.close());
$(".close").addEventListener("click", () => detailsDialog.close());
detailsDialog.addEventListener("close", () => detailsController?.abort());

$("#keyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const key = keyInput.value.trim();
  if (!isValidKey(key)) {
    alert("Yeh API key nahi lag rahi (email mat daalo). Email mein aayi 8 character ki key daalo.");
    return;
  }
  state.apiKey = key;
  save("omdbKey", key);
  keyDialog.close();
  if (state.query) search(1);
});

render();
if (!state.apiKey) openKeyDialog();
