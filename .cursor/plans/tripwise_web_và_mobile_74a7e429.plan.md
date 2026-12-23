---
name: Tripwise Web và Mobile
overview: Thực hiện Tripwise từ lúc tạo project Expo/TypeScript đến khi triển khai và kiểm thử hoàn tất toàn bộ tính năng P0, P1 và P2 trên web và ứng dụng Android, iOS. Bản web dùng tên miền miễn phí *.vercel.app. Chỉ việc sinh dữ liệu được chuyển sang phase sau.
todos:
  - id: foundation
    content: Khởi tạo Expo SDK 58, kiểm thử rules, xác thực, OTP, Firestore, Supabase, layout responsive, tiếng Việt, tiếng Anh, tiếng Nhật và theme
    status: completed
  - id: platform-adapters
    content: Tách bản đồ, kéo thả, đăng nhập Google, xuất file và deep link cho web và native
    status: completed
  - id: planning
    content: Xây soạn lịch nhiều ngày, bản đồ, định tuyến, kéo thả, mục nghỉ và tìm chỗ nghỉ
    status: completed
  - id: simulation
    content: Xây bộ mô phỏng thuần TypeScript, hoạt ảnh trên tuyến, cảnh báo, bảng tổng quan và thống kê chi phí theo ngày, theo loại, theo ngân sách và theo nhóm
    status: completed
  - id: mvp
    content: Hoàn thiện gợi ý, lịch mẫu, PDF, ICS, chức năng quản trị, nội dung pháp lý và kiểm tra bản đồ
    status: completed
  - id: all-features
    content: Xây dựng toàn bộ tính năng P1 và P2 cho web và ứng dụng Android, iOS, với giao diện tối ưu cho cả hai hệ điều hành
    status: completed
  - id: release
    content: Triển khai web lên Vercel bằng tên miền miễn phí *.vercel.app; build và kiểm tra ứng dụng Android, iOS; chưa phát hành lên Google Play và App Store
    status: in_progress
  - id: full-test
    content: Kiểm thử hoàn tất toàn bộ tính năng trên web, Android và iOS, gồm quyền truy cập, hiệu năng, ngôn ngữ, theme, hiển thị giao diện trên Android và iOS, cùng sao lưu và khôi phục
    status: in_progress
  - id: backup-tools
    content: Lưu trong dự án các file kiểm thử, script sao lưu, khôi phục và migration Supabase để dùng lại khi backup sau này
    status: completed
  - id: data-generation
    content: "Phase sau: chạy pipeline sinh và thu thập dữ liệu, làm sạch và nạp bộ dữ liệu điểm đến, hoạt động và lịch mẫu"
    status: pending
isProject: false
---

# Tripwise: bản web trên tên miền miễn phí và mã nguồn ứng dụng mobile

## Bối cảnh và mục tiêu

Thư mục [`d:\gms\my project\Tripwise`](d:\gms\my%20project\Tripwise) hiện trống. Dự án sẽ được khởi tạo bằng Expo, Expo Router, React Native Web và TypeScript, dùng chung một mã nguồn cho web, Android và iOS.

Phạm vi thực hiện:

- Bắt đầu từ việc tạo project, tiếp tục xây dựng toàn bộ tính năng P0, P1 và P2 trong tài liệu `.md`, rồi triển khai và kiểm thử hoàn tất các tính năng trên web và ứng dụng Android, iOS.
- **Web responsive**: triển khai lên Vercel bằng tên miền miễn phí dạng `https://<ten-du-an>.vercel.app`, có HTTPS, dùng được trên điện thoại, máy tính bảng và máy tính. Chưa mua tên miền riêng.
- **Android và iOS**: xây dựng và kiểm thử ứng dụng trong cùng mã nguồn. Giao diện được tối ưu để hiển thị đúng trên cả Android và iOS. Chưa đưa ứng dụng lên Google Play và App Store, chưa tạo tài khoản Google Play Console và Apple Developer Program.
- **Phase sau**: chỉ phần sinh dữ liệu, gồm chạy pipeline thu thập dữ liệu, làm sạch, tạo và nạp bộ dữ liệu điểm đến, hoạt động và lịch mẫu.
- Trong phạm vi hiện tại, kiểm thử dùng dữ liệu mẫu tối thiểu trong `tests/fixtures/` để chạy được các tính năng. Dữ liệu này phục vụ kiểm thử, không thay cho bộ dữ liệu được sinh ở phase sau.

Tài liệu gốc dự kiến web trước và để mobile cho sau. Kế hoạch này đưa cả hai bản vào cùng kiến trúc ngay từ đầu, nên các phần phụ thuộc nền tảng được tách bằng file `.web` và `.native` thay vì viết lại sau.

Người dùng gồm khách xem điểm đến và lịch chia sẻ, người dùng tạo, mô phỏng, xuất và chia sẻ lịch, thành viên nhóm được mời, và quản trị quản lý điểm đến, hoạt động cùng báo cáo.

```mermaid
flowchart LR
  source[MaNguonExpo]
  source --> web[WebResponsive]
  source --> android[Android]
  source --> ios[iOS]
  web --> domain[VercelTenMienMienPhi]
  android --> laterAndroid[ChuaPhatHanhGooglePlay]
  ios --> laterIos[ChuaPhatHanhAppStore]
  web --> api[ExpoAPIRoutesTrenVercel]
  android --> api
  ios --> api
  api --> firebase[FirebaseAuthVaFirestore]
  api --> supabase[SupabaseStorage]
  api --> external[DinhTuyenThoiTietOverpassEmail]
```

## Kiến trúc chung

- Giao diện và điều hướng: Expo Router, layout responsive theo ba ngưỡng trong tài liệu.
  - Điện thoại dưới 768 px: một cột, chuyển tab Lịch và Bản đồ, thanh điều hướng dưới.
  - Máy tính bảng 768–1023 px: bản đồ phía trên, danh sách phía dưới hoặc chia đôi.
  - Máy tính từ 1024 px: danh sách bên trái, bản đồ bên phải, dòng thời gian bên dưới.
- Giao diện ứng dụng Android và iOS được tối ưu cho từng hệ điều hành: vùng an toàn, xoay màn hình, bàn phím, cỡ chữ hệ thống và điều hướng quay lại. Chi tiết nằm ở mục "Tối ưu hiển thị trên Android và iOS".
- Màn hình chính: Khám phá, Chi tiết điểm đến, Chuyến đi của tôi, Soạn lịch, Mô phỏng, Xem chia sẻ, Hồ sơ, và khu vực quản trị.
- Trạng thái: Zustand cho giao diện, TanStack Query cho dữ liệu API.
- Biểu mẫu: React Hook Form và Zod.
- Dữ liệu: Firebase Auth và Cloud Firestore. File: Supabase Storage. Truy cập dữ liệu và file đi qua lớp dịch vụ riêng để giảm phụ thuộc trực tiếp vào hai nền tảng.
- Máy chủ: Expo API Routes trên Vercel, runtime Node, web output `server`. Giữ khóa bí mật, gán custom claim, gửi và kiểm OTP, xử lý lời mời và truy vấn Overpass.
- Ứng dụng native gọi cùng API đã triển khai trên domain. Cấu hình URL API theo môi trường phát triển, staging và production.

## Danh sách công nghệ và đánh giá cho giai đoạn thử nghiệm phạm vi nhỏ

Thư mục dự án hiện chưa có mã nguồn, chưa có `package.json` và chưa phải Git repository. Bảng dưới đây giữ đúng 23 thành phần và công nghệ trong mục 6 của tài liệu `.md`, theo cùng thứ tự và cùng ghi chú gốc. Cột ưu điểm và nhược điểm đánh giá từng công nghệ cho giai đoạn xây dựng bản thử nghiệm nhỏ.

