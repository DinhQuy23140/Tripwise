# Hồ sơ chuyển dữ liệu cá nhân ra nước ngoài (bản chuẩn bị)

Tài liệu này ghi lại luồng dữ liệu đúng theo mã nguồn, để người phụ trách pháp lý lập hồ sơ theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP. Nội dung cần được luật sư rà soát trước khi sử dụng.

| Bên nhận | Dữ liệu cá nhân được gửi | Mục đích | Khi nào |
|---|---|---|---|
| Firebase Auth, Firestore (Google) | Email, tên, tùy chọn, điểm xuất phát, lịch trình, khoản chi, bằng chứng đồng ý | Tài khoản, đồng bộ lịch | Sau khi đăng nhập |
| Supabase Storage | Ảnh đại diện, vé, ảnh nhật ký | Lưu file riêng tư | Khi người dùng tải file lên |
| Brevo | Email, mã xác thực | Gửi OTP | Khi đăng ký hoặc xác thực |
| Vercel | Địa chỉ IP, nội dung yêu cầu API | Chạy web và API | Mỗi lần gọi API |
| Photon, Overpass, openrouteservice, Open-Meteo | Từ khóa tìm kiếm, tọa độ; máy chủ Tripwise gọi thay người dùng | Tìm địa điểm, tuyến đường, thời tiết | Khi dùng chức năng tương ứng |
| OpenFreeMap | Địa chỉ IP, vùng bản đồ đang xem | Hiển thị bản đồ | Khi mở bản đồ |
| Mapillary | Tọa độ điểm dừng; địa chỉ IP khi ảnh tải về máy | Ảnh đường phố | Khi bấm xem ảnh |
| Dịch vụ AI được cấu hình | Điểm đến, số ngày, ngân sách, số người, tháng đi, sở thích; không gửi tên, email hoặc uid | Tạo lịch nháp | Khi bấm tạo bằng AI |

## Biện pháp đang có trong mã nguồn

- Đồng ý theo từng mục đích, không đánh dấu sẵn, rút lại được; bằng chứng lưu ở `consents/{uid}/events`.
- Người dùng tải được dữ liệu của mình và xóa được tài khoản cùng dữ liệu trên máy chủ.
- Bản chia sẻ và bản công khai bỏ ngày đi, thành viên, khoản chi, vé, ghi chú riêng và địa chỉ nhà.
- Quyền truy cập được chặn bằng Firestore Security Rules và policy của Supabase Storage.

## Việc cần người phụ trách hoàn tất

- Xác nhận khu vực đặt máy chủ của từng dịch vụ sau khi tạo dự án thật.
- Thu thập thỏa thuận xử lý dữ liệu của từng bên nhận.
- Lập và nộp hồ sơ đánh giá tác động theo quy định hiện hành.
- Xác nhận cách phân loại theo Nghị định 147/2024/NĐ-CP trước khi bật thư viện công khai.
