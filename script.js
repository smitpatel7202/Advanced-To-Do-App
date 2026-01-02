// script.js - advanced todo app
// Data shape: { id, text, dueDate, completed, createdAt, priority, tags:[], order, starred }

const LS_KEY = 'todoApp:advanced:v1';
const THEME_KEY = 'todoApp:theme';

// Storage helpers
function loadTodos(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    return raw? JSON.parse(raw) : [];
  }catch(e){ console.error('Failed to load todos', e); return []; }
}
function saveTodos(list){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(list)); }
  catch(e){ console.error('Failed to save todos', e); }
}

// DOM refs
const todoForm = document.getElementById('todoForm');
const todoInput = document.getElementById('todoInput');
const dueDateInput = document.getElementById('dueDate');
const prioritySelect = document.getElementById('priority');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const itemsLeft = document.getElementById('itemsLeft');
const clearCompletedBtn = document.getElementById('clearCompleted');
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
const searchInput = document.getElementById('searchInput');
const themeToggle = document.getElementById('themeToggle');
const themeLabel = document.getElementById('themeLabel');
const sortSelect = document.getElementById('sortSelect');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');
const clearAllBtn = document.getElementById('clearAllBtn');
// mobile duplicates (shown only on small screens)
const exportBtnMobile = document.getElementById('exportBtnMobile');
const importInputMobile = document.getElementById('importInputMobile');
const clearAllBtnMobile = document.getElementById('clearAllBtnMobile');
const mobileActionsToggle = document.getElementById('mobileActionsToggle');
const mobileActionsDropdown = document.getElementById('mobileActionsDropdown');
const sidebarToggle = document.getElementById('sidebarToggle');
const overlay = document.getElementById('overlay');
const selectAllBox = document.getElementById('selectAll');
const deleteSelectedBtn = document.getElementById('deleteSelected');
const menuButtons = Array.from(document.querySelectorAll('.menu-btn'));

// Modal refs
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editText = document.getElementById('editText');
const editDue = document.getElementById('editDue');
const editPriority = document.getElementById('editPriority');
const editTags = document.getElementById('editTags');
const cancelEdit = document.getElementById('cancelEdit');

let todos = loadTodos();
let filter = 'all';
let searchTerm = '';

// Utilities
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
function isOverdue(due){ if(!due) return false; const now = new Date(); const d = new Date(due + 'T23:59:59'); return d < now; }
function parseTags(text){
  // extract @tag tokens or comma list fallback
  const tags = [];
  const atMatches = text.match(/@([\w-]+)/g);
  if(atMatches) atMatches.forEach(m=> tags.push(m.slice(1).toLowerCase()));
  return tags;
}

// Rendering
function buildVisible(){
  let list = [...todos];
  // menu filters
  const activeMenu = document.querySelector('.menu-btn.active')?.dataset.filter || 'all';
  if(activeMenu === 'today'){
    const today = new Date().toISOString().slice(0,10);
    list = list.filter(t => t.dueDate === today);
  } else if(activeMenu === 'overdue'){
    list = list.filter(t => isOverdue(t.dueDate) && !t.completed);
  } else if(activeMenu === 'starred'){
    list = list.filter(t => t.starred);
  }

  if(filter === 'completed') list = list.filter(t=>t.completed);
  if(filter === 'pending') list = list.filter(t=>!t.completed);

  if(searchTerm){
    const s = searchTerm.toLowerCase();
    list = list.filter(t => t.text.toLowerCase().includes(s) || (t.tags || []).some(tag=>tag.includes(s)) || (t.priority||'').includes(s));
  }

  // sort
  const sortKey = sortSelect.value;
  if(sortKey === 'created') list.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
  if(sortKey === 'due') list.sort((a,b)=> {
    if(!a.dueDate) return 1; if(!b.dueDate) return -1; return new Date(a.dueDate) - new Date(b.dueDate);
  });
  if(sortKey === 'priority'){
    const map = { high: 0, medium: 1, low: 2 };
    list.sort((a,b)=> (map[a.priority]||1) - (map[b.priority]||1));
  }

  // stable order fallback: use order prop
  list.sort((a,b)=> (a.order||0) - (b.order||0));
  return list;
}