| Thành phần theo .md | Công nghệ theo .md | Ghi chú theo .md | Ưu điểm | Nhược điểm |
|---|---|---|---|---|
| Ứng dụng | Expo SDK 58, React Native 0.88, React Native Web 0.21, Expo Router, TypeScript | Một mã nguồn, mở rộng mobile sau | Một mã nguồn cho web, Android và iOS. Expo SDK 58 là bản ổn định hiện tại. Expo Router hỗ trợ điều hướng và API Routes. TypeScript kiểm tra kiểu dữ liệu của lịch trình và bộ mô phỏng. | Bản đồ, kéo thả và đăng nhập Google cần cách triển khai riêng cho web và ứng dụng native. Gói web có thể lớn nếu không tách phần chỉ dùng cho native. Cần Node.js 22.13 trở lên. |
| Xác thực | Firebase Auth (email, Google) | Web dùng `signInWithPopup` | Có sẵn đăng ký, đăng nhập, quên mật khẩu và đăng nhập Google. Tài khoản dùng chung giữa web và ứng dụng. Có thể thử bằng Firebase Emulator. | Không có sẵn OTP qua email. Ứng dụng native cần luồng đăng nhập Google riêng. Một email dùng cả hai cách đăng nhập cần được liên kết. |
| Cơ sở dữ liệu | Cloud Firestore | Thời gian thực, có bộ nhớ đệm cục bộ | Đồng bộ theo thời gian thực và có bộ nhớ đệm trên thiết bị. Có Security Rules và Emulator để kiểm thử quyền. | Không có tìm kiếm toàn văn. Mỗi document tối đa 1 MiB. Truy vấn phức tạp cần chỉ mục. Máy chủ đặt ở nước ngoài nên liên quan đến việc chuyển dữ liệu xuyên biên giới. |
| Lưu file | Supabase Storage | Ảnh, vé, file đính kèm | Có policy giới hạn mỗi người chỉ ghi vào thư mục của mình. Nhận được token Firebase qua Third-Party Auth. Tách được bucket công khai và bucket riêng tư. | Phải cấu hình thêm một nền tảng. Token Firebase cần có claim `role: 'authenticated'`. Dự án gói miễn phí có thể bị tạm dừng khi ít hoạt động. |
| Trạng thái | Zustand, TanStack Query | Trạng thái giao diện và dữ liệu API | Zustand gọn cho theme, tab và trạng thái phát mô phỏng. TanStack Query quản lý việc tải, lưu cache và thử lại dữ liệu từ API. | Firestore tự cập nhật dữ liệu theo thời gian thực, nên phải phân định dữ liệu nào do Firestore quản lý và dữ liệu nào do TanStack Query quản lý. |
| Đa ngôn ngữ | i18next, react-i18next, expo-localization | File dịch `locales/vi.json`, `locales/en.json` | Nhận ngôn ngữ của thiết bị. Thêm ngôn ngữ mới bằng một file dịch. Theo yêu cầu bổ sung, thêm `locales/ja.json` cho tiếng Nhật. | Phải duy trì đủ khóa dịch cho tiếng Việt, tiếng Anh và tiếng Nhật. File PDF cần font hiển thị được chữ tiếng Nhật. |
| Theme | `useColorScheme`, React Context, token màu | Lưu lựa chọn bằng AsyncStorage | Có ba chế độ: Sáng, Tối và Theo hệ thống, trên cả web và ứng dụng native. Lựa chọn được lưu trên thiết bị. | Bản web phải áp theme trước khi hiển thị để tránh nháy màu. Bản đồ cần style riêng cho chế độ sáng và chế độ tối. |
| Biểu mẫu | React Hook Form, Zod | Kiểm tra dữ liệu | Một schema dùng chung cho đăng ký, tạo lịch và nhập địa điểm. Thông báo lỗi nối được với khóa dịch. | Phải viết thông báo lỗi bằng tiếng Việt, tiếng Anh và tiếng Nhật. |
| Bản đồ | MapLibre GL JS trên web | `react-native-maps` không hỗ trợ web | Mã nguồn mở. Hiển thị được style vector, style sáng và tối, tuyến đường và điểm dừng. | Ứng dụng Android và iOS cần bản đồ native riêng, nên phải tách `TripMap.web.tsx` và `TripMap.native.tsx`. |
| Tile bản đồ | OpenFreeMap (miễn phí); MapTiler gói miễn phí khi cần địa hình | Không phụ thuộc máy chủ tile OSM công cộng | OpenFreeMap miễn phí. | Phải kiểm tra tên quần đảo Hoàng Sa, Trường Sa và đường lưỡi bò ở mọi mức zoom, chế độ sáng tối và ngôn ngữ. Điều khoản và hạn mức của MapTiler cần được kiểm tra. |
| Tìm địa điểm | Photon hoặc API có khóa | Nominatim công cộng không cho phép autocomplete | Hỗ trợ gợi ý địa điểm trong lúc người dùng gõ. | Dịch vụ công cộng có giới hạn truy vấn. Chất lượng kết quả tiếng Việt và tiếng Nhật phụ thuộc dữ liệu OpenStreetMap. |
| Tìm chỗ nghỉ | Overpass API (dữ liệu OSM), gọi qua API Route | Máy chủ công cộng có giới hạn, cần cache | Tìm được trạm dừng, cây xăng, quán cà phê, quán ăn và nơi ngủ từ dữ liệu OpenStreetMap. | Dữ liệu có thể thiếu hoặc cũ, ít thông tin về giá và giờ mở cửa. |
| Tính toán trên tuyến | Turf.js | Nội suy vị trí, khoảng cách lệch tuyến | Nội suy vị trí phương tiện bằng `along`, tính hướng bằng `bearing`. Chạy được trên web và ứng dụng native. | Chỉ tính toán hình học và không tự tạo tuyến đường. |
| Địa hình, ảnh đường | MapTiler terrain, Mapillary | P2, độ phủ ảnh không đồng đều | Giúp mô phỏng trực quan hơn. | Có thể phát sinh giới hạn hoặc chi phí. Tính năng P2 này thuộc phạm vi xây dựng hiện tại. |
| Định tuyến | openrouteservice hoặc OSRM tự host | Máy chủ OSRM demo không dành cho sản phẩm thật | Cung cấp tuyến đường và thời gian di chuyển cho lịch trình và mô phỏng. | Tự host cần máy chủ và dữ liệu bản đồ. Định tuyến miễn phí không có dữ liệu giao thông trực tiếp, nên kết quả chỉ là ước tính. |
| Thời tiết | Open-Meteo | Dự báo chỉ tới khoảng 16 ngày | Cung cấp dự báo thời tiết cho giả định trời mưa. | Theo tài liệu, gói miễn phí chỉ dành cho mục đích phi thương mại. Tính năng P1 này thuộc phạm vi xây dựng hiện tại. |
| Kéo thả | dnd-kit (web) | Bản mobile sau này cần thư viện khác | Hỗ trợ đổi thứ tự bằng chuột và cảm ứng trên web. | Android và iOS cần thư viện kéo thả khác. Hai bên phải có cùng hành vi đổi thứ tự. |
| PDF | `@react-pdf/renderer` | Nhúng font hỗ trợ tiếng Việt | Tạo PDF từ component và nhúng được font. PDF dùng nền sáng để dễ in. | Cần nhúng thêm font hỗ trợ tiếng Nhật. Bố cục PDF cần kiểm tra riêng. Ứng dụng native cần cách lưu hoặc chia sẻ file. |
| ICS, GPX, KML | Tự sinh chuỗi, tải bằng Blob | Không cần máy chủ | File ở dạng văn bản nên dễ kiểm thử. | Ứng dụng native cần tạo file rồi mở chức năng chia sẻ của hệ điều hành. File ICS phải xử lý đúng múi giờ. |
| Phần máy chủ | Expo API Routes | Giữ khóa bí mật, gán claim, OTP, xử lý lời mời | Nằm trong cùng dự án Expo. Dùng Firebase Admin SDK để gán claim và đánh dấu email đã xác minh sau OTP. | Bản web phải dùng output `server`. Ứng dụng native phải gọi API qua domain đã triển khai. Khóa dịch vụ phải được giữ ở phía máy chủ. |
| Gửi email OTP | Brevo gói miễn phí | 300 email/ngày, có nhãn Brevo | Hạn mức đủ cho nhóm thử nhỏ. | Phải tự xây việc giới hạn số lần thử, thời gian hết hạn và gửi lại mã OTP. |
| Triển khai | Vercel (Node runtime) | `firebase-admin` cần Node; gói Hobby chỉ cho phi thương mại. API Routes cần web output `server` | Triển khai bản web và API Routes, gắn domain và HTTPS. | Hàm máy chủ có giới hạn thời gian chạy. |
| Kiểm thử | Jest, React Native Testing Library, Playwright, Firebase Emulator | | Kiểm thử được bộ mô phỏng, giao diện, luồng sử dụng trên web và quyền truy cập dữ liệu. | Playwright chỉ kiểm tra bản web. Ứng dụng Android và iOS cần được kiểm tra thêm trên thiết bị hoặc trình giả lập. |

### Phần bổ sung cho ứng dụng Android và iOS

Tài liệu `.md` dự kiến mở rộng mobile sau và chưa nêu công cụ build, phát hành ứng dụng native. Mã nguồn vẫn chuẩn bị cho Android và iOS. Việc phát hành lên Google Play và App Store được để lại cho giai đoạn sau, nên hiện tại chưa tạo tài khoản Google Play Console và Apple Developer Program.

