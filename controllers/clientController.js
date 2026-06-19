const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/pc_store.db');

const clientController = {
    // 1. Store Front with Filters
    getStore: (req, res) => {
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
            if (err) return res.status(500).render('error', { message: "Lỗi khi tìm kiếm sản phẩm." });

            db.all("SELECT DISTINCT brand FROM Computers WHERE is_deleted = 0", [], (err, brands) => {
                res.render('client/store', {
                    products: rows,
                    brands: brands,
                    query: req.query
                });
            });
        });
    },

    // 2. Product Details
    getProductDetail: (req, res) => {
        const id = req.params.id;
        const query = `
            SELECT c.*, cat.name as category_name,
            (SELECT COUNT(*) FROM Computer_Serials WHERE computer_id = c.id AND status = 'Available') as stock
            FROM Computers c
            JOIN Categories cat ON c.category_id = cat.id
            WHERE c.id = ? AND c.is_deleted = 0
        `;
        db.get(query, [id], (err, product) => {
            if (err || !product) return res.redirect('/store');
            
            // Query variants (same brand & category, excluding current product ID)
            const variantsQuery = `
                SELECT id, title, cpu, ram, storage, gpu, price
                FROM Computers
                WHERE category_id = ? AND brand = ? AND id != ? AND is_deleted = 0
            `;
            db.all(variantsQuery, [product.category_id, product.brand, product.id], (err, variants) => {
                res.render('client/product-detail', { 
                    product, 
                    variants: variants || [] 
                });
            });
        });
    },

    // 3. Add to Cart (Simple Session-based)
    addToCart: (req, res) => {
        const { product_id } = req.body;
        if (!req.session.cart) req.session.cart = [];

        db.get("SELECT title, price, (SELECT COUNT(*) FROM Computer_Serials WHERE computer_id = id AND status = 'Available') as stock FROM Computers WHERE id = ?", [product_id], (err, product) => {
            if (product && product.stock > 0) {
                const existing = req.session.cart.find(item => item.id == product_id);
                if (existing) {
                    if (existing.quantity < product.stock) {
                        existing.quantity += 1;
                    } else {
                        // Out of stock warning (Robustness 3.2)
                        return res.json({ success: false, message: "Đã đạt giới hạn tồn kho!" });
                    }
                } else {
                    req.session.cart.push({ id: product_id, title: product.title, price: product.price, quantity: 1 });
                }
                res.json({ success: true, cartCount: req.session.cart.reduce((sum, item) => sum + item.quantity, 0) });
            } else {
                res.json({ success: false, message: "Sản phẩm đã hết hàng!" });
            }
        });
    },

    getCart: (req, res) => {
        const cart = req.session.cart || [];
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        res.render('client/cart', { cart, total });
    },

    // 4. Warranty & Serial Tracking Lookup
    checkWarranty: (req, res) => {
        const { serial } = req.query;
        if (!serial) {
            return res.json({ success: false, message: "Vui lòng nhập mã Serial Number!" });
        }

        const query = `
            SELECT cs.serial_number, cs.status as serial_status,
                   c.title, c.brand, c.warranty_months, c.cpu, c.ram, c.storage, c.gpu,
                   o.customer_name, o.phone, o.email, o.order_date
            FROM Computer_Serials cs
            LEFT JOIN Computers c ON cs.computer_id = c.id
            LEFT JOIN Order_Items oi ON cs.id = oi.serial_id
            LEFT JOIN Orders o ON oi.order_id = o.id
            WHERE cs.serial_number = ?
        `;

        db.get(query, [serial.trim()], (err, row) => {
            if (err) {
                console.error("Warranty check error:", err.message);
                return res.json({ success: false, message: "Lỗi hệ thống khi tra cứu bảo hành." });
            }

            if (!row) {
                return res.json({ success: false, message: "Không tìm thấy mã Serial này trong hệ thống. Vui lòng kiểm tra lại!" });
            }

            // If found
            if (row.serial_status === 'Available') {
                return res.json({
                    success: true,
                    status: 'Available',
                    title: row.title,
                    brand: row.brand,
                    cpu: row.cpu,
                    ram: row.ram,
                    storage: row.storage,
                    gpu: row.gpu,
                    warranty_months: row.warranty_months,
                    message: "Thiết bị này mới nhập kho, chưa được bán (Chưa kích hoạt bảo hành)."
                });
            }

            // If sold, calculate warranty status
            const orderDateStr = row.order_date;
            const orderDate = new Date(orderDateStr);
            const warrantyMonths = row.warranty_months || 12;

            // Calculate expiration date
            const expiryDate = new Date(orderDate);
            expiryDate.setMonth(expiryDate.getMonth() + warrantyMonths);

            const now = new Date();
            const isActive = now < expiryDate;

            return res.json({
                success: true,
                status: 'Sold',
                title: row.title,
                brand: row.brand,
                cpu: row.cpu,
                ram: row.ram,
                storage: row.storage,
                gpu: row.gpu,
                warranty_months: row.warranty_months,
                customer_name: row.customer_name,
                order_date: orderDateStr,
                expiry_date: expiryDate.toISOString().replace('T', ' ').substring(0, 19),
                is_active: isActive,
                message: isActive ? "Thiết bị còn trong hạn bảo hành." : "Thiết bị đã hết hạn bảo hành."
            });
        });
    }
};

module.exports = clientController;