function render(){
  const visible = buildVisible();
  todoList.innerHTML = '';
  if(visible.length === 0){
    const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = 'No todos — add one above.'; todoList.appendChild(empty);
  }

  visible.forEach((t, index)=>{
    const li = document.createElement('li');
    li.className = 'todo-item' + (t.completed? ' completed':'');
    li.draggable = true;
    li.dataset.id = t.id;

    // left controls container (drag handle, select, checkbox)
    const leftWrap = document.createElement('div'); leftWrap.className = 'item-left';
    const drag = document.createElement('div'); drag.className = 'drag-handle'; drag.textContent = '≡';
    drag.title = 'Drag to reorder';

    // compact select toggle (single visible checkbox for completion only)
    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'select-toggle';
    selectBtn.title = 'Select item';
    selectBtn.setAttribute('aria-pressed', !!t._selected);
    selectBtn.textContent = t._selected ? '✓' : '';
    selectBtn.addEventListener('click', ()=>{
      t._selected = !t._selected;
      selectBtn.setAttribute('aria-pressed', t._selected);
      selectBtn.textContent = t._selected ? '✓' : '';
      updateSelectAllState();
    });

    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = t.completed; checkbox.addEventListener('change', ()=> toggleComplete(t.id));

    leftWrap.appendChild(drag);
    leftWrap.appendChild(selectBtn);
    leftWrap.appendChild(checkbox);

    const textWrap = document.createElement('div'); textWrap.className = 'text item-main';
    const title = document.createElement('div'); title.className = 'title'; title.textContent = t.text;
    const meta = document.createElement('div'); meta.className = 'meta';
    if(t.dueDate){ const dueSpan = document.createElement('span'); dueSpan.textContent = `Due: ${t.dueDate}`; if(isOverdue(t.dueDate) && !t.completed) dueSpan.className = 'overdue'; meta.appendChild(dueSpan); }
    if(t.tags && t.tags.length){
      const tagWrap = document.createElement('div'); t.tags.forEach(tag => { const s = document.createElement('span'); s.className='tag'; s.textContent = tag; tagWrap.appendChild(s); }); meta.appendChild(tagWrap);
    }

    textWrap.appendChild(title); if(meta.children.length) textWrap.appendChild(meta);

  const priorityBadge = document.createElement('div'); priorityBadge.className = `priority-badge priority-${t.priority||'medium'}`; priorityBadge.textContent = (t.priority||'medium').toUpperCase();

  const rightWrap = document.createElement('div'); rightWrap.className = 'item-right';
  const actions = document.createElement('div'); actions.className = 'actions';
  const starBtn = document.createElement('button');
  starBtn.className='icon-btn';
  starBtn.textContent = t.starred ? '★' : '☆';
  starBtn.title = 'Star';
  starBtn.setAttribute('aria-label','Star');
  starBtn.addEventListener('click', ()=>{ t.starred = !t.starred; saveTodos(todos); render(); });

  const editBtn = document.createElement('button');
  editBtn.className = 'icon-btn';
  editBtn.setAttribute('aria-label','Edit');
  editBtn.title = 'Edit';
  // pencil icon
  editBtn.innerHTML = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 0 0 0-1.42l-2.34-2.34a1.003 1.003 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"/></svg>';
  editBtn.addEventListener('click', ()=> openEdit(t.id));

  const delBtn = document.createElement('button');
  delBtn.className = 'icon-btn warn';
  delBtn.setAttribute('aria-label','Delete');
  delBtn.title = 'Delete';
  // trash icon
  delBtn.innerHTML = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>';
  delBtn.addEventListener('click', ()=> { deleteTodo(t.id); });
    actions.appendChild(starBtn); actions.appendChild(editBtn); actions.appendChild(delBtn);

    rightWrap.appendChild(priorityBadge);
    rightWrap.appendChild(actions);

    // append in grid order: left, main, right
    li.appendChild(leftWrap);
    li.appendChild(textWrap);
    li.appendChild(rightWrap);

    // drag events
    li.addEventListener('dragstart', (e)=>{ li.classList.add('dragging'); e.dataTransfer.setData('text/plain', t.id); });
    li.addEventListener('dragend', ()=>{ li.classList.remove('dragging'); Array.from(todoList.children).forEach(c=>c.classList.remove('over')); saveOrderFromDOM(); });
    li.addEventListener('dragover', (e)=>{ e.preventDefault(); const over = e.currentTarget; Array.from(todoList.children).forEach(c=>c.classList.remove('over')); over.classList.add('over'); });
    li.addEventListener('drop', (e)=>{
      e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); const targetId = t.id; reorder(id, targetId);
    });

    todoList.appendChild(li);
  });

  const left = todos.filter(t=>!t.completed).length; itemsLeft.textContent = left;
  updateSelectAllState();
}