| Thành phần | Công nghệ | Lý do bổ sung | Ưu điểm | Nhược điểm |
|---|---|---|---|---|
| Bản đồ trên Android và iOS | MapLibre React Native trong `TripMap.native.tsx` | MapLibre GL JS trong `.md` dành cho web | Dùng cùng style OpenFreeMap và cùng props với bản đồ web. | Là thư viện riêng so với bản web, cần kiểm tra trên cả hai nền tảng native. |
| Kéo thả trên Android và iOS | Thư viện kéo thả dành cho ứng dụng native | `.md` ghi bản mobile cần thư viện khác dnd-kit, chưa nêu tên | Đổi thứ tự các mục trong lịch bằng cảm ứng. | Cần chọn thư viện cụ thể và giữ cùng hành vi với dnd-kit trên web. |
| Build và phát hành Android, iOS, giai đoạn sau | EAS Build, EAS Submit | Dùng khi sau này đưa ứng dụng lên Google Play và App Store | Gói miễn phí có tối đa 15 bản build Android và 15 bản build iOS mỗi tháng. | Giai đoạn hiện tại chưa gửi ứng dụng lên cửa hàng. Khi phát hành sau này, Google Play Console có phí đăng ký 25 USD một lần và Apple Developer Program có phí 99 USD mỗi năm. |

### Lựa chọn cho bản thử phạm vi nhỏ

- Dùng Expo với một mã nguồn, Firebase Emulator, dữ liệu mẫu tối thiểu trong `tests/fixtures/` để kiểm thử tính năng và các dịch vụ miễn phí có cache. Bộ dữ liệu 10–20 điểm đến được sinh ở phase sau.
- Triển khai web thử lên Vercel với tên miền miễn phí `*.vercel.app` để kiểm tra mobile-web và desktop.
- Chưa tạo tài khoản Google Play Console và Apple Developer Program, chưa gửi ứng dụng lên hai cửa hàng.
- Các công nghệ của tính năng P2, gồm địa hình 3D, Mapillary và AI tạo lịch, nằm trong phạm vi xây dựng toàn bộ tính năng.
- Ghi lại mức sử dụng của từng dịch vụ miễn phí trong thời gian thử để biết dịch vụ nào cần nâng gói.

## Màu UI, phong cách thiết kế, loader, animation và hiệu năng

Tài liệu `.md` yêu cầu ba chế độ Sáng, Tối và Theo hệ thống, màu khai báo bằng token, và kiểm tra độ tương phản. Tài liệu chưa chỉ định bảng màu cụ thể. Các bộ màu dưới đây là phương án để chọn. Mỗi bộ có bản sáng và bản tối, dùng chung cho web, Android và iOS.

### Bộ màu được lưu cho theme sáng và theme tối

Bộ màu dưới đây được lưu theo đúng mã màu người dùng cung cấp, dựa trên Bộ 1: Du lịch, tươi sáng. Bộ màu dùng chung cho web, Android và iOS.

**Nhóm màu nền và nội dung**

| Token | Light | Dark |
|---|---|---|
| Background | `#F7FAF9` | `#0E1A18` |
| Surface | `#FFFFFF` | `#162623` |
| Surface Secondary | `#F0F5F3` | `#1C302C` |
| Surface Elevated | `#FFFFFF` | `#203631` |
| Text Primary | `#16302C` | `#E7F2EF` |
| Text Secondary | `#5B6F6B` | `#A9BDB8` |
| Border | `#D7E3E0` | `#2C403B` |

**Nhóm màu tương tác**

| Token | Light | Dark |
|---|---|---|
| Primary | `#0F766E` | `#2DD4BF` |
| On Primary | `#FFFFFF` | `#0E1A18` |
| Secondary Accent | `#C2410C` | `#FB923C` |
| Focus | `#0F766E` | `#2DD4BF` |
| Selected Background | `#E0F2EF` | `#16443D` |
| Disabled | `#A8B8B3` | `#52635E` |

**Nhóm màu trạng thái**

| Token | Light | Dark |
|---|---|---|
| Success | `#15803D` | `#4ADE80` |
| Warning | `#B45309` | `#FBBF24` |
| Error | `#B91C1C` | `#F87171` |
| Info | `#2563EB` | `#60A5FA` |

**Nhóm màu phân loại lịch trình**

| Hoạt động | Light | Dark |
|---|---|---|
| Tham quan | `#0F766E` | `#2DD4BF` |
| Ăn uống | `#C2410C` | `#FB923C` |
| Nghỉ chân | `#A16207` | `#FBBF24` |
| Ngủ đêm | `#4338CA` | `#A5B4FC` |

**Kết quả rà soát bộ màu**

- Chữ chính, chữ phụ, màu nhấn và màu trạng thái đạt độ tương phản tối thiểu 4,5:1 trên nền tương ứng ở cả hai theme.
- Viền `Border` có độ tương phản thấp: khoảng 1,25–1,32:1 ở theme sáng và 1,43–1,61:1 ở theme tối. Nếu viền là dấu hiệu duy nhất của ô nhập hoặc điều khiển, cần token viền riêng đạt ít nhất 3:1. Đề xuất: `#6F8580` cho theme sáng và `#6E8A83` cho theme tối.
- Ở theme sáng, "Ăn uống" `#C2410C` và "Nghỉ chân" `#A16207` gần giống nhau.
- Ở theme tối, "Nghỉ chân" trùng màu Warning `#FBBF24`. "Tham quan" `#2DD4BF` gần màu Success `#4ADE80`.
- "Tham quan" trùng màu Primary ở cả hai theme.
- Ở theme sáng, Surface Elevated trùng Surface `#FFFFFF`. Các lớp bề mặt nổi cần viền hoặc bóng để phân biệt.
- Mỗi loại hoạt động trong lịch cần có biểu tượng và nhãn chữ đi kèm màu.
- Các đề xuất chỉnh màu chưa thay thế mã màu đã lưu ở trên.

### Các bộ màu đề xuất

**Bộ 1: Du lịch, tươi sáng**

- Phong cách: thoáng, rõ ràng, phù hợp khám phá điểm đến và xem bản đồ.
- Màu nhấn chính: xanh ngọc `#0F766E`.
- Màu nhấn phụ: cam san hô `#F97316`.
- Chế độ sáng: nền `#F7FAF9`, bề mặt thẻ `#FFFFFF`, chữ chính `#16302C`, chữ phụ `#5B6F6B`, viền `#D7E3E0`.
- Chế độ tối: nền `#0E1A18`, bề mặt thẻ `#162623`, chữ chính `#E7F2EF`, chữ phụ `#A9BDB8`, viền `#2C403B`.
- Cảnh báo: `#B45309`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 2: Thiên nhiên**

- Phong cách: gần gũi, thư thái, hợp chuyến đi ngoài trời.
- Màu nhấn chính: xanh lá `#3F7D4E`.
- Màu nhấn phụ: vàng đất `#C58B2A`.
- Chế độ sáng: nền `#F8F6EF`, bề mặt thẻ `#FFFFFF`, chữ chính `#243126`, chữ phụ `#667064`, viền `#DEDCCF`.
- Chế độ tối: nền `#141A15`, bề mặt thẻ `#1E2620`, chữ chính `#E9EEE7`, chữ phụ `#AEB8AC`, viền `#344036`.
- Cảnh báo: `#A16207`. Lỗi: `#B91C1C`. Thành công: `#2F7D46`.

**Bộ 3: Tối giản**

- Phong cách: ít trang trí, ưu tiên danh sách lịch trình, dòng thời gian và bản đồ.
- Màu nhấn chính: xanh dương `#2563EB`.
- Màu nhấn phụ: xanh lam nhạt `#0EA5E9`.
- Chế độ sáng: nền `#FFFFFF`, bề mặt thẻ `#F8FAFC`, chữ chính `#0F172A`, chữ phụ `#64748B`, viền `#E2E8F0`.
- Chế độ tối: nền `#0B1120`, bề mặt thẻ `#111827`, chữ chính `#F1F5F9`, chữ phụ `#94A3B8`, viền `#293548`.
- Cảnh báo: `#B45309`. Lỗi: `#DC2626`. Thành công: `#15803D`.
- Màu đường đi trên bản đồ dùng `#2563EB`, trùng với ví dụ bản đồ trong tài liệu `.md`.

**Bộ 4: Ấm áp**

- Phong cách: năng động, nổi bật các nút hành động.
- Màu nhấn chính: cam `#C2410C`.
- Màu nhấn phụ: đỏ đất `#9F3A2F`.
- Chế độ sáng: nền `#FFF8F1`, bề mặt thẻ `#FFFFFF`, chữ chính `#35251D`, chữ phụ `#78665C`, viền `#EADBCE`.
- Chế độ tối: nền `#1C1410`, bề mặt thẻ `#281D17`, chữ chính `#F7EDE6`, chữ phụ `#C4AFA3`, viền `#443329`.
- Cảnh báo: `#A16207`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 5: Biển và bầu trời**

