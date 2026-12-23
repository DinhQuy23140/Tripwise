# Thu thập dữ liệu

Pipeline này lấy điểm tham quan, hoạt động và chỗ nghỉ từ OpenStreetMap qua Overpass, đồng thời có thể bổ sung tọa độ từ Photon.

## Nguồn và điều kiện

- Overpass API: dữ liệu OpenStreetMap, giấy phép ODbL. Máy chủ công cộng có giới hạn truy vấn, nên kết quả được lưu kèm nguồn và ngày lấy. Không dùng máy chủ này như backend thời gian thực của ứng dụng.
- Photon (`https://photon.komoot.io`): gợi ý địa điểm khi người dùng gõ. Kết quả phụ thuộc dữ liệu OSM.
- Open-Meteo: chỉ dùng cho dự báo trong ứng dụng, không phải nguồn danh mục điểm đến.

## Chạy

Phase hiện tại chỉ lưu mã nguồn. Việc chạy để sinh bộ dữ liệu được chuyển sang phase sau:

```bash
npm run collect
```

Khi phase sinh dữ liệu bắt đầu:

```bash
node scripts/collect/index.mjs --run
```

Đầu ra nằm trong `data/raw/`, gồm `source`, `license`, `fetchedAt` và `payload`.
