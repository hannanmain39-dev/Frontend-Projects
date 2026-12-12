# 🎬 Movie Search App (JavaScript + API)

A responsive movie search app built with vanilla HTML, CSS and JavaScript using the [OMDb API](https://www.omdbapi.com/).

## Features

- Live search with debounce and request cancellation (`AbortController`)
- Movie details: rating, genre, runtime, director, cast and plot
- Favorites saved in `localStorage`
- "Load more" pagination
- Loading, error and missing-poster states
- Responsive layout, no build step, no dependencies

## Run locally

1. Get a free API key from <https://www.omdbapi.com/apikey.aspx> and activate it from the email.
2. Open `index.html` in a browser (or use VS Code Live Server).
3. Paste your key when the app asks for it.

The key is stored only in your browser. It is never committed to the repository.

## Deploy with GitHub Pages

Repository **Settings → Pages → Deploy from a branch → `main` / root**.

## Project structure

```text
Movie-Search-App/
├── index.html
├── style.css
├── javascript.js
└── README.md
```