- Phong cách: nhẹ, mát, hợp hình ảnh điểm đến và mô phỏng chuyến đi.
- Màu nhấn chính: xanh biển `#0369A1`.
- Màu nhấn phụ: xanh ngọc nhạt `#14B8A6`.
- Chế độ sáng: nền `#F3F9FC`, bề mặt thẻ `#FFFFFF`, chữ chính `#123044`, chữ phụ `#5A7180`, viền `#D3E3EC`.
- Chế độ tối: nền `#0A1720`, bề mặt thẻ `#122430`, chữ chính `#E5F1F7`, chữ phụ `#A3BAC7`, viền `#29404E`.
- Cảnh báo: `#B45309`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 6: Tím hiện đại**

- Phong cách: hiện đại, phân biệt rõ các trạng thái và mục trong lịch.
- Màu nhấn chính: tím `#6D28D9`.
- Màu nhấn phụ: hồng `#DB2777`.
- Chế độ sáng: nền `#FAF8FF`, bề mặt thẻ `#FFFFFF`, chữ chính `#241B36`, chữ phụ `#6B6280`, viền `#E4DDF0`.
- Chế độ tối: nền `#151020`, bề mặt thẻ `#20182E`, chữ chính `#F0EAF8`, chữ phụ `#B5AAC8`, viền `#3A2E4D`.
- Cảnh báo: `#B45309`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 7: Đỏ và vàng truyền thống**

- Phong cách: nổi bật, gợi không khí lễ hội và văn hóa Việt Nam.
- Màu nhấn chính: đỏ `#B42318`.
- Màu nhấn phụ: vàng `#B7791F`.
- Chế độ sáng: nền `#FFF9F2`, bề mặt thẻ `#FFFFFF`, chữ chính `#34221C`, chữ phụ `#786258`, viền `#EBDCCD`.
- Chế độ tối: nền `#1B1210`, bề mặt thẻ `#291B17`, chữ chính `#F8ECE5`, chữ phụ `#C7AFA4`, viền `#46312A`.
- Cảnh báo: `#A16207`. Lỗi: `#991B1B`. Thành công: `#15803D`.

**Bộ 8: Chàm và hồng phấn**

- Phong cách: dịu, thanh lịch, phù hợp giao diện có cả tiếng Nhật.
- Màu nhấn chính: xanh chàm `#274C77`.
- Màu nhấn phụ: hồng phấn `#C75B7A`.
- Chế độ sáng: nền `#F8F8FA`, bề mặt thẻ `#FFFFFF`, chữ chính `#1E293B`, chữ phụ `#647084`, viền `#DEE1E8`.
- Chế độ tối: nền `#10141C`, bề mặt thẻ `#19202B`, chữ chính `#E9EDF3`, chữ phụ `#A8B1C0`, viền `#303A49`.
- Cảnh báo: `#B45309`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 9: Đêm hành trình**

- Phong cách: ưu tiên cảm giác ban đêm, nổi bật tuyến đường và đồng hồ mô phỏng.
- Màu nhấn chính: hổ phách `#D97706`.
- Màu nhấn phụ: xanh lam `#38BDF8`.
- Chế độ sáng: nền `#F8F7F4`, bề mặt thẻ `#FFFFFF`, chữ chính `#1F2933`, chữ phụ `#5F6B76`, viền `#DFDDD7`.
- Chế độ tối: nền `#0B1017`, bề mặt thẻ `#141C26`, chữ chính `#EEF2F6`, chữ phụ `#A4B0BD`, viền `#293646`.
- Cảnh báo: `#B45309`. Lỗi: `#DC2626`. Thành công: `#15803D`.
- Ở chế độ tối, màu nhấn chính dùng hổ phách sáng `#FBBF24` để giữ độ tương phản.

**Bộ 10: Pastel nhẹ**

- Phong cách: mềm, sáng, thân thiện với người dùng cá nhân.
- Màu nhấn chính: xanh bạc hà đậm `#287D72`.
- Màu nhấn phụ: tím lavender `#7C6BC4`.
- Chế độ sáng: nền `#F7FBF9`, bề mặt thẻ `#FFFFFF`, chữ chính `#243330`, chữ phụ `#60716D`, viền `#DCE8E4`.
- Chế độ tối: nền `#111917`, bề mặt thẻ `#1A2522`, chữ chính `#E8F1EE`, chữ phụ `#AABBB6`, viền `#30413C`.
- Cảnh báo: `#A16207`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 11: Đơn sắc và một màu nhấn**

- Phong cách: trung tính, để ảnh điểm đến và bản đồ làm điểm nhấn thị giác.
- Màu nhấn chính: xanh lam đậm `#1D4ED8`.
- Màu nhấn phụ: xám xanh `#475569`.
- Chế độ sáng: nền `#FAFAFA`, bề mặt thẻ `#FFFFFF`, chữ chính `#171717`, chữ phụ `#5F6368`, viền `#E5E5E5`.
- Chế độ tối: nền `#121212`, bề mặt thẻ `#1C1C1C`, chữ chính `#F5F5F5`, chữ phụ `#A3A3A3`, viền `#333333`.
- Cảnh báo: `#B45309`. Lỗi: `#B91C1C`. Thành công: `#15803D`.
- Ở chế độ tối, màu nhấn chính dùng xanh lam sáng `#60A5FA`.

**Bộ 12: Nhiệt đới**

- Phong cách: tươi, nhiều sức sống, hợp điểm đến biển và nghỉ dưỡng.
- Màu nhấn chính: xanh lá nhiệt đới `#047857`.
- Màu nhấn phụ: vàng nắng `#CA8A04`.
- Chế độ sáng: nền `#F4FBF7`, bề mặt thẻ `#FFFFFF`, chữ chính `#17352A`, chữ phụ `#587066`, viền `#D3E8DD`.
- Chế độ tối: nền `#0C1813`, bề mặt thẻ `#14251D`, chữ chính `#E6F3EC`, chữ phụ `#A5BEB1`, viền `#294437`.
- Cảnh báo: `#A16207`. Lỗi: `#B91C1C`. Thành công: `#15803D`.

**Bộ 13: Cà phê và giấy**

- Phong cách: ấm, mộc, gợi cảm giác nhật ký chuyến đi.
- Màu nhấn chính: nâu cà phê `#7C4A2D`.
- Màu nhấn phụ: xanh ô liu `#667A3E`.
- Chế độ sáng: nền `#F7F1E8`, bề mặt thẻ `#FFFCF7`, chữ chính `#33261E`, chữ phụ `#756356`, viền `#E3D6C7`.
- Chế độ tối: nền `#191411`, bề mặt thẻ `#251D18`, chữ chính `#F2E9E1`, chữ phụ `#BDAA9C`, viền `#403329`.
- Cảnh báo: `#A16207`. Lỗi: `#B91C1C`. Thành công: `#3F7D46`.

### Quy tắc dùng màu chung

- Component chỉ dùng token: nền, bề mặt, chữ chính, chữ phụ, viền, nhấn chính, nhấn phụ, cảnh báo, lỗi và thành công.
- Độ tương phản chữ thường so với nền đạt tối thiểu 4,5:1 ở cả chế độ sáng và tối. Chữ lớn và thành phần giao diện đạt tối thiểu 3:1.
- Cảnh báo của bộ mô phỏng có biểu tượng và chữ đi kèm, không chỉ phân biệt bằng màu.
- Màu các loại mục trong lịch: tham quan, ăn, nghỉ chân và ngủ đêm dùng các sắc độ phân biệt được, lấy từ token của bộ màu đã chọn.
- Đường đi và nhãn trên bản đồ phải dễ nhìn trên style sáng và style tối.
- PDF luôn dùng nền sáng.
- Hiệu ứng sáng và tối theo giờ trong mô phỏng tách khỏi theme của ứng dụng.

### Phong cách giao diện

- Bố cục theo ba ngưỡng màn hình trong tài liệu: điện thoại một cột, máy tính bảng chia bản đồ và danh sách, máy tính có danh sách bên trái, bản đồ bên phải và dòng thời gian bên dưới.
- Thẻ điểm đến, mục lịch trình và cảnh báo dùng góc bo vừa phải, khoảng cách đều và phân cấp chữ rõ.
- Nút hành động chính dùng màu nhấn chính. Hành động phụ dùng nút viền hoặc nút chữ.
- Vùng chạm trên điện thoại có kích thước tối thiểu khoảng 44 × 44 px.
- Chữ hỗ trợ tiếng Việt, tiếng Anh và tiếng Nhật. Font cần hiển thị đủ dấu tiếng Việt và ký tự tiếng Nhật.
- Kéo thả có trạng thái đang kéo, vị trí thả dự kiến và phản hồi khi thả.

### Tối ưu hiển thị trên Android và iOS

Giao diện dùng chung một mã nguồn nhưng phải hiển thị đúng và dễ dùng trên cả Android và iOS.

- Tôn trọng vùng an toàn của thiết bị: thanh trạng thái, tai thỏ hoặc Dynamic Island trên iOS, thanh điều hướng cử chỉ hoặc nút của Android và thanh điều hướng dưới của ứng dụng.
- Màn hình dọc và ngang đều hiển thị được. Khi xoay máy, danh sách lịch, bản đồ, dòng thời gian và bảng thống kê chi phí không bị cắt hoặc chồng lên nhau.
- Bố cục theo chiều rộng màn hình: điện thoại nhỏ, điện thoại lớn và máy tính bảng trên cả hai hệ điều hành.
- Chữ tiếng Việt, tiếng Anh và tiếng Nhật không bị cắt khi người dùng tăng cỡ chữ trong cài đặt hệ thống.
- Bàn phím ảo trên Android và iOS không che ô nhập, nút lưu hoặc danh sách gợi ý địa điểm. Màn hình cuộn để đưa ô đang nhập vào vùng nhìn thấy.
- Nút quay lại của Android và cử chỉ vuốt quay lại của iOS hoạt động đúng với các màn hình chính, hộp thoại và bảng chọn.
- Thanh trạng thái, thanh điều hướng hệ thống và theme của ứng dụng dùng cùng chế độ sáng hoặc tối.
- Bản đồ native hiển thị đúng kích thước sau khi xoay máy, mở bàn phím hoặc đổi tab Lịch / Bản đồ.
- Kéo thả, chạm chọn địa điểm trên bản đồ và các nút điều khiển mô phỏng dùng được bằng cảm ứng trên cả Android và iOS.
- Hộp thoại, bảng chọn và thông báo tuân theo cách hiển thị của từng hệ điều hành khi điều đó giúp thao tác quen thuộc hơn.
- Kiểm tra trên ít nhất một thiết bị hoặc trình giả lập Android và một thiết bị hoặc trình giả lập iOS, gồm màn hình nhỏ và màn hình lớn.

### Loader trên web và ứng dụng

- Lần tải đầu của trang: dùng khung xương có hình dạng giống nội dung sắp hiện, cho danh sách điểm đến, lịch trình, bản đồ và thẻ thông tin.
- Thao tác ngắn như lưu lịch, đăng nhập hoặc xuất file: hiện trạng thái đang xử lý trên nút và chặn bấm lặp.
- Tải dữ liệu lâu hơn khoảng 1 giây: hiện chỉ báo tải kèm nội dung chữ theo ngôn ngữ đang chọn.
- Bản đồ đang tải tile: giữ khung bản đồ và hiện trạng thái tải, tránh vùng trống nhấp nháy.
- Lỗi tải: hiện thông báo và nút thử lại.
- Mất mạng: hiện trạng thái ngoại tuyến và dùng dữ liệu đã lưu trong bộ nhớ đệm khi có.
- Loader dùng cùng token màu trên web, Android và iOS.
- Tránh loader toàn màn hình khi chỉ một phần nội dung đang tải.

### Animation trên web và ứng dụng

- Chuyển trang và chuyển tab Lịch / Bản đồ: chuyển động ngắn, khoảng 150–250 ms.
- Thêm, xóa và đổi thứ tự mục trong lịch: chuyển động thể hiện vị trí mới.
- Mở thẻ thông tin khi phương tiện đến điểm trong mô phỏng: hiện thẻ bằng chuyển động nhẹ.
- Mô phỏng: phương tiện chạy theo tuyến, camera bám theo, cảnh sáng và tối đổi theo giờ chuyến đi. Thời gian nghỉ, tham quan và ngủ được rút ngắn trên hoạt ảnh.
- Gợi ý chèn điểm nghỉ và cảnh báo mới xuất hiện bằng chuyển động ngắn để người dùng nhận thấy.
- Tôn trọng tùy chọn giảm chuyển động của hệ điều hành và trình duyệt. Khi bật tùy chọn này, bỏ chuyển động trang trí và giữ thay đổi trạng thái tức thì.
- Animation không làm thay đổi số liệu của bộ mô phỏng.
- Ưu tiên chuyển động bằng độ mờ và phép biến đổi vị trí, kích thước để hạn chế tính lại bố cục.

### Hiệu năng và tốc độ chuyển trang

Ngưỡng mục tiêu cho bản web, theo các chỉ số Core Web Vitals ở mức tốt:

- Largest Contentful Paint (LCP): không quá 2,5 giây.
- Interaction to Next Paint (INP): không quá 200 ms.
- Cumulative Layout Shift (CLS): không quá 0,1.

Mục tiêu chuyển trang và phản hồi:

- Chuyển giữa các trang đã tải dữ liệu: phản hồi giao diện trong khoảng 100 ms và hoàn tất chuyển cảnh trong khoảng 300 ms.
- Kéo thả và thao tác trên lịch phản hồi ngay khi người dùng tương tác.
- Mô phỏng giữ chuyển động đều, mục tiêu khoảng 60 khung hình mỗi giây trên thiết bị thử thông dụng; nếu thiết bị yếu thì giảm chi tiết hiệu ứng.
- Đo trên mạng di động mô phỏng và trên kích thước điện thoại, máy tính bảng, máy tính.

Cách giữ hiệu năng ổn định:

- Tách mã theo trang bằng Expo Router để trang đầu không tải toàn bộ ứng dụng.
- Tải bản đồ, trình tạo PDF và màn mô phỏng khi người dùng mở chức năng tương ứng.
- Giữ khung bố cục cố định cho ảnh, bản đồ và danh sách để tránh nội dung nhảy khi tải.
- Nén và đặt kích thước ảnh điểm đến; tải ảnh ngoài vùng nhìn thấy sau.
- Lưu cache kết quả tìm chỗ nghỉ, tuyến đường và dữ liệu điểm đến.
- Dùng bộ nhớ đệm cục bộ của Firestore.
- Giới hạn số điểm đánh dấu và chi tiết hiển thị trên bản đồ khi danh sách lớn.
- Kiểm tra kích thước gói web và thời gian tải sau mỗi giai đoạn.
- Trên Android và iOS, kiểm tra thời gian mở ứng dụng, chuyển màn hình và độ mượt khi kéo thả, cuộn danh sách và chạy mô phỏng.

## Khác biệt giữa web và ứng dụng native

| Phần | Web | Android và iOS |
|---|---|---|
| Bản đồ | `TripMap.web.tsx`, MapLibre GL JS qua `@vis.gl/react-maplibre` | `TripMap.native.tsx`, MapLibre React Native, cùng props và cùng style OpenFreeMap |
| Kéo thả | dnd-kit | Thư viện kéo thả hỗ trợ cảm ứng native, cùng hành vi đổi thứ tự |
| Đăng nhập Google | `signInWithPopup` | Luồng Google native hoặc Expo AuthSession, cùng tài khoản Firebase |
| Tải PDF, ICS, GPX, KML | Blob và tải xuống trình duyệt | Tạo file rồi mở bảng chia sẻ của hệ điều hành |
| Link chia sẻ | URL trên tên miền miễn phí `*.vercel.app` | Khi sau này phát hành ứng dụng: Universal Links trên iOS và App Links trên Android. Giai đoạn hiện tại, link chia sẻ mở bản web. |
| Lưu theme và ngôn ngữ | Lưu trên thiết bị, đồng bộ hồ sơ khi đăng nhập | Cùng cơ chế |
| Xây dựng | `expo export` cho web, triển khai Vercel trên `*.vercel.app` | Chuẩn bị cấu hình build. Việc gửi lên Google Play và App Store để giai đoạn sau. |

Các quy tắc mô phỏng, mô hình dữ liệu, dịch thuật và logic nghiệp vụ dùng chung.

## Giai đoạn 1: Nền tảng và kiểm thử quyền

Kiểm thử quyền trước khi phát triển chức năng, theo mục 13:

- Người lạ đọc lịch của người khác bị từ chối.
- Thành viên chỉ có quyền xem không sửa được lịch.
- Không liệt kê được toàn bộ `shares`.
- Không đọc được bài công khai đã bị ẩn.
- Người dùng A không đọc hoặc ghi được file trong thư mục của B.
- Chủ sở hữu đọc và sửa được dữ liệu của mình.

Firestore dùng `@firebase/rules-unit-testing` trên Emulator. Supabase kiểm thử bằng hai tài khoản.

Thiết lập:

