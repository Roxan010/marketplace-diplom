const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());

let systemLogs = [];

function writeLog(action, status, details) {
    const timestamp = new Date().toLocaleString('ru-RU');
    systemLogs.unshift({ timestamp, action, status, details });
    console.log(`[LOG ${timestamp}] ${action} | ${status} | ${details}`);
}

(async () => {

    db = await open({
        filename: path.join(__dirname, 'database.db'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            price REAL,
            description TEXT,
            stock INTEGER
        );
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            items TEXT,
            totalAmount REAL,
            date DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);
    console.log('База данных SQLite готова (файл database.db)');

    app.get('/api/products', async (req, res) => {
        try {
            const products = await db.all('SELECT * FROM products');
            res.json(products);
        } catch (err) {
            writeLog('Получение каталога', 'Ошибка', err.message);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    });

    app.post('/api/orders', async (req, res) => {
        const { itemIds, total } = req.body;  
        try {
            await db.run('INSERT INTO orders (items, totalAmount) VALUES (?, ?)', [JSON.stringify(itemIds), total]);
            writeLog('Оформление заказа', 'Успех', `Создан заказ на сумму ${total} руб. (ID товаров: ${itemIds.join(', ')})`);
            res.status(201).json({ message: 'Заказ принят' });
        } catch (err) {
            writeLog('Оформление заказа', 'Ошибка', err.message);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    });

    app.post('/api/auth/login', (req, res) => {
        const { login, password } = req.body;
        if (login === 'admin' && password === 'admin123') {
            writeLog('Авторизация', 'Успех', 'Администратор вошел в систему');
            return res.json({ success: true, token: 'secret-admin-session-token' });
        } else {
            writeLog('Авторизация', 'Отказ', `Попытка входа с логином: ${login}`);
            return res.status(401).json({ success: false, message: 'Неверный логин или пароль' });
        }
    });

    app.post('/api/admin/products', async (req, res) => {
        const { token, name, description, price, stock } = req.body;
        if (token !== 'secret-admin-session-token') {
            return res.status(403).json({ success: false, message: 'Доступ запрещен: неверный токен' });
        }
        try {
            const result = await db.run(
                'INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)',
                [name, description, parseFloat(price), parseInt(stock)]
            );
            writeLog('Создание товара', 'Успех', `Добавлен товар: "${name}" (ID: ${result.lastID})`);
            res.status(201).json({ success: true, id: result.lastID, message: 'Товар успешно добавлен на витрину' });
        } catch (err) {
            writeLog('Создание товара', 'Ошибка', err.message);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.get('/api/admin/logs', (req, res) => {
        const token = req.query.token;
        if (token !== 'secret-admin-session-token') {
            return res.status(403).json({ success: false, message: 'Доступ запрещен' });
        }
        res.json(systemLogs);
    });

    app.use(express.static(path.join(__dirname, '../public')));

    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, '../public/index.html'));
    });

    app.listen(3000, () => console.log('Сервер успешно запущен: http://localhost:3000'));

})();