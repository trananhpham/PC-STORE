const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/pc_store.db');

const adminController = {
    // 1. Dashboard & Computer List
    getDashboard: (req, res) => {
        const query = `
            SELECT c.*, cat.name as category_name,
            (SELECT COUNT(*) FROM Computer_Serials WHERE computer_id = c.id AND status = 'Available') as stock
            FROM Computers c
            JOIN Categories cat ON c.category_id = cat.id
            WHERE c.is_deleted = 0
        `;
        db.all(query, [], (err, rows) => {
            if (err) return res.status(500).render('error', { message: "Lỗi cơ sở dữ liệu khi tải danh sách sản phẩm." });
            res.render('admin/dashboard', { computers: rows });
        });
    },

    // 2. Add Computer Page
    getAddComputer: (req, res) => {
        res.render('admin/add-computer');
    },

    // 3. Post Add Computer
    postAddComputer: (req, res) => {
        const { title, category_id, brand, warranty_months, description, price, cpu, ram, storage, gpu } = req.body;

        // Validation Robustness
        if (price < 0 || warranty_months < 0) {
            return res.render('admin/add-computer', { error: "Giá bán và bảo hành phải là số dương!" });
        }

        const query = `INSERT INTO Computers (title, category_id, brand, warranty_months, description, price, cpu, ram, storage, gpu)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        db.run(query, [title, category_id, brand, warranty_months, description, price, cpu, ram, storage, gpu], function(err) {
            if (err) return res.status(500).render('error', { message: "Lỗi khi lưu sản phẩm." });
            res.redirect('/admin');
        });
    },

    // 4. View & Manage Serials
    getSerials: (req, res) => {
        const computerId = req.params.id;
        db.get("SELECT * FROM Computers WHERE id = ?", [computerId], (err, computer) => {
            if (err || !computer) return res.redirect('/admin');

            db.all("SELECT * FROM Computer_Serials WHERE computer_id = ?", [computerId], (err, serials) => {
                res.render('admin/serials', { computer, serials });
            });
        });
    },

    // 5. Post Add Serial (Nghiệp vụ quan trọng)
    postAddSerial: (req, res) => {
        const { computer_id, serial_number } = req.body;

        if (!serial_number) return res.redirect(`/admin/serials/${computer_id}`);

        db.run("INSERT INTO Computer_Serials (computer_id, serial_number) VALUES (?, ?)", [computer_id, serial_number], function(err) {
            if (err) {
                // Unique Constraint Check (Robustness 3.2)
                if (err.message.includes('UNIQUE constraint failed')) {
                    return db.get("SELECT * FROM Computers WHERE id = ?", [computer_id], (dbErr, computer) => {
                        db.all("SELECT * FROM Computer_Serials WHERE computer_id = ?", [computer_id], (sErr, serials) => {
                            res.render('admin/serials', {
                                computer,
                                serials,
                                error: `Mã Serial [${serial_number}] đã tồn tại trên hệ thống, vui lòng kiểm tra lại!`
                            });
                        });
                    });
                }
                return res.status(500).render('error', { message: "Lỗi hệ thống khi nhập Serial." });
            }
            res.redirect(`/admin/serials/${computer_id}`);
        });
    },

    // 6. Delete Computer (Foreign Key Constraint handling)
    deleteComputer: (req, res) => {
        const id = req.params.id;

        // Check if has transaction history (Robustness 3.3)
        db.get("SELECT COUNT(*) as count FROM Order_Items WHERE computer_id = ?", [id], (err, row) => {
            if (row.count > 0) {
                // Cập nhật trạng thái xóa mềm để bảo toàn dữ liệu tài chính
                db.run("UPDATE Computers SET is_deleted = 1 WHERE id = ?", [id], (err) => {
                    res.redirect('/admin');
                });
            } else {
                // Xóa cứng nếu chưa có giao dịch
                db.run("DELETE FROM Computers WHERE id = ?", [id], (err) => {
                    res.redirect('/admin');
                });
            }
        });
    }
};

module.exports = adminController;