- Dự án Expo Router, TypeScript, cấu hình web, Android và iOS.
- Phiên bản đề xuất: Expo SDK 58, bản ổn định hiện tại là `expo@58.1.4`. SDK này dùng React Native 0.88, React 19.3.0 và React Native Web 0.21.0, yêu cầu Node.js tối thiểu 22.13.x.
- Cấu hình `web.output` là `server` để dùng API Routes. Trên SDK 58, giá trị này là mặc định khi không đặt `web.output`.
- Không dùng Expo SDK 59 trong giai đoạn này vì bản ổn định được dự kiến phát hành đầu tháng 1/2027.
- Bản đồ Android và iOS dùng `@maplibre/maplibre-react-native` 11.5.2, hỗ trợ Expo từ 54 trở lên và React Native từ 0.80 trở lên. Thư viện này cần development build, không chạy trong Expo Go.
- Khi triển khai API Routes lên Vercel, dùng `expo-server` từ 58.1.1 trở lên nếu `package.json` có `"type": "module"`. Kiểm tra `firebase-admin` chạy được trên Vercel trước khi dùng cho OTP và gán claim.
- Đăng ký và đăng nhập bằng email; đăng nhập Google. Xử lý trường hợp một email dùng cả hai cách đăng nhập.
- Quên mật khẩu.
- OTP email bằng API Route: `POST /api/otp/send` sinh mã 6 số, lưu băm HMAC, gửi qua Brevo. `POST /api/otp/verify` đặt `emailVerified: true`, sau đó ứng dụng gọi `getIdToken(true)`. Mã hết hạn sau 10 phút, sai tối đa 5 lần, gửi lại sau 60 giây, giới hạn theo tài khoản và IP. Tài khoản Google đã xác minh được bỏ qua bước này. Collection `emailOtps` chỉ máy chủ truy cập.
- Thao tác công khai yêu cầu `request.auth.token.email_verified == true`.
- Tích hợp Supabase Storage với Third-Party Auth Firebase. API Route gán claim `role: 'authenticated'`. Client Supabase lấy Firebase ID token. Mỗi người chỉ ghi vào thư mục mang uid của mình trong bucket `trip-files`. Ảnh điểm đến ở bucket public; vé và giấy tờ ở bucket private.
- Lưu được một chuyến đi vào Firestore, với `memberIds` chứa chủ sở hữu và `roles[uid] = 'owner'`.
- Khung đa ngôn ngữ tiếng Việt, tiếng Anh và tiếng Nhật bằng i18next, react-i18next và expo-localization, với các file `locales/vi.json`, `locales/en.json` và `locales/ja.json`. Thêm ngôn ngữ mới chỉ cần thêm file dịch. Lần đầu theo ngôn ngữ thiết bị; nếu ngôn ngữ thiết bị không thuộc ba ngôn ngữ này thì dùng tiếng Việt. Người dùng đổi được ngôn ngữ trong ứng dụng. Ngày, giờ, số và tiền định dạng bằng `Intl` theo ngôn ngữ đang chọn. MVP dùng VND và không tự quy đổi tiền tệ. Chuỗi giao diện lấy qua khóa dịch, ví dụ `t('trip.create')`. Nội dung người dùng tự nhập giữ nguyên.
- Theme Sáng, Tối và Theo hệ thống, lưu bằng AsyncStorage và đồng bộ hồ sơ. Màu dùng token. Áp theme trước khi hiển thị. Bản đồ có style sáng và tối.
- Layout responsive cho các màn hình chính.

## Giai đoạn 2: Soạn lịch và chỗ nghỉ

- Nhập điểm đến, ngày đi, giờ xuất phát, phương tiện và ngân sách.
- Thêm địa điểm bằng tìm kiếm Photon hoặc API có khóa, hoặc chạm trên bản đồ.
- Đặt thời gian ở lại và chi phí; kéo thả đổi thứ tự trên cả web và cảm ứng native.
- Lịch nhiều ngày và chuyển điểm giữa các ngày.
- Nghỉ chân, ăn, nghỉ trưa và ngủ đêm là mục trong lịch, ngang hàng với tham quan. Mỗi mục có địa điểm, giờ bắt đầu, thời lượng và chi phí. `kind` gồm visit, meal, rest, lodging.
- Thêm mục nghỉ ở vị trí bất kỳ. Đặt giờ cố định hoặc để tự tính theo thứ tự.
- Nơi ngủ có giờ nhận và trả phòng, là điểm kết thúc ngày và điểm xuất phát ngày sau.
- Khi đi liên tục quá ngưỡng mặc định 2 giờ, gợi ý chèn điểm nghỉ. Chỉ thêm khi người dùng đồng ý, rồi tính lại giờ các mục phía sau.
- Tìm trạm dừng, cây xăng, quán cà phê, quán ăn và nơi ngủ quanh vị trí dự kiến nghỉ. API Route truy vấn Overpass với `highway=rest_area|services`, `amenity=fuel|cafe|restaurant`, `tourism=hotel|guest_house|hostel|motel|camp_site`. Cache theo geohash và loại trong `placeCache`.
- Lọc theo loại, khoảng cách lệch tuyến và giờ mở cửa. Xếp hạng theo độ lệch tuyến, giờ mở cửa và sở thích.
- Kiểm tra chồng giờ khi thêm hoặc sửa. Cảnh báo khi khoảng trống không đủ để di chuyển. Cảnh báo không chặn lưu lịch.
- Giờ mở cửa và giá chỉ là đề xuất; giá trị người dùng chọn được ưu tiên. Thiếu dữ liệu hoặc dữ liệu cũ thì người dùng tự nhập.
- Định tuyến bằng openrouteservice hoặc OSRM tự host. Đường vẽ lưu dạng polyline mã hóa.
- Thêm điểm đến vào lịch bằng một lần bấm từ màn khám phá.

## Giai đoạn 3: Mô phỏng

Viết hàm thuần TypeScript, không phụ thuộc giao diện hay Firebase:

```ts
simulate(day: TripDay, legs: Leg[], scenario: Scenario): {
  timeline: { stopId: string; arrive: number; leave: number; costSoFar: number }[];
  events: { type: 'DRIVE' | 'REST' | 'MEAL' | 'VISIT' | 'SLEEP'; from: number; to: number }[];
  warnings: {
    stopId?: string;
    type: 'OVERLAP' | 'HOURS_HINT' | 'TOO_DENSE' | 'OVER_BUDGET' | 'NEED_REST' | 'NO_LODGING';
    params?: Record<string, string | number>;
  }[];
}
```

`Scenario` gồm `delayMinutes` và `rain`.

Quy tắc:

- Giờ đến bằng giờ rời điểm trước cộng thời gian di chuyển.
- Hai mục chồng giờ, hoặc không kịp tới mục có giờ cố định, báo `OVERLAP`.
- Lệch giờ mở cửa đề xuất báo `HOURS_HINT`, giữ giờ người dùng đặt.
- Ngày kết thúc sau giờ giới hạn báo lịch quá dày.
- Cộng dồn thời gian đi liên tục; vượt ngưỡng báo `NEED_REST` và chỉ đoạn đường cần nghỉ.
- Ngày chưa phải ngày cuối mà không có nơi ngủ báo `NO_LODGING`.
- Cảnh báo vượt ngân sách.
- Bộ mô phỏng trả mã cảnh báo và tham số; giao diện dịch nội dung.

Hiển thị:

- Phương tiện chạy theo đường trên bản đồ; phát, tạm dừng, tua và chỉnh tốc độ.
- Vị trí nội suy bằng Turf.js `along`, hướng quay bằng `bearing`.
- Camera bám phương tiện, góc nhìn nghiêng.
- Đồng hồ chuyến đi và chuyển cảnh sáng/tối theo giờ, tách khỏi theme ứng dụng.
- Khi đến mỗi điểm: thẻ thông tin, ảnh, thời gian ở lại và chi phí.
- Dòng sự kiện: di chuyển, nghỉ chân, ăn, tham quan, nhận và trả phòng.
- Bảng tổng quan: tổng km, giờ đi đường, giờ tham quan, số đêm, tổng chi phí.
- Giả định xuất phát trễ.
- Lúc nghỉ, tham quan và ngủ được rút ngắn trên hoạt ảnh; đồng hồ vẫn đúng giờ.
- Màn hình mô phỏng và file xuất ghi rõ kết quả chỉ mang tính tham khảo.

## Thống kê chi phí lịch trình

Phần thống kê chi phí dùng dữ liệu chi phí của các mục trong lịch và kết quả `costSoFar` của bộ mô phỏng. Thống kê hiển thị trên màn hình soạn lịch và màn hình mô phỏng, trên web, Android và iOS.

Nội dung thống kê:

