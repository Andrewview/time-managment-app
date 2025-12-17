let tasks = [];
let notes = [];
let selectedPriority = 'medium';
let currentFilter = 'all';
let editingTaskId = null;
let editPriority = 'medium';
let currentUser = null;
let userEmoji = '😊';

const API_URL = 'http://127.0.0.1:3000/api';

// API функції
const API = {
    async register(name, email, password, emoji, joinDate) {
        try {
            const response = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, emoji, joinDate })
            });
            return await response.json();
        } catch (err) {
            console.error('Register error:', err);
            return { success: false, error: err.message };
        }
    },

    async login(email, password) {
        try {
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            return await response.json();
        } catch (err) {
            console.error('Login error:', err);
            return { success: false, error: err.message };
        }
    },

    async getTasks(userId) {
        try {
            const response = await fetch(`${API_URL}/tasks/${userId}`);
            return await response.json();
        } catch (err) {
            console.error('Get tasks error:', err);
            return { success: false, error: err.message };
        }
    },

    async createTask(userId, task) {
        try {
            const response = await fetch(`${API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, task })
            });
            return await response.json();
        } catch (err) {
            console.error('Create task error:', err);
            return { success: false, error: err.message };
        }
    },

    async updateTask(taskId, task) {
        try {
            const response = await fetch(`${API_URL}/tasks/${taskId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task })
            });
            return await response.json();
        } catch (err) {
            console.error('Update task error:', err);
            return { success: false, error: err.message };
        }
    },

    async toggleComplete(taskId, completed) {
        try {
            const response = await fetch(`${API_URL}/tasks/${taskId}/toggle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completed })
            });
            return await response.json();
        } catch (err) {
            console.error('Toggle complete error:', err);
            return { success: false, error: err.message };
        }
    },

    async deleteTask(taskId) {
        try {
            const response = await fetch(`${API_URL}/tasks/${taskId}`, {
                method: 'DELETE'
            });
            return await response.json();
        } catch (err) {
            console.error('Delete task error:', err);
            return { success: false, error: err.message };
        }
    },

    async getNotes(userId) {
        try {
            const response = await fetch(`${API_URL}/notes/${userId}`);
            return await response.json();
        } catch (err) {
            console.error('Get notes error:', err);
            return { success: false, error: err.message };
        }
    },

    async createNote(userId, note) {
        try {
            const response = await fetch(`${API_URL}/notes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, note })
            });
            return await response.json();
        } catch (err) {
            console.error('Create note error:', err);
            return { success: false, error: err.message };
        }
    },

    async deleteNote(noteId) {
        try {
            const response = await fetch(`${API_URL}/notes/${noteId}`, {
                method: 'DELETE'
            });
            return await response.json();
        } catch (err) {
            console.error('Delete note error:', err);
            return { success: false, error: err.message };
        }
    }
};

window.addEventListener('load', async function() {
    const savedUser = localStorage.getItem('chronoSyncUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        userEmoji = currentUser.emoji || '😊';
        updateUserProfile();
        await loadUserData();
    }
});

async function loadUserData() {
    if (!currentUser || !currentUser.id) return;
    
    console.log('Loading data for user:', currentUser.id);
    
    const tasksResponse = await API.getTasks(currentUser.id);
    if (tasksResponse.success) {
        tasks = tasksResponse.tasks.map(t => ({
            id: t.id,
            title: t.title,
            description: t.description,
            priority: t.priority,
            category: t.category,
            date: t.due_date,
            completed: t.completed,
            createdAt: new Date(t.created_at).toLocaleDateString('en-GB')
        }));
        renderTasks();
        updateStats();
    }
    
    const notesResponse = await API.getNotes(currentUser.id);
    if (notesResponse.success) {
        notes = notesResponse.notes.map(n => ({
            id: n.id,
            title: n.title,
            content: n.content,
            tag: n.category,
            date: new Date(n.created_at).toLocaleDateString('en-US', { 
                month: '2-digit', 
                day: '2-digit', 
                year: 'numeric' 
            })
        }));
        renderNotes();
    }
}

document.addEventListener('click', function(e) {
    const popup = document.getElementById('profilePopup');
    const userProfile = document.querySelector('.user-profile');
    if (popup && popup.classList.contains('active') && !popup.contains(e.target) && !userProfile.contains(e.target)) {
        closeProfilePopup();
    }
});

function selectPriority(priority) {
    selectedPriority = priority;
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.priority-btn.${priority}`).classList.add('active');
}

document.getElementById('taskForm').addEventListener('submit', function(e) {
    e.preventDefault();
    addTask();
});

async function addTask() {
    if (!currentUser) {
        alert('Please login first!');
        openAuthModal();
        return;
    }

    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const category = document.getElementById('taskCategory').value;
    const date = document.getElementById('taskDate').value;

    const task = {
        title,
        description,
        priority: selectedPriority,
        category,
        date
    };

    const response = await API.createTask(currentUser.id, task);
    if (response.success) {
        tasks.unshift({
            id: response.task.id,
            ...task,
            completed: false,
            createdAt: new Date().toLocaleDateString('en-GB')
        });
        renderTasks();
        updateStats();
        
        document.getElementById('taskForm').reset();
        selectPriority('medium');
        document.getElementById('taskDate').valueAsDate = new Date();
        
        showNotification('✅ Task created!');
    } else {
        alert('Failed to create task: ' + response.error);
    }
}

async function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        const wasCompleted = task.completed;
        task.completed = !task.completed;
        
        const response = await API.toggleComplete(id, task.completed);
        
        if (response.success) {
            if (task.completed && !wasCompleted) {
                task.completedAt = new Date().toISOString();
                showNotification('✅ Task completed!');
            } else if (!task.completed && wasCompleted) {
                showNotification('↩️ Task restored!');
            }
            
            renderTasks();
            updateStats();
        } else {
            task.completed = wasCompleted;
            alert('Failed to update task: ' + response.error);
        }
    }
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 10px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 600;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

async function deleteTask(id) {
    if (!confirm('Delete this task?')) return;
    
    const response = await API.deleteTask(id);
    if (response.success) {
        tasks = tasks.filter(t => t.id !== id);
        renderTasks();
        updateStats();
        showNotification('🗑️ Task deleted!');
    } else {
        alert('Failed to delete task: ' + response.error);
    }
}

function filterTasks(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('.filter-tab').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    renderTasks();
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = tasks.filter(t => !t.completed).length;
    const high = tasks.filter(t => !t.completed && t.priority === 'high').length;
    const medium = tasks.filter(t => !t.completed && t.priority === 'medium').length;
    const low = tasks.filter(t => !t.completed && t.priority === 'low').length;

    document.getElementById('totalTasks').textContent = active;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('highPriority').textContent = high;
    document.getElementById('mediumPriority').textContent = medium;
    document.getElementById('lowPriority').textContent = low;

    const progress = total > 0 ? (completed / total) * 100 : 0;
    document.getElementById('progressBar').style.width = progress + '%';
}

function renderTasks() {
    const container = document.getElementById('tasksContainer');
    let filteredTasks = [];

    if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(t => t.completed);
    } else {
        // "All" показує тільки незавершені
        filteredTasks = tasks.filter(t => !t.completed);
    }

    if (filteredTasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <h3>No tasks yet</h3>
                <p>Add your first task to keep track of ideas!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredTasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleComplete(${task.id})">
                ${task.completed ? '✓' : ''}
            </div>
            <div class="task-content">
                <div class="task-title">${task.title}</div>
                ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                <div class="task-meta">
                    <div class="task-meta-item">
                        <span class="task-priority ${task.priority}">
                            ${task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low'}
                        </span>
                    </div>
                    <div class="task-meta-item">📁 ${task.category}</div>
                    <div class="task-meta-item">📅 ${task.date}</div>
                </div>
            </div>
            <div class="task-actions">
                ${!task.completed ? `
                    <button class="btn-icon btn-complete" onclick="toggleComplete(${task.id})" title="Mark as complete">
                        ✓
                    </button>
                ` : ''}
                <button class="btn-icon" onclick="openTaskEditModal(${task.id})" title="Edit task">✏️</button>
                <button class="btn-icon delete" onclick="deleteTask(${task.id})" title="Delete task">🗑️</button>
            </div>
        </div>
    `).join('');
}

async function saveNote() {
    if (!currentUser) {
        alert('Please login first!');
        openAuthModal();
        return;
    }

    const noteText = document.getElementById('quickNote').value.trim();
    if (noteText) {
        const note = {
            title: 'Quick Note',
            content: noteText,
            category: 'Idea'
        };
        
        const response = await API.createNote(currentUser.id, note);
        if (response.success) {
            notes.unshift({
                id: response.note.id,
                title: note.title,
                content: note.content,
                tag: note.category,
                date: new Date().toLocaleDateString('en-US', { 
                    month: '2-digit', 
                    day: '2-digit', 
                    year: 'numeric' 
                })
            });
            document.getElementById('quickNote').value = '';
            renderNotes();
            showNotification('📝 Note saved!');
        } else {
            alert('Failed to save note: ' + response.error);
        }
    }
}

function showNoteForm() {
    if (!currentUser) {
        alert('Please login first!');
        openAuthModal();
        return;
    }
    document.getElementById('noteModal').classList.add('active');
}

function closeNoteModal() {
    document.getElementById('noteModal').classList.remove('active');
    document.getElementById('noteTitle').value = '';
    document.getElementById('noteContent').value = '';
    document.getElementById('noteCategory').value = 'Idea';
}

async function addNoteFromModal(event) {
    event.preventDefault();
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();
    const category = document.getElementById('noteCategory').value;
    
    if (title && content) {
        const note = { title, content, category };
        
        const response = await API.createNote(currentUser.id, note);
        if (response.success) {
            notes.unshift({
                id: response.note.id,
                title,
                content,
                tag: category,
                date: new Date().toLocaleDateString('en-US', { 
                    month: '2-digit', 
                    day: '2-digit', 
                    year: 'numeric' 
                })
            });
            closeNoteModal();
            renderNotes();
            showNotification('📝 Note created!');
        } else {
            alert('Failed to create note: ' + response.error);
        }
    }
}

async function deleteNote(id) {
    if (!confirm('Delete this note?')) return;
    
    const response = await API.deleteNote(id);
    if (response.success) {
        notes = notes.filter(n => n.id !== id);
        renderNotes();
        showNotification('🗑️ Note deleted!');
    } else {
        alert('Failed to delete note: ' + response.error);
        await loadUserData();
    }
}

function renderNotes() {
    const container = document.getElementById('notesContainer');
    
    if (notes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>No notes yet</h3>
                <p>Add your first note to keep track of ideas!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = notes.map(note => `
        <div class="note-item">
            <div class="note-header">
                <div class="note-title">${note.title}</div>
                <button class="note-delete" onclick="deleteNote(${note.id})">✕</button>
            </div>
            <div class="note-content">${note.content}</div>
            <div class="note-footer">
                <div class="note-tag">🏷️ ${note.tag}</div>
                <div class="note-date">${note.date}</div>
            </div>
        </div>
    `).join('');
}

function updateUserProfile() {
    if (currentUser) {
        const userNameEl = document.getElementById('userName');
        const userAvatarEl = document.getElementById('userAvatar');
        
        userNameEl.textContent = currentUser.name;
        userNameEl.classList.add('active');
        
        userAvatarEl.textContent = userEmoji;
        userAvatarEl.classList.add('logged-in');
    }
}

function toggleProfilePopup(event) {
    event.stopPropagation();
    
    if (!currentUser) {
        openAuthModal();
        return;
    }

    const popup = document.getElementById('profilePopup');
    const isActive = popup.classList.contains('active');
    
    if (isActive) {
        closeProfilePopup();
    } else {
        updateProfilePopup();
        popup.classList.add('active');
    }
}

function updateProfilePopup() {
    document.getElementById('popupAvatar').textContent = userEmoji;
    document.getElementById('popupName').textContent = currentUser.name;
    document.getElementById('popupEmail').textContent = currentUser.email;
    document.getElementById('memberSince').textContent = currentUser.joinDate || currentUser.join_date;
    
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const totalNotes = notes.length;
    
    document.getElementById('profileTotalTasks').textContent = totalTasks;
    document.getElementById('profileCompletedTasks').textContent = completedTasks;
    document.getElementById('profileTotalNotes').textContent = totalNotes;
    
    const joinDate = new Date(currentUser.joinDate || currentUser.join_date);
    const today = new Date();
    const diffTime = Math.abs(today - joinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    document.getElementById('profileActiveStreak').textContent = diffDays;
}

function closeProfilePopup() {
    document.getElementById('profilePopup').classList.remove('active');
}

function openAuthModal() {
    document.getElementById('authModal').classList.add('active');
}

function closeAuthModal() {
    document.getElementById('authModal').classList.remove('active');
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.auth-content').forEach(content => content.classList.remove('active'));
    
    if (tab === 'login') {
        document.querySelectorAll('.auth-tab')[0].classList.add('active');
        document.getElementById('loginForm').classList.add('active');
    } else {
        document.querySelectorAll('.auth-tab')[1].classList.add('active');
        document.getElementById('registerForm').classList.add('active');
    }
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const response = await API.login(email, password);
    
    if (response.success) {
        currentUser = response.user;
        userEmoji = response.user.emoji;
        
        localStorage.setItem('chronoSyncUser', JSON.stringify(currentUser));
        
        updateUserProfile();
        closeAuthModal();
        await loadUserData();
        
        document.getElementById('loginEmail').value = '';
        document.getElementById('loginPassword').value = '';
        
        showNotification('✅ Login successful!');
    } else {
        alert('Invalid email or password!');
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    const emojis = ['😊', '🚀', '⭐', '🎯', '💡', '🔥', '✨', '🎨', '🌟', '💪'];
    userEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    const joinDate = new Date().toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
    });
    
    const response = await API.register(name, email, password, userEmoji, joinDate);
    
    if (response.success) {
        currentUser = response.user;
        
        localStorage.setItem('chronoSyncUser', JSON.stringify(currentUser));
        
        updateUserProfile();
        closeAuthModal();
        
        document.getElementById('registerName').value = '';
        document.getElementById('registerEmail').value = '';
        document.getElementById('registerPassword').value = '';
        document.getElementById('terms').checked = false;
        
        showNotification('✅ Registration successful!');
    } else {
        alert(response.error || 'Registration failed!');
    }
}

function logout() {
    currentUser = null;
    userEmoji = '😊';
    tasks = [];
    notes = [];
    localStorage.removeItem('chronoSyncUser');
    
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    
    userNameEl.classList.remove('active');
    userAvatarEl.textContent = '👤';
    userAvatarEl.classList.remove('logged-in');
    
    closeProfilePopup();
    renderTasks();
    renderNotes();
    updateStats();
    
    showNotification('👋 Logged out successfully!');
}

function openTaskEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editPriority = task.priority;

    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDescription').value = task.description;
    document.getElementById('editTaskCategory').value = task.category;
    document.getElementById('editTaskDate').value = task.date;

    document.querySelectorAll('#taskEditModal .priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`#taskEditModal .priority-btn.${task.priority}`).classList.add('active');

    document.getElementById('taskEditModal').classList.add('active');
}

function closeTaskEditModal() {
    document.getElementById('taskEditModal').classList.remove('active');
    editingTaskId = null;
    editPriority = 'medium';
}

function selectEditPriority(priority) {
    editPriority = priority;
    document.querySelectorAll('#taskEditModal .priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`#taskEditModal .priority-btn.${priority}`).classList.add('active');
}

async function saveTaskEdit(event) {
    event.preventDefault();
    const task = tasks.find(t => t.id === editingTaskId);
    if (!task) return;

    const updatedTask = {
        title: document.getElementById('editTaskTitle').value,
        description: document.getElementById('editTaskDescription').value,
        priority: editPriority,
        category: document.getElementById('editTaskCategory').value,
        date: document.getElementById('editTaskDate').value
    };

    const response = await API.updateTask(editingTaskId, updatedTask);
    if (response.success) {
        Object.assign(task, updatedTask);
        closeTaskEditModal();
        renderTasks();
        updateStats();
        showNotification('✅ Task updated!');
    } else {
        alert('Failed to update task: ' + response.error);
    }
}

document.getElementById('taskDate').valueAsDate = new Date();
renderTasks();
renderNotes();
updateStats();