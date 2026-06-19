# PC-Store Management & Retail System

Dự án quản lý cửa hàng máy tính và linh kiện bằng Node.js, SQLite (Raw SQL).

## Các tính năng nổi bật
- **Quản lý Serial Number**: Mỗi máy nhập kho phải có mã Serial riêng. Hệ thống tự động gán Serial khi khách mua hàng.
- **Bộ lọc nâng cao**: Tìm kiếm theo Brand, Price, Specs (CPU, RAM).
- **Xử lý Race Condition**: Đảm bảo không bán vượt quá số lượng tồn thực tế của từng mã Serial bằng Transaction.
- **Xử lý ngoại lệ (Robustness)**:
    - Chặn trùng Serial.
    - Chặn xóa sản phẩm đã có lịch sử hóa đơn.
    - Validation Email, Phone, Số dương.
    - Trang báo lỗi thân thiện khi mất kết nối DB.

## Hướng dẫn cài đặt & Chạy
1. Giải nén thư mục.
2. Mở terminal tại thư mục gốc.
3. Chạy lệnh: `npm install`
4. Khởi tạo Database: `node db/init.js`
5. Chạy ứng dụng: `node app.js`
6. Truy cập:
    - Cửa hàng (Client): `http://localhost:3000/store`
    - Quản trị (Admin): `http://localhost:3000/admin`

## Tài khoản mẫu
- Hệ thống không yêu cầu Login (theo đề bài tập trung vào nghiệp vụ kho/serial).
- Dữ liệu mẫu đã được nạp sẵn trong `db/init.js`.