- Tổng chi phí dự kiến của toàn bộ lịch trình.
- Chi phí dự kiến của từng ngày.
- Chi phí theo loại: tham quan, ăn uống, nghỉ chân, nơi ngủ và di chuyển.
- Chi phí cộng dồn đến từng điểm, lấy từ `costSoFar`.
- Chênh lệch giữa tổng chi phí dự kiến và ngân sách, hiển thị bằng số tiền và tỷ lệ phần trăm.
- Trạng thái trong ngân sách hoặc vượt ngân sách. Khi vượt ngân sách, hiển thị cảnh báo `OVER_BUDGET`.
- Biểu đồ phân bổ chi phí theo loại và theo ngày. Biểu đồ có bảng số liệu đi kèm để đọc được bằng trình đọc màn hình.
- So sánh chi phí dự kiến với khoản chi thực tế khi người dùng ghi khoản chi thực tế. Đây là tính năng P2 đã có trong tài liệu.

Chi phí di chuyển:

- Mỗi chặng di chuyển có thể có chi phí dự kiến, như nhiên liệu, phí cầu đường hoặc vé phương tiện.
- Người dùng nhập hoặc sửa chi phí di chuyển. Nếu có dữ liệu ước tính, giá trị đó chỉ là đề xuất và giá trị người dùng chọn được ưu tiên.
- Chi phí di chuyển được cộng vào tổng chi phí và được thống kê thành một loại riêng.
- Chặng chưa có chi phí được đánh dấu là chưa nhập chi phí, để người dùng biết tổng chi phí có thể chưa đầy đủ.

Chi phí theo người và theo nhóm:

- Người dùng chọn số người đi cùng khi tạo lịch.
- Mỗi khoản chi được đánh dấu là chi phí cho mỗi người hoặc chi phí chung của cả nhóm.
- Chi phí mỗi người được nhân với số người khi tính tổng chi phí của nhóm.
- Chi phí chung của nhóm được tính một lần.
- Thống kê hiển thị tổng chi phí của cả nhóm và chi phí trung bình cho một người.

Quy tắc hiển thị:

- Tiền tệ là VND. Số tiền được định dạng bằng `Intl` theo ngôn ngữ đang chọn: tiếng Việt, tiếng Anh hoặc tiếng Nhật.
- Thay đổi thứ tự, thời lượng, chi phí hoặc số người thì thống kê được tính lại.
- File PDF xuất lịch trình có phần tổng hợp chi phí theo ngày và theo loại.
- Bản chia sẻ công khai lọc bỏ khoản chi cá nhân theo quy định trong tài liệu.
- Màu của biểu đồ dùng token của theme sáng và theme tối, kèm nhãn chữ để phân biệt các loại chi phí.
- Phần tính thống kê được viết thành hàm thuần TypeScript, tách khỏi giao diện, và có kiểm thử Jest.

## Giai đoạn 4: Hoàn thiện các tính năng P0

- Gợi ý theo tháng và mùa; cảnh báo mưa bão, mùa đông khách và giá cao.
- Lọc theo ngân sách, số ngày, điểm xuất phát, người đi cùng và sở thích, kèm lý do gợi ý.
- Chức năng hiển thị lịch mẫu do quản trị biên soạn.
- Chức năng quản trị điểm đến, hoạt động và mùa, ghi nguồn và ngày cập nhật.
- Cấu trúc nội dung điểm đến hỗ trợ tiếng Việt, tiếng Anh và tiếng Nhật. Trường cần dịch lưu dạng map `name: { vi: '...', en: '...', ja: '...' }`; thiếu bản dịch tiếng Anh hoặc tiếng Nhật thì hiện tiếng Việt.
- Việc sinh và nạp bộ dữ liệu 10–20 điểm đến và lịch mẫu được chuyển sang phase sau.
- Xuất PDF bằng `@react-pdf/renderer`, nhúng font hỗ trợ tiếng Việt và tiếng Nhật, luôn dùng nền sáng.
- Xuất ICS để thêm vào lịch điện thoại hoặc Google Calendar.
- Trên web tải file xuống; trên native chia sẻ file qua hệ điều hành.
- PDF và ICS theo ngôn ngữ người dùng thuộc P1, chuẩn bị cấu trúc để hỗ trợ.
- Ghi công OpenStreetMap trên bản đồ và file xuất.
- Kiểm tra bản đồ thể hiện đúng quần đảo Hoàng Sa và Trường Sa bằng tên tiếng Việt, không có đường lưỡi bò, ở mọi mức zoom, hai theme, cả ba ngôn ngữ tiếng Việt, tiếng Anh và tiếng Nhật, cùng ảnh trong PDF.
- Văn bản Điều khoản sử dụng, Chính sách bảo mật, miễn trừ trách nhiệm và quy trình khiếu nại, có tiếng Việt, tiếng Anh, tiếng Nhật và số phiên bản.
- Xin đồng ý theo từng mục đích, không đánh dấu sẵn, lưu bằng chứng vào `consents/{uid}/events/{id}` và cho rút lại.

Kết quả MVP: dùng trọn luồng Khám phá, chọn điểm đến, xếp hoạt động, bữa ăn, điểm nghỉ và nơi ngủ, mô phỏng, chỉnh sửa, xuất hoặc chia sẻ.

## Giai đoạn 5: Các tính năng P1 và P2

Toàn bộ tính năng P1 và P2 dưới đây thuộc phạm vi hiện tại, được xây dựng và kiểm thử trên web, Android và iOS.

P1:

- Hồ sơ gồm ảnh đại diện, sở thích và điểm xuất phát mặc định.
- Xóa tài khoản và dữ liệu cá nhân; cho xem, sửa và tải dữ liệu.
- Hoạt động, lễ hội, món ăn theo địa điểm và thời điểm; phương án khi mưa.
- Địa điểm yêu thích.
- Hoàn tác, nhân bản lịch, đánh dấu điểm cố định giờ, gợi ý thứ tự giảm quãng đường.
- Lọc chỗ nghỉ theo giá và tiện ích; giữ khung giờ nghỉ khi chưa chọn địa điểm; mở trang đặt phòng hoặc gọi điện.
- Nhắc khi lịch lệch giờ mở cửa đề xuất.
- Hệ số giờ cao điểm, thời gian đệm gửi xe và mua vé.
- Giả định trời mưa, hiệu ứng thời tiết, đề xuất hoạt động thay thế, dùng Open-Meteo.
- So sánh hai phương án và điểm khả thi từng ngày.
- Màn hình hôm nay, đánh dấu đã đến hoặc bỏ qua, tính lại giờ phần còn lại, danh sách đồ cần mang.
- Mời thành viên, phân quyền xem hoặc sửa, cập nhật thời gian thực.
- Link chia sẻ để xem mô phỏng và sao chép thành lịch của mình. Người nhận mở link, xem mô phỏng, đăng nhập rồi sao chép.
- Xuất GPX và KML.
- Người dùng báo thông tin sai.
- Công khai lịch của mình, mặc định riêng tư và gỡ được bất cứ lúc nào; tìm và lọc; xem mô phỏng; sao chép và ghi tên tác giả gốc; báo cáo vi phạm, chặn người dùng, quản trị ẩn bài. Chỉ bật công khai sau khi rà soát pháp lý xác nhận cách phân loại theo Nghị định 147/2024/NĐ-CP.
- Bản công khai lọc bỏ vé, mã đặt chỗ, khoản chi cá nhân, thành viên, ghi chú riêng, ngày đi cụ thể và địa chỉ nhà.
- Nội dung điểm đến và hoạt động có tiếng Việt, tiếng Anh và tiếng Nhật; thiếu bản dịch thì hiện tiếng Việt. PDF, ICS và email xác thực theo ngôn ngữ người dùng đang chọn.

P2:

- So sánh 2–3 điểm đến.
- AI tạo lịch nháp, kiểm tra ràng buộc bằng bộ mô phỏng.
- Địa hình 3D và ảnh đường phố.
- Lưu vé, mã đặt chỗ, ảnh; xem khi mạng yếu.
- Bình chọn địa điểm; ghi khoản chi thực tế, chia tiền, so với dự toán.
- Mã QR của link chia sẻ.
- Đánh giá địa điểm, ghi chi phí thực tế, nhật ký ảnh.
- Lưu yêu thích, đánh giá và bình luận lịch công khai.

Tính năng AI tạo lịch nháp được xây dựng và dùng bộ mô phỏng để kiểm tra ràng buộc. Hướng nghiên cứu so sánh LLM đơn thuần với LLM kết hợp bộ giải tối ưu, đo tỷ lệ lịch khả thi, số lỗi ràng buộc và số lần người dùng phải sửa, được thực hiện cùng tính năng này.

## Giai đoạn 6: Triển khai và kiểm thử hoàn tất

