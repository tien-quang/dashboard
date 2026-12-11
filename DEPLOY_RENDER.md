# Deploy lên Render + Azure SQL

Render chạy web/API; database SQL Server cần được host riêng, ví dụ Azure SQL.

## 1. Chuẩn bị database

Tạo SQL Server và database `VDU` trên Azure SQL. Dùng SQL authentication và bật encryption. Thêm địa chỉ IP hiện tại của máy bạn vào firewall để khởi tạo database.

Trên máy local, tạo `server/.env` từ `.env.example` và điền thông tin kết nối Azure SQL (`DB_SERVER`, `DB_USER`, `DB_PASSWORD`, `DB_ENCRYPT=true`, `DB_TRUST_CERT=false`). Sau đó chạy:

```powershell
cd server
npm ci
npm run db:setup
npm run seed-users
```

Giữ an toàn mật khẩu được in ra bởi `seed-users`; không commit file `.env` hay `accounts.generated.txt`.

## 2. Push lên GitHub

Push toàn bộ project lên repository GitHub. File `render.yaml` ở thư mục gốc sẽ cấu hình một web service phục vụ cả API lẫn giao diện.

## 3. Tạo service trên Render

Trong Render, chọn **New → Blueprint** và kết nối repository. Khi được yêu cầu, điền `DB_SERVER`, `DB_USER` và `DB_PASSWORD`. Blueprint tạo `JWT_SECRET` tự động, bật TLS cho kết nối database và health check tại `/healthz`.

Sau khi deploy, cấu hình firewall Azure SQL chỉ cho phép các outbound IP của service Render (xem trang **Connect → Outbound** của service). Không mở database cho toàn bộ Internet.

Mở URL `.onrender.com` của service để sử dụng. Khi cập nhật mã, push lên GitHub để Render build lại. Khi thay đổi schema, chạy lại `npm run db:setup` từ máy local có quyền truy cập database.

## Lưu ý

- Dữ liệu ứng dụng lưu trong SQL Server; filesystem của web service không phù hợp để lưu dữ liệu bền vững.
- Lần đầu kết nối database serverless có thể chậm vì database đang tạm dừng; ứng dụng sẽ thử kết nối lại.
- Tạo tài khoản ban đầu bằng `npm run seed-users` từ máy local, không chạy seed tự động mỗi lần deploy.
