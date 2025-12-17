const { Pool } = require('pg');
require('dotenv').config();

// Налаштування підключення до PostgreSQL через .env
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'chronosync',
    password: process.env.DB_PASSWORD,
    port: parseInt(process.env.DB_PORT) || 5432,
});

// Перевірка підключення
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Error connecting to PostgreSQL:', err.stack);
    } else {
        console.log('✅ Connected to PostgreSQL database');
        release();
        initDatabase();
    }
});

// Ініціалізація таблиць
async function initDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                emoji VARCHAR(10) DEFAULT '😊',
                join_date VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Users table ready');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS tasks (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title VARCHAR(500) NOT NULL,
                description TEXT,
                priority VARCHAR(20) NOT NULL,
                category VARCHAR(100) NOT NULL,
                due_date VARCHAR(50) NOT NULL,
                completed BOOLEAN DEFAULT FALSE,
                completed_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Tasks table ready');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS notes (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title VARCHAR(500) NOT NULL,
                content TEXT NOT NULL,
                category VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Notes table ready');

        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
            CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
        `);
        console.log('✅ Indexes created');

    } catch (err) {
        console.error('❌ Error initializing database:', err);
    }
}

const userDB = {
    register: async (name, email, password, emoji, joinDate) => {
        try {
            const result = await pool.query(
                'INSERT INTO users (name, email, password, emoji, join_date) VALUES ($1, $2, $3, $4, $5) RETURNING *',
                [name, email, password, emoji, joinDate]
            );
            return { success: true, user: result.rows[0] };
        } catch (err) {
            if (err.code === '23505') {
                return { success: false, error: 'Email already exists' };
            }
            return { success: false, error: err.message };
        }
    },

    login: async (email, password) => {
        try {
            const result = await pool.query(
                'SELECT * FROM users WHERE email = $1 AND password = $2',
                [email, password]
            );
            if (result.rows.length > 0) {
                return { success: true, user: result.rows[0] };
            }
            return { success: false, error: 'Invalid credentials' };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    getByEmail: async (email) => {
        try {
            const result = await pool.query(
                'SELECT * FROM users WHERE email = $1',
                [email]
            );
            return { success: true, user: result.rows[0] || null };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    getById: async (id) => {
        try {
            const result = await pool.query(
                'SELECT * FROM users WHERE id = $1',
                [id]
            );
            return { success: true, user: result.rows[0] || null };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }
};

const taskDB = {
    create: async (userId, task) => {
        try {
            const result = await pool.query(
                'INSERT INTO tasks (user_id, title, description, priority, category, due_date) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
                [userId, task.title, task.description, task.priority, task.category, task.date]
            );
            return { success: true, task: result.rows[0] };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    getAllByUser: async (userId) => {
        try {
            const result = await pool.query(
                'SELECT * FROM tasks WHERE user_id = $1 ORDER BY created_at DESC',
                [userId]
            );
            return { success: true, tasks: result.rows };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    update: async (taskId, task) => {
        try {
            const result = await pool.query(
                'UPDATE tasks SET title = $1, description = $2, priority = $3, category = $4, due_date = $5 WHERE id = $6 RETURNING *',
                [task.title, task.description, task.priority, task.category, task.date, taskId]
            );
            return { success: true, task: result.rows[0] };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    toggleComplete: async (taskId, completed) => {
        try {
            const completedAt = completed ? new Date() : null;
            const result = await pool.query(
                'UPDATE tasks SET completed = $1, completed_at = $2 WHERE id = $3 RETURNING *',
                [completed, completedAt, taskId]
            );
            return { success: true, task: result.rows[0] };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    delete: async (taskId) => {
        try {
            await pool.query('DELETE FROM tasks WHERE id = $1', [taskId]);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    getStats: async (userId) => {
        try {
            const result = await pool.query(
                `SELECT 
                    COUNT(*) as total,
                    COUNT(*) FILTER (WHERE completed = true) as completed,
                    COUNT(*) FILTER (WHERE completed = false AND priority = 'high') as high_priority,
                    COUNT(*) FILTER (WHERE completed = false AND priority = 'medium') as medium_priority,
                    COUNT(*) FILTER (WHERE completed = false AND priority = 'low') as low_priority
                FROM tasks WHERE user_id = $1`,
                [userId]
            );
            return { success: true, stats: result.rows[0] };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }
};

const noteDB = {
    create: async (userId, note) => {
        try {
            const result = await pool.query(
                'INSERT INTO notes (user_id, title, content, category) VALUES ($1, $2, $3, $4) RETURNING *',
                [userId, note.title, note.content, note.category]
            );
            return { success: true, note: result.rows[0] };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    getAllByUser: async (userId) => {
        try {
            const result = await pool.query(
                'SELECT * FROM notes WHERE user_id = $1 ORDER BY created_at DESC',
                [userId]
            );
            return { success: true, notes: result.rows };
        } catch (err) {
            return { success: false, error: err.message };
        }
    },

    delete: async (noteId) => {
        try {
            await pool.query('DELETE FROM notes WHERE id = $1', [noteId]);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }
};

module.exports = {
    pool,
    userDB,
    taskDB,
    noteDB
};