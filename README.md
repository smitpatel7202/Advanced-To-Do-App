# To-Do App

🔗 Live Website: https://to-do-aapps.netlify.app
📂 GitHub Repository: https://github.com/smitpatel7202


Simple vanilla JS To-Do application with localStorage persistence.

Features
# To-Do App — Advanced

This is an enhanced, single-file (vanilla JS) todo app with a modern UI and useful productivity features. It stores data in localStorage so your todos persist across page reloads.

Highlights
- Rich composer with due date and priority
- Tags support (use @tag in the task text, or edit tags manually)
- Star tasks
- Drag-and-drop to reorder tasks (order is saved)
- Bulk actions: select visible items, delete selected
- Import / Export JSON backup
- Filters: All, Due Today, Overdue, Starred, Completed, Pending
- Sorting: Created, Due date, Priority
- Edit modal for full task editing (text, due date, priority, tags)
- Dark / Light theme with persistence
- Keyboard shortcuts: `n` focus new task, `/` focus search, `e` open first task for edit

Files
- `index.html` — main HTML with app shell, sidebar and modal
- `style.css` — modern styles, dark/light theme, responsive layout
- `script.js` — all app logic: persistence, drag/drop, import/export, filters, bulk actions

Usage
1. Open `index.html` in a browser (double-click or use a local server).
2. Type a task into the input. You can include `@tag` tokens inline to auto-add tags.
3. Choose a due date and priority (High/Medium/Low), then press Add or hit Enter.
4. Drag tasks to reorder, or use the star and edit buttons for actions.

Notes
- Data is stored in `localStorage` under the key `todoApp:advanced:v1`.
- Theme is stored under `todoApp:theme`.
- To backup your todos click Export; to restore, use Import and select a previously exported JSON file.

👨‍💻 Author

Smit Patel GitHub: https://github.com/smitpatel7202 LinkedIn: https://www.linkedin.com/in/patelsmit09
