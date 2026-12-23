# Sao lưu và khôi phục

## Sao lưu

```bash
npm run backup
```

Script xuất các collection Firestore ra JSON. Nếu có `EXPO_PUBLIC_SUPABASE_URL` và khóa dịch vụ, tải thêm file Storage ở lần chạy có cấu hình đầy đủ.

Bản sao lưu có dữ liệu người dùng được ghi vào `backups/`. Thư mục này không đưa lên git.

Nên sao lưu định kỳ và trước mỗi lần đổi cấu trúc dữ liệu.

## Khôi phục

```bash
npm run restore
```

Mặc định lấy bản sao lưu mới nhất trong `backups/`. Có thể truyền đường dẫn file JSON.

Khi chưa có Firebase Admin, script chạy thử khôi phục cục bộ và ghi `restore-report.json` cạnh bản sao lưu.

## Kiểm tra

Chạy `npm run backup` rồi `npm run restore` trên máy phát triển và giữ `restore-report.json` làm bằng chứng lần thử.