- Triển khai bản web lên Vercel với tên miền miễn phí `*.vercel.app`.
- Build ứng dụng Android và iOS để kiểm thử trên trình giả lập hoặc thiết bị, không gửi lên Google Play và App Store.
- Chạy toàn bộ kiểm thử cho các tính năng P0, P1 và P2.
- Kiểm tra triển khai, quyền truy cập, hiệu năng, ba ngôn ngữ, hai theme, hiển thị giao diện trên Android và iOS, xuất file, chia sẻ, sao lưu và khôi phục.
- Kết thúc phạm vi khi toàn bộ tính năng đã triển khai và kiểm thử đạt yêu cầu.

## Phase sau: Sinh dữ liệu

- Chạy pipeline thu thập dữ liệu trong `scripts/collect/`.
- Làm sạch, tạo và nạp bộ dữ liệu 10–20 điểm đến, hoạt động, mùa và lịch mẫu bằng `scripts/seed/`.
- Chuẩn bị nội dung dữ liệu bằng tiếng Việt, tiếng Anh và tiếng Nhật, ghi nguồn và ngày cập nhật.
- Lưu dữ liệu thu thập và dữ liệu đã làm sạch theo cấu trúc `data/raw/` và `data/seed/` khi giấy phép nguồn cho phép.

## Mô hình dữ liệu

Theo mục 8 của tài liệu:

- `users/{uid}`, `users/{uid}/favorites/{id}`
- `destinations/{id}`, `activities/{id}`
- `trips/{tripId}`, `trips/{tripId}/days/{dayId}`, `trips/{tripId}/expenses/{id}`
- `placeCache/{geohash_type}` chỉ máy chủ ghi
- `shares/{shareId}`, `publicTrips/{id}`
- `consents/{uid}/events/{id}`, `emailOtps/{uid}`, `reports/{id}`

`stops[]` nằm trong document ngày. Khi nhiều người sửa, dùng transaction. Mỗi document tối đa 1 MiB. MVP có ít dữ liệu nên tải danh sách rồi lọc ở client.

Bổ sung Security Rules cho hạn dùng link, phân quyền thành viên, favorites, reports, consents và các collection chỉ máy chủ truy cập.

## Dữ liệu, sao lưu và triển khai

Các file kiểm thử, pipeline thu thập dữ liệu và công cụ sao lưu được lưu trong thư mục dự án để chạy lại khi cần backup hoặc khôi phục sau này.

Cấu trúc lưu trữ:

- `tests/unit/`: kiểm thử Jest cho bộ mô phỏng, kiểm tra chồng giờ, xuất PDF, ICS, GPX, KML và lọc thông tin riêng trong bản chia sẻ.
- `tests/components/`: kiểm thử giao diện bằng React Native Testing Library.
- `tests/e2e/`: kiểm thử Playwright cho luồng web trên kích thước điện thoại, máy tính bảng và máy tính.
- `tests/rules/`: kiểm thử Firestore Security Rules bằng `@firebase/rules-unit-testing` trên Emulator, theo các trường hợp ở mục kiểm thử quyền.
- `tests/storage/`: kiểm thử policy Supabase Storage bằng hai tài khoản.
- `tests/fixtures/`: dữ liệu mẫu dùng cho kiểm thử, gồm lịch trình, điểm đến và trường hợp cảnh báo. Dữ liệu mẫu không chứa thông tin cá nhân thật.
- `scripts/collect/`: mã nguồn pipeline thu thập dữ liệu điểm đến, hoạt động và chỗ nghỉ; ghi nguồn và ngày lấy. Việc chạy pipeline để sinh dữ liệu thuộc phase sau.
- `scripts/collect/README.md`: cách chạy pipeline, nguồn dữ liệu, điều kiện sử dụng của từng nguồn và định dạng dữ liệu đầu ra.
- `data/raw/`: dữ liệu thu thập ban đầu, kèm nguồn và ngày lấy, nếu giấy phép của nguồn cho phép lưu.
- `scripts/seed/`: làm sạch dữ liệu và nạp vào Firestore cùng Storage.
- `data/seed/`: nơi lưu dữ liệu 10–20 điểm đến đã làm sạch, có nội dung tiếng Việt, tiếng Anh và tiếng Nhật. Bộ dữ liệu này được sinh ở phase sau.
- `scripts/backup/`: xuất Firestore ra JSON bằng Admin SDK và tải file từ Supabase Storage.
- `scripts/restore/`: nạp lại Firestore và Supabase Storage từ bản sao lưu.
- `scripts/backup/README.md`: cách sao lưu, nơi lưu bản sao lưu, lịch sao lưu và cách thử khôi phục.
- `supabase/migrations/`: bucket và policy của Supabase Storage.
- `firestore.rules`, `firestore.indexes.json`, `firebase.json`: Security Rules, chỉ mục và cấu hình Emulator.
- `.env.example`: danh sách tên biến môi trường cần có, không chứa giá trị bí mật.

Quy tắc lưu trữ:

- Sao lưu định kỳ và trước mỗi lần đổi cấu trúc dữ liệu.
- Bản sao lưu có dữ liệu người dùng được lưu ngoài repo, ở nơi lưu trữ riêng có kiểm soát truy cập. Thư mục chứa bản sao lưu này được đưa vào `.gitignore`.
- Khóa dịch vụ Firebase Admin, khóa API và mật khẩu không được lưu trong repo. Các file chứa khóa được đưa vào `.gitignore`.
- Thử khôi phục ít nhất một lần trên Emulator hoặc dự án thử, và lưu lại kết quả lần thử đó.
- Ghi lệnh chạy kiểm thử, thu thập, nạp dữ liệu, sao lưu và khôi phục trong `package.json` và README của dự án để chạy lại được.
- Dự án hiện chưa phải Git repository. Khi khởi tạo Git, các file kiểm thử, script và dữ liệu mẫu được đưa vào quản lý phiên bản.

Phát hành:

- Web: Vercel, gói Hobby, output server cho API Routes, dùng tên miền miễn phí `https://<ten-du-an>.vercel.app` và HTTPS. Không mua tên miền riêng trong giai đoạn này. Gói Hobby dành cho mục đích phi thương mại.
- Android và iOS: chưa phát hành lên Google Play và App Store, chưa tạo tài khoản Google Play Console và Apple Developer Program.
- Giai đoạn sau, khi phát hành lên cửa hàng: cấu hình package name và bundle identifier, ký ứng dụng, biểu tượng, chính sách quyền riêng tư, khai báo dữ liệu, trang giới thiệu bằng tiếng Việt, tiếng Anh và tiếng Nhật, rồi gửi bằng EAS Submit.
- Link chia sẻ dùng tên miền miễn phí của bản web.
- Kiểm tra điều khoản và hạn mức của Firebase, Supabase, Brevo, OpenFreeMap, MapTiler, dịch vụ định tuyến, Overpass và Open-Meteo trước khi triển khai. Cache và phân trang để hạn chế vượt hạn mức miễn phí.
- Chuẩn bị hồ sơ về chuyển dữ liệu xuyên biên giới vì Firebase, Supabase và Brevo đặt máy chủ ở nước ngoài, theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP. Phần pháp lý cần được rà soát, không thay thế tư vấn luật sư.

## Kiểm thử

- Jest cho bộ mô phỏng, kiểm tra chồng giờ, xuất file và lọc thông tin riêng.
- React Native Testing Library cho giao diện.
- Playwright cho luồng web trên kích thước điện thoại, máy tính bảng và máy tính.
- Firebase Emulator cho Security Rules.
- Chạy luồng chính trên bản web qua tên miền miễn phí `*.vercel.app`, ở kích thước điện thoại, máy tính bảng và máy tính: đăng nhập, tạo lịch nhiều ngày có nơi ngủ, mô phỏng, xuất PDF và ICS.
- Kiểm tra mã nguồn ứng dụng Android và iOS trên trình giả lập hoặc Expo Go khi phù hợp, không cần tài khoản cửa hàng.
- Kiểm tra giao diện trên Android và iOS: vùng an toàn, xoay màn hình, bàn phím không che ô nhập, cỡ chữ hệ thống, nút hoặc cử chỉ quay lại, theme sáng và tối, bản đồ, kéo thả và các màn hình chính.
- Kiểm tra kéo thả bằng cảm ứng, bản đồ, đăng nhập Google, tải hoặc chia sẻ file và mở link chia sẻ trên từng nền tảng.
- Kiểm tra tiếng Việt, tiếng Anh và tiếng Nhật, trường hợp thiếu bản dịch thì hiện tiếng Việt, theme sáng và tối, cùng độ tương phản của đường đi và nhãn bản đồ. Kiểm tra chữ tiếng Nhật hiển thị đúng trên web, Android, iOS và file PDF.