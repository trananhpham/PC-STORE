const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/pc_store.db');

const orderController = {
    postCheckout: (req, res) => {
        const { customer_name, phone, email, shipping_address } = req.body;
        const cart = req.session.cart || [];

        if (cart.length === 0) return res.redirect('/store');

        const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        // Bắt đầu quy trình xử lý đơn hàng chặt chẽ
        db.serialize(() => {
            db.run("BEGIN TRANSACTION");

            // 1. Tạo bản ghi Order
            const orderSql = `INSERT INTO Orders (customer_name, phone, email, shipping_address, total_price) VALUES (?, ?, ?, ?, ?)`;

            db.run(orderSql, [customer_name, phone, email, shipping_address, totalPrice], function(err) {
                if (err) {
                    db.run("ROLLBACK");
                    return res.status(500).render('error', { message: "Lỗi khi tạo đơn hàng." });
                }

                const orderId = this.lastID;
                let processedItems = 0;
                let hasError = false;

                // 2. Xử lý từng sản phẩm trong giỏ hàng
                cart.forEach(item => {
                    for (let i = 0; i < item.quantity; i++) {
                        if (hasError) return;

                        // Tìm 1 Serial còn trống của Computer này (Race Condition Check)
                        // Sử dụng subquery để tìm mã Serial Available đầu tiên
                        const findSerialSql = `
                            SELECT id, serial_number FROM Computer_Serials
                            WHERE computer_id = ? AND status = 'Available'
                            LIMIT 1
                        `;

                        db.get(findSerialSql, [item.id], (err, serial) => {
                            if (err || !serial) {
                                hasError = true;
                                db.run("ROLLBACK");
                                // Robustness 3.2: Race condition - Hết hàng trong lúc thao tác
                                if (!res.headersSent) {
                                    return res.render('error', { message: `Sản phẩm [${item.title}] đã hết hàng trong lúc bạn thao tác!` });
                                }
                                return;
                            }

                            // 3. Đánh dấu Serial là đã bán
                            db.run("UPDATE Computer_Serials SET status = 'Sold' WHERE id = ?", [serial.id], (err) => {
                                if (err) {
                                    hasError = true;
                                    db.run("ROLLBACK");
                                    return;
                                }

                                // 4. Lưu vào Order_Items
                                db.run("INSERT INTO Order_Items (order_id, computer_id, serial_id, price) VALUES (?, ?, ?, ?)",
                                    [orderId, item.id, serial.id, item.price], (err) => {
                                        processedItems++;

                                        // Nếu đã xử lý xong toàn bộ giỏ hàng
                                        const totalRequiredItems = cart.reduce((sum, c) => sum + c.quantity, 0);
                                        if (processedItems === totalRequiredItems && !hasError) {
                                            db.run("COMMIT");
                                            req.session.cart = []; // Xóa giỏ hàng
                                            res.render('client/order-success', { orderId, customer_name });
                                        }
                                    });
                            });
                        });
                    }
                });
            });
        });
    },

    // Admin xem hóa đơn
    getAdminOrders: (req, res) => {
        db.all("SELECT * FROM Orders ORDER BY order_date DESC", [], (err, orders) => {
            res.render('admin/orders', { orders });
        });
    },

    getOrderDetails: (req, res) => {
        const id = req.params.id;
        db.get("SELECT * FROM Orders WHERE id = ?", [id], (err, order) => {
            const query = `
                SELECT oi.*, c.title, cs.serial_number
                FROM Order_Items oi
                JOIN Computers c ON oi.computer_id = c.id
                JOIN Computer_Serials cs ON oi.serial_id = cs.id
                WHERE oi.order_id = ?
            `;
            db.all(query, [id], (err, items) => {
                res.render('admin/order-detail', { order, items });
            });
        });
    }
};

module.exports = orderController;
