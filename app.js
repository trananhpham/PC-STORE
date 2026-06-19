const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const db = new sqlite3.Database('./db/pc_store.db', (err) => {
    if (err) {
        console.error("Database connection error: ", err.message);
    } else {
        console.log("Connected to the SQLite database.");
    }
});

// Settings
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
    secret: 'pc-store-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Set true if using HTTPS
}));

// Global variable for categories (helper)
app.use((req, res, next) => {
    res.locals.session = req.session;
    db.all("SELECT * FROM Categories", [], (err, rows) => {
        if (err) {
            res.locals.categories = [];
        } else {
            res.locals.categories = rows;
        }
        next();
    });
});

// Routes
app.use('/admin', require('./routes/admin'));
app.use('/', require('./routes/client'));

// Error handling middleware (Robustness)
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', {
        message: "Hệ thống gặp sự cố kết nối, vui lòng thử lại sau.",
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});

// Home page (One-page Landing)
app.get('/', (req, res) => {
    const { category, brand, min_price, max_price, search } = req.query;

    let query = `
        SELECT c.*, cat.name as category_name,
        (SELECT COUNT(*) FROM Computer_Serials WHERE computer_id = c.id AND status = 'Available') as stock
        FROM Computers c
        JOIN Categories cat ON c.category_id = cat.id
        WHERE c.is_deleted = 0
    `;
    const params = [];

    if (category) {
        query += " AND c.category_id = ?";
        params.push(category);
    }
    if (brand) {
        query += " AND c.brand = ?";
        params.push(brand);
    }
    if (min_price) {
        query += " AND c.price >= ?";
        params.push(min_price);
    }
    if (max_price) {
        query += " AND c.price <= ?";
        params.push(max_price);
    }
    if (search) {
        query += " AND (c.title LIKE ? OR c.description LIKE ? OR c.cpu LIKE ?)";
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern);
    }

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).render('error', { message: "Lỗi kết nối CSDL." });

        db.all("SELECT DISTINCT brand FROM Computers WHERE is_deleted = 0", [], (err, brands) => {
            res.render('client/home', {
                products: rows,
                brands: brands,
                query: req.query
            });
        });
    });
});

// Handle 404
app.use((req, res) => {
    res.status(404).render('error', { message: "Trang không tồn tại.", error: {} });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

module.exports = { app, db };
