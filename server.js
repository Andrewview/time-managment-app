require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { userDB, taskDB, noteDB } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логування запитів
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Статичні файли
app.use(express.static('.'));

// API Routes

// ============ USER ROUTES ============

// Реєстрація
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, emoji, joinDate } = req.body;
        const result = await userDB.register(name, email, password, emoji, joinDate);
        res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Вхід
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await userDB.login(email, password);
        res.status(result.success ? 200 : 401).json(result);
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Отримати користувача за ID
app.get('/api/users/:id', async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const result = await userDB.getById(userId);
        res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============ TASK ROUTES ============

// Створити таск
app.post('/api/tasks', async (req, res) => {
    try {
        const { userId, task } = req.body;
        const result = await taskDB.create(userId, task);
        res.status(result.success ? 201 : 500).json(result);
    } catch (error) {
        console.error('Create task error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Отримати всі таски користувача
app.get('/api/tasks/:userId', async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const result = await taskDB.getAllByUser(userId);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Оновити таск
app.put('/api/tasks/:taskId', async (req, res) => {
    try {
        const taskId = parseInt(req.params.taskId);
        const { task } = req.body;
        const result = await taskDB.update(taskId, task);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Update task error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Перемкнути статус виконання
app.post('/api/tasks/:taskId/toggle', async (req, res) => {
    try {
        const taskId = parseInt(req.params.taskId);
        const { completed } = req.body;
        const result = await taskDB.toggleComplete(taskId, completed);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Toggle task error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Видалити таск
app.delete('/api/tasks/:taskId', async (req, res) => {
    try {
        const taskId = parseInt(req.params.taskId);
        const result = await taskDB.delete(taskId);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Delete task error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Отримати статистику тасків
app.get('/api/tasks/stats/:userId', async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const result = await taskDB.getStats(userId);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============ NOTE ROUTES ============

// Створити нотатку
app.post('/api/notes', async (req, res) => {
    try {
        const { userId, note } = req.body;
        const result = await noteDB.create(userId, note);
        res.status(result.success ? 201 : 500).json(result);
    } catch (error) {
        console.error('Create note error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Отримати всі нотатки користувача
app.get('/api/notes/:userId', async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const result = await noteDB.getAllByUser(userId);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Видалити нотатку
app.delete('/api/notes/:noteId', async (req, res) => {
    try {
        const noteId = parseInt(req.params.noteId);
        const result = await noteDB.delete(noteId);
        res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
        console.error('Delete note error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============ DEFAULT ROUTES ============

// Головна сторінка
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'landing_html.html'));
});

// 404 для невідомих routes
app.use((req, res) => {
    res.status(404).json({ 
        success: false, 
        error: 'Route not found',
        availableRoutes: [
            'POST /api/register',
            'POST /api/login',
            'GET /api/users/:id',
            'POST /api/tasks',
            'GET /api/tasks/:userId',
            'PUT /api/tasks/:taskId',
            'POST /api/tasks/:taskId/toggle',
            'DELETE /api/tasks/:taskId',
            'GET /api/tasks/stats/:userId',
            'POST /api/notes',
            'GET /api/notes/:userId',
            'DELETE /api/notes/:noteId'
        ]
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ 
        success: false, 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Запуск сервера
app.listen(PORT, '127.0.0.1', () => {
    console.log('\n' + '='.repeat(50));
    console.log('🚀 ChronoSync Server Started!');
    console.log('='.repeat(50));
    console.log(`📍 Server running at: http://127.0.0.1:${PORT}/`);
    console.log(`📄 Landing page: http://127.0.0.1:${PORT}/landing_html.html`);
    console.log(`📱 Main app: http://127.0.0.1:${PORT}/app.html`);
    console.log(`🐘 Database: PostgreSQL (${process.env.DB_NAME || 'chronosync'})`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('='.repeat(50));
    console.log('📚 API Documentation:');
    console.log('   POST   /api/register');
    console.log('   POST   /api/login');
    console.log('   GET    /api/users/:id');
    console.log('   POST   /api/tasks');
    console.log('   GET    /api/tasks/:userId');
    console.log('   PUT    /api/tasks/:taskId');
    console.log('   POST   /api/tasks/:taskId/toggle');
    console.log('   DELETE /api/tasks/:taskId');
    console.log('   GET    /api/tasks/stats/:userId');
    console.log('   POST   /api/notes');
    console.log('   GET    /api/notes/:userId');
    console.log('   DELETE /api/notes/:noteId');
    console.log('='.repeat(50));
    console.log('✅ Server ready to accept connections');
    console.log('💡 Tip: Use "npm run dev" for auto-restart on changes');
    console.log('🛑 Press Ctrl+C to stop\n');
});