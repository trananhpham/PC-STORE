const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/pc_store.db');

db.serialize(() => {
    // 1. Drop existing tables if they exist to re-initialize clean data
    db.run("DROP TABLE IF EXISTS Order_Items");
    db.run("DROP TABLE IF EXISTS Orders");
    db.run("DROP TABLE IF EXISTS Computer_Serials");
    db.run("DROP TABLE IF EXISTS Computers");
    db.run("DROP TABLE IF EXISTS Categories");

    // 2. Create Categories Table
    db.run(`CREATE TABLE Categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL
    )`);

    // 3. Create Computers Table
    db.run(`CREATE TABLE Computers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category_id INTEGER,
        brand TEXT,
        warranty_months INTEGER DEFAULT 12,
        description TEXT,
        image_url TEXT,
        price REAL DEFAULT 0,
        cpu TEXT,
        ram TEXT,
        storage TEXT,
        gpu TEXT,
        status TEXT DEFAULT 'Active',
        is_deleted INTEGER DEFAULT 0,
        FOREIGN KEY (category_id) REFERENCES Categories(id)
    )`);

    // 4. Create Computer_Serials Table
    db.run(`CREATE TABLE Computer_Serials (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        computer_id INTEGER,
        serial_number TEXT UNIQUE NOT NULL,
        status TEXT DEFAULT 'Available', -- Available, Sold
        FOREIGN KEY (computer_id) REFERENCES Computers(id)
    )`);

    // 5. Create Orders Table
    db.run(`CREATE TABLE Orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        total_price REAL NOT NULL,
        status TEXT DEFAULT 'Pending', -- Pending, Paid, Cancelled
        order_date DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // 6. Create Order_Items Table
    db.run(`CREATE TABLE Order_Items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER,
        computer_id INTEGER,
        serial_id INTEGER,
        price REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES Orders(id),
        FOREIGN KEY (computer_id) REFERENCES Computers(id),
        FOREIGN KEY (serial_id) REFERENCES Computer_Serials(id)
    )`);

    console.log("Tables created successfully.");

    // Seed Categories
    db.run("INSERT INTO Categories (name) VALUES (?), (?), (?), (?)", ['Laptop', 'PC Desktop', 'Monitor', 'Component'], function() {
        console.log("Categories seeded.");

        // Seed Computers (Including variants with same brand/similar prefix)
        const computersData = [
            // Dell XPS 13 Variants (Laptop)
            ['Dell XPS 13 (Standard)', 1, 'Dell', 12, 'High-end ultrabook with balanced specs, perfect for office and light creative work.', 20000000, 'Intel i5', '8GB DDR4', '256GB NVMe SSD', 'Intel Iris Xe'],
            ['Dell XPS 13 (Premium)', 1, 'Dell', 12, 'High-end ultrabook with maximum specs, featuring crisp display and premium performance.', 25000000, 'Intel i7', '16GB DDR4', '512GB NVMe SSD', 'Intel Iris Xe'],
            
            // Asus ROG Zephyrus Variants (Laptop)
            ['Asus ROG Zephyrus (Gaming Core)', 1, 'Asus', 24, 'High-performance gaming laptop with thin chassis and incredible cooling.', 28000000, 'AMD Ryzen 7', '16GB DDR4', '512GB NVMe SSD', 'RTX 3060'],
            ['Asus ROG Zephyrus (Gaming Ultra)', 1, 'Asus', 24, 'Ultimate gaming laptop configuration designed for enthusiasts and creators.', 35000000, 'AMD Ryzen 9', '32GB DDR4', '1TB NVMe SSD', 'RTX 3070'],
            
            // HP Omen 25L Variants (PC Desktop)
            ['HP Omen 25L (Standard Desktop)', 2, 'HP', 12, 'Sleek pre-built desktop featuring excellent upgradability and cool aesthetics.', 18000000, 'Intel i5-12400', '16GB DDR4', '512GB NVMe SSD', 'GTX 1660 Super'],
            ['HP Omen 25L (Extreme Desktop)', 2, 'HP', 12, 'Powerhouse pre-built gaming PC built for 4K gaming and heavy rendering.', 32000000, 'Intel i7-12700', '32GB DDR4', '1TB NVMe SSD', 'RTX 4070'],
            
            // LG UltraGear (Monitor)
            ['LG UltraGear 27" (27GN800)', 3, 'LG', 24, 'Fast IPS QHD gaming monitor with 144Hz refresh rate and 1ms GtG response time.', 7500000, 'N/A', 'N/A', 'N/A', 'N/A'],
            
            // Kingston RAM (Component)
            ['Kingston Fury Beast 16GB', 4, 'Kingston', 36, 'High-speed overclocked desktop RAM with stylish black heat spreader.', 1500000, 'N/A', '16GB DDR4', 'N/A', 'N/A']
        ];

        let stmt = db.prepare(`INSERT INTO Computers (title, category_id, brand, warranty_months, description, price, cpu, ram, storage, gpu)
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        
        computersData.forEach((comp, idx) => {
            stmt.run(comp, function(err) {
                if (err) {
                    console.error("Error inserting computer: ", err.message);
                } else {
                    const computerId = this.lastID;
                    // Seed serials for this computer
                    // Available Serials
                    if (idx === 0) { // Dell XPS 13 Standard
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'XPS13-STD-001', 'Sold']); // expired order
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'XPS13-STD-002', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'XPS13-STD-003', 'Available']);
                    } else if (idx === 1) { // Dell XPS 13 Premium
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'XPS13-PRE-001', 'Sold']); // active order
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'XPS13-PRE-002', 'Available']);
                    } else if (idx === 2) { // Asus ROG Core
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'ROG-CORE-001', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'ROG-CORE-002', 'Available']);
                    } else if (idx === 3) { // Asus ROG Ultra
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'ROG-ULTRA-001', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'ROG-ULTRA-002', 'Available']);
                    } else if (idx === 4) { // HP Omen Standard
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'OMEN-STD-001', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'OMEN-STD-002', 'Available']);
                    } else if (idx === 5) { // HP Omen Extreme
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'OMEN-EXT-001', 'Available']);
                    } else if (idx === 6) { // LG Monitor
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'LG-UG27-001', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'LG-UG27-002', 'Available']);
                    } else if (idx === 7) { // Kingston RAM
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'KNG-RAM-001', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'KNG-RAM-002', 'Available']);
                        db.run("INSERT INTO Computer_Serials (computer_id, serial_number, status) VALUES (?, ?, ?)", [computerId, 'KNG-RAM-003', 'Available']);
                    }

                    // Once all inserted, seed Orders for the Sold Serials
                    if (idx === computersData.length - 1) {
                        setTimeout(() => {
                            seedOrders();
                        }, 500);
                    }
                }
            });
        });
        stmt.finalize();
    });
});

function seedOrders() {
    // Order 1: Expired warranty order (sold in 2024, 12 months warranty)
    // Order Date: '2024-01-15 10:30:00'
    db.run(`INSERT INTO Orders (customer_name, phone, email, shipping_address, total_price, status, order_date)
            VALUES (?, ?, ?, ?, ?, ?, datetime(?))`,
            ['Trần Thị B', '0912345678', 'tranb@yahoo.com', '456 Lê Lợi, Quận 3, TPHCM', 20000000, 'Paid', '2024-01-15 10:30:00'], function(err) {
                if (err) return console.error(err.message);
                const orderId = this.lastID;
                
                // Get serial_id of 'XPS13-STD-001'
                db.get("SELECT id, computer_id FROM Computer_Serials WHERE serial_number = 'XPS13-STD-001'", (err, serial) => {
                    if (serial) {
                        db.run("INSERT INTO Order_Items (order_id, computer_id, serial_id, price) VALUES (?, ?, ?, ?)",
                            [orderId, serial.computer_id, serial.id, 20000000]);
                    }
                });
            });

    // Order 2: Active warranty order (sold recently, e.g. June 10, 2026)
    // Order Date: '2026-06-10 14:15:00'
    db.run(`INSERT INTO Orders (customer_name, phone, email, shipping_address, total_price, status, order_date)
            VALUES (?, ?, ?, ?, ?, ?, datetime(?))`,
            ['Nguyễn Văn A', '0987654321', 'vana@gmail.com', '123 Nguyễn Trãi, Quận 1, TPHCM', 25000000, 'Paid', '2026-06-10 14:15:00'], function(err) {
                if (err) return console.error(err.message);
                const orderId = this.lastID;
                
                // Get serial_id of 'XPS13-PRE-001'
                db.get("SELECT id, computer_id FROM Computer_Serials WHERE serial_number = 'XPS13-PRE-001'", (err, serial) => {
                    if (serial) {
                        db.run("INSERT INTO Order_Items (order_id, computer_id, serial_id, price) VALUES (?, ?, ?, ?)",
                            [orderId, serial.computer_id, serial.id, 25000000], (err) => {
                                if (err) console.error(err.message);
                                console.log("Orders and Sold Serials linked successfully.");
                                db.close();
                            });
                    }
                });
            });
}