// CRUD
function addTodo(text, dueDate=null, priority='medium', tags=[]){
  const trimmed = text.trim(); if(!trimmed) return showValidationError('Please enter a task.');
  const newTodo = { id: uid(), text: trimmed, dueDate: dueDate||null, completed:false, createdAt:new Date().toISOString(), priority: priority||'medium', tags: tags||[], order: todos.length, starred:false };
  todos.push(newTodo); saveTodos(todos); render(); todoInput.value=''; dueDateInput.value=''; prioritySelect.value='medium'; todoInput.focus();
}

function openEdit(id){
  const t = todos.find(x=>x.id===id); if(!t) return;
  editModal.setAttribute('aria-hidden','false'); editText.value = t.text; editDue.value = t.dueDate||''; editPriority.value = t.priority||'medium'; editTags.value = (t.tags||[]).join(','); editForm.dataset.id = id; editText.focus();
}

function saveEdit(){
  const id = editForm.dataset.id; const t = todos.find(x=>x.id===id); if(!t) return;
  t.text = editText.value.trim() || t.text; t.dueDate = editDue.value || null; t.priority = editPriority.value; t.tags = editTags.value.split(',').map(s=>s.trim()).filter(Boolean);
  saveTodos(todos); closeEdit(); render();
}

function closeEdit(){ editModal.setAttribute('aria-hidden','true'); editForm.dataset.id = ''; }

function deleteTodo(id){ todos = todos.filter(t=>t.id!==id); saveTodos(todos); render(); }

function toggleComplete(id){ const t = todos.find(x=>x.id===id); if(t){ t.completed = !t.completed; saveTodos(todos); render(); } }

function clearCompleted(){ todos = todos.filter(t=>!t.completed); saveTodos(todos); render(); }

function clearAll(){ if(!confirm('Clear ALL todos? This cannot be undone.')) return; todos = []; saveTodos(todos); render(); }

// reorder helpers
function reorder(dragId, dropId){
  const from = todos.findIndex(t=>t.id===dragId); const to = todos.findIndex(t=>t.id===dropId); if(from<0||to<0) return;
  const [item] = todos.splice(from,1); todos.splice(to,0,item);
  // reassign order
  todos.forEach((t,i)=> t.order = i);
  saveTodos(todos); render();
}
function saveOrderFromDOM(){ Array.from(todoList.children).forEach((li,i)=>{ const id = li.dataset.id; const t = todos.find(x=>x.id===id); if(t) t.order = i; }); saveTodos(todos); }

// bulk helpers
function updateSelectAllState(){
  const allVisible = buildVisible(); if(allVisible.length===0){ selectAllBox.checked = false; selectAllBox.indeterminate = false; return; }
  const selCount = allVisible.filter(t=>t._selected).length; selectAllBox.checked = selCount === allVisible.length; selectAllBox.indeterminate = selCount>0 && selCount < allVisible.length;
}
function selectAllVisible(yes){ buildVisible().forEach(t=> t._selected = yes); render(); }
function deleteSelected(){ if(!confirm('Delete selected tasks?')) return; const keep = todos.filter(t=>!t._selected); todos = keep; saveTodos(todos); render(); }

