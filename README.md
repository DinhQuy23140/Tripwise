# Tripwise

Một mã nguồn Expo SDK 58 cho bản web responsive và ứng dụng Android, iOS. Bản web dùng tên miền miễn phí `*.vercel.app`. Ứng dụng chưa đưa lên Google Play và App Store.

## Chạy

```bash
npm install --legacy-peer-deps
npm run web
```

Node.js 22.13 trở lên.

## Kiểm thử

```bash
npm run typecheck
npm run lint
npm test
npm run test:components
npm run test:e2e
npm run test:rules
npm run test:api
npm run test:data
npm run test:storage
npm run export:web
npm run test:server
npm run test:performance
```

`test:rules`, `test:api` và `test:data` tự bật emulator (cần Java, Firestore dùng cổng 8085). `test:server` và `test:performance` chạy trên bản web đã export. `test:performance` giả lập mạng và CPU chậm, báo lỗi khi LCP quá 2,5 giây, CLS quá 0,1 hoặc INP quá 200 ms. `test:storage` bỏ qua khi chưa có hai tài khoản thử.

## Dữ liệu và sao lưu

```bash
npm run collect
npm run seed
npm run backup
npm run restore
```

Chạy sinh dữ liệu cho 10–20 điểm đến thuộc phase sau. Bản sao lưu có dữ liệu người dùng nên mặc định nằm ở `~/tripwise-backups`; script từ chối thư mục nằm trong dự án. `restore` chỉ chạy thử và in kế hoạch, thêm `-- --run` để ghi thật.

## Biến môi trường

Chép `.env.example` thành `.env`. Khi chưa có khóa Firebase, ứng dụng chạy ở chế độ cục bộ và lưu lịch trên thiết bị.

- `MAPILLARY_TOKEN`: ảnh đường phố.
- `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`: lịch nháp bằng AI, dùng được với mọi dịch vụ tương thích OpenAI. Mỗi người tối đa 10 lần một ngày.
- `OPENROUTESERVICE_API_KEY`: định tuyến. Khi để trống, app dùng server thử nghiệm OSRM, chỉ phù hợp lúc phát triển.
- `EXPO_PUBLIC_LIBRARY_ENABLED`: đặt `true` để mở thư viện công khai, chỉ sau khi rà soát pháp lý. Firestore cũng cần `config/library.enabled` bằng `true`.

Biểu tượng và màn hình chờ được tạo bằng `node scripts/assets/icons.mjs`. Thông tin về chuyển dữ liệu ra nước ngoài nằm ở `docs/cross-border-data.md`.

## Triển khai web

Đặt biến trong `.env` theo `.env.example`, rồi xuất bản web:

```bash
npx expo export -p web
npx vercel
```

Domain dạng `https://tripwise.vercel.app`. API Routes chạy cùng bản web vì `web.output` là `server`.

## Android và iOS

Bản đồ native cần development build, không chạy đủ trong Expo Go.

```bash
npx expo prebuild
npx expo run:android
```

Build iOS cần máy macOS. Giai đoạn này chỉ build để kiểm thử, không gửi lên cửa hàng.
