# 💸 Expense Tracker (Vanilla JavaScript)

A clean, responsive expense tracker built with **HTML, CSS and plain JavaScript** (no frameworks). Data is saved in the browser using `localStorage`.

## Features

- Add, edit and delete income / expense transactions
- Live totals: income, expenses and balance
- Category-wise expense breakdown with progress bars
- Search, filter (type, category, month) and sort
- Export the current view to CSV
- Dark / light theme (remembers your choice)
- Form validation and XSS-safe rendering
- Fully responsive

## JavaScript Concepts Practiced

- Centralized `state` object and a single `render()` function
- Pure helper functions (`getVisibleTransactions`, `calculateTotals`, `expensesByCategory`)
- Array methods: `filter`, `map`, `reduce`, `sort`, `find`
- Event delegation for the transaction list
- `localStorage` with safe `JSON.parse`
- `Intl.NumberFormat`, `Blob` and `URL.createObjectURL`

## Run Locally

```bash
cd Expense-Tracker
# open index.html in your browser
```

## Project Structure

```text
Expense-Tracker/
├── index.html
├── style.css
├── javascript.js
└── README.md
```

## Ideas for Next Steps

- Monthly budget limit with warnings
- Charts (Chart.js) for spending trends
- Recurring transactions
- Convert to React as a follow-up project

## License

MIT

Mian Hannan