// Export / Import
function exportJSON(){ const data = JSON.stringify(todos, null, 2); const blob = new Blob([data], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'todos.json'; a.click(); URL.revokeObjectURL(url); }
function importJSON(file){ const reader = new FileReader(); reader.onload = e => { try{ const parsed = JSON.parse(e.target.result); if(Array.isArray(parsed)){ todos = parsed; todos.forEach((t,i)=> t.order = t.order ?? i); saveTodos(todos); render(); } else alert('Invalid file'); } catch(err){ alert('Import failed: '+err.message); } }; reader.readAsText(file);
}

// UI helpers
let validationTimer = null;
function showValidationError(msg){ const prev = document.querySelector('.validation'); if(prev) prev.remove(); const div = document.createElement('div'); div.className='validation'; div.textContent = msg; div.style.color='var(--danger)'; div.style.marginTop='6px'; todoForm.parentNode.insertBefore(div, todoForm.nextSibling); if(validationTimer) clearTimeout(validationTimer); validationTimer = setTimeout(()=> div.remove(), 3000); }

// events
todoForm.addEventListener('submit', (e)=>{ e.preventDefault(); const tags = parseTags(todoInput.value); addTodo(todoInput.value, dueDateInput.value || null, prioritySelect.value, tags); });
searchInput.addEventListener('input', e=>{ searchTerm = e.target.value; render(); });
filterButtons.forEach(b=> b.addEventListener('click', ()=>{ filterButtons.forEach(x=>x.classList.remove('active')); b.classList.add('active'); filter = b.dataset.filter; render(); }));
menuButtons.forEach(b=> b.addEventListener('click', ()=>{ menuButtons.forEach(x=>x.classList.remove('active')); b.classList.add('active'); render(); }));
clearCompletedBtn.addEventListener('click', ()=> clearCompleted());
clearAllBtn.addEventListener('click', ()=> clearAll());
sortSelect.addEventListener('change', ()=> render());
exportBtn.addEventListener('click', ()=> exportJSON());
importInput.addEventListener('change', (e)=>{ const f = e.target.files[0]; if(f) importJSON(f); importInput.value=''; });
// Wire mobile action buttons if present
if(exportBtnMobile) exportBtnMobile.addEventListener('click', ()=> exportJSON());
if(importInputMobile) importInputMobile.addEventListener('change', (e)=>{ const f = e.target.files[0]; if(f) importJSON(f); importInputMobile.value=''; });
if(clearAllBtnMobile) clearAllBtnMobile.addEventListener('click', ()=> clearAll());

// Toggle mobile actions dropdown
if(mobileActionsToggle){
  mobileActionsToggle.addEventListener('click', ()=>{
    const open = mobileActionsToggle.getAttribute('aria-expanded') === 'true';
    mobileActionsToggle.setAttribute('aria-expanded', String(!open));
    if(mobileActionsDropdown){
      mobileActionsDropdown.setAttribute('aria-hidden', String(open));
    }
  });
  // close when clicking outside
  document.addEventListener('click', (e)=>{
    if(!mobileActionsToggle) return;
    if(mobileActionsDropdown && !mobileActionsDropdown.contains(e.target) && !mobileActionsToggle.contains(e.target)){
      mobileActionsToggle.setAttribute('aria-expanded','false');
      mobileActionsDropdown.setAttribute('aria-hidden','true');
    }
  });
}

// Sidebar toggle handling for mobile
if(sidebarToggle){
  sidebarToggle.addEventListener('click', ()=>{
    const open = document.body.classList.toggle('sidebar-open');
    sidebarToggle.setAttribute('aria-expanded', String(open));
    if(overlay){ overlay.setAttribute('aria-hidden', String(!open)); }
  });
}

// overlay click closes any open mobile UI (sidebar / dropdown)
if(overlay){
  overlay.addEventListener('click', ()=>{
    if(document.body.classList.contains('sidebar-open')){
      document.body.classList.remove('sidebar-open');
      sidebarToggle && sidebarToggle.setAttribute('aria-expanded','false');
    }
    if(mobileActionsDropdown){ mobileActionsDropdown.setAttribute('aria-hidden','true'); mobileActionsToggle && mobileActionsToggle.setAttribute('aria-expanded','false'); }
    overlay.setAttribute('aria-hidden','true');
  });
}
selectAllBox.addEventListener('change', (e)=> selectAllVisible(e.target.checked));
deleteSelectedBtn.addEventListener('click', ()=> deleteSelected());

// modal events
editForm.addEventListener('submit', (e)=>{ e.preventDefault(); saveEdit(); });
cancelEdit.addEventListener('click', ()=> closeEdit());
editModal.addEventListener('click', (e)=>{ if(e.target === editModal) closeEdit(); });

// Keyboard shortcuts
window.addEventListener('keydown', (e)=>{
  if(e.target.tagName === 'INPUT' || e.target.isContentEditable) return;
  if(e.key === 'n'){ e.preventDefault(); todoInput.focus(); }
  if(e.key === '/'){ e.preventDefault(); searchInput.focus(); }
  if(e.key === 'e'){ // open first selected or focused
    const first = todos[0]; if(first) openEdit(first.id);
  }
});

// update visible theme label
function updateThemeLabel(theme){ if(!themeLabel) return; themeLabel.textContent = theme === 'dark' ? 'Dark' : 'Light'; }

// enhance applyTheme to set label
function applyTheme(theme){
  if(theme === 'dark') document.documentElement.setAttribute('data-theme','dark');
  else document.documentElement.removeAttribute('data-theme');
  if(themeToggle) themeToggle.checked = theme === 'dark';
  updateThemeLabel(theme);
}

// ensure loadTheme calls updated applyTheme
function loadTheme(){ const t = localStorage.getItem(THEME_KEY) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark':'light'); applyTheme(t); }

themeToggle.addEventListener('change', ()=>{ const t = themeToggle.checked ? 'dark':'light'; localStorage.setItem(THEME_KEY, t); applyTheme(t); });

// Init
function init(){ loadTheme(); // ensure tags and priority exist on older data
  todos = todos.map((t,i)=> ({ priority: 'medium', tags: [], order: i, starred:false, ...t }));
  render(); todoInput.focus(); }

init();
