# LetsRoll - Tiện ích Tự Động Cuộn Trang Web (Auto Scroll)

LetsRoll là công cụ hỗ trợ tự động cuộn trang web lên hoặc xuống một cách mượt mà và linh hoạt. Dự án được triển khai dưới 2 hình thức: **Userscript** (chạy thông qua các trình quản lý như Tampermonkey/Violentmonkey) và **Chrome Extension** (tiện ích mở rộng cài đặt trực tiếp vào trình duyệt).

---

## 🌟 Tính Năng Nổi Bật

1. **Điều Khiển Bắt Đầu / Dừng (Start / Stop)**: Dễ dàng kích hoạt hoặc tạm dừng cuộn bất cứ lúc nào.
2. **Chọn Hướng Cuộn**: Hỗ trợ cuộn **Lên (Up)** hoặc **Xuống (Xuống)**.
3. **Cấu Hình Linh Hoạt**:
   - **Khoảng cách (Distance)**: Số pixel cuộn trong mỗi bước (ví dụ: `50px`).
   - **Thời gian chờ (Interval)**: Độ trễ tính bằng mili-giây giữa mỗi bước cuộn (ví dụ: `1000ms`).
   - **Cuộn Mượt Mà (Smooth Scroll)**: Tùy chọn cuộn trơn tru (CSS smooth scroll) hoặc cuộn lập tức.
4. **Giao Diện Hiện Đại & Cao Cấp (Aesthetic UI)**: Giao diện dark-mode kết hợp hiệu ứng kính (glassmorphism) tuyệt đẹp, màu sắc hài hòa và hiệu ứng chuyển động mượt mà.
5. **Cách Ly Giao Diện (Style Isolation)**: Bản Userscript được xây dựng bên trong **Shadow DOM**, giúp tránh bị ảnh hưởng bởi CSS của trang web đích, hiển thị đồng nhất trên mọi trang.
6. **Lưu Cấu Hình Tự Động**: Tự động ghi nhớ các thiết lập và vị trí hiển thị của bảng điều khiển ở các phiên làm việc tiếp theo.

---

## 📦 Hướng Dẫn Cài Đặt

### 1. Cài đặt bản Userscript (`letsroll.user.js`)

Yêu cầu trình duyệt đã cài đặt một tiện ích quản lý script như **Tampermonkey** hoặc **Violentmonkey**.

1. Mở tiện ích quản lý script (ví dụ: Tampermonkey) và chọn **Tạo Script mới (Create a new script)**.
2. Sao chép toàn bộ nội dung của file [letsroll.user.js](file:///D:/LT/LetsRoll/letsroll.user.js) vào trình soạn thảo script.
3. Lưu lại (`Ctrl + S`).
4. Truy cập bất kỳ trang web nào, một bảng điều khiển nhỏ màu tối sẽ xuất hiện ở góc dưới bên phải. Bạn có thể kéo thả bảng này đến vị trí bất kỳ hoặc thu nhỏ nó thành một nút tròn tiện lợi.

---

### 2. Cài đặt bản Chrome Extension (`extension/`)

1. Tải hoặc đảm bảo bạn đã lưu thư mục `extension/` của dự án này về máy.
2. Mở trình duyệt Chrome (hoặc các trình duyệt nhân Chromium như Edge, Brave, CocCoc) và truy cập đường dẫn: `chrome://extensions/`.
3. Kích hoạt chế độ **Chế độ dành cho nhà phát triển (Developer mode)** ở góc trên bên phải.
4. Nhấn nút **Tải tiện ích đã giải nén (Load unpacked)** ở góc trên bên trái.
5. Chọn thư mục [extension](file:///D:/LT/LetsRoll/extension) của dự án.
6. Ghim (Pin) biểu tượng LetsRoll (biểu tượng tròn màu xanh dương có chữ **LR**) lên thanh công cụ trình duyệt để mở bảng điều khiển bất kỳ lúc nào.

---

## 🛠️ Chi Tiết Cấu Trúc Thư Mục

```text
LetsRoll/
├── TODO.md              # Ý tưởng ban đầu của dự án
├── README.md            # Tài liệu hướng dẫn sử dụng (File này)
├── letsroll.user.js     # Bản cài đặt Userscript
└── extension/           # Thư mục chứa Chrome Extension
    ├── manifest.json    # File khai báo của Extension (Manifest V3)
    ├── popup.html       # Giao diện popup điều khiển
    ├── popup.css        # Kiểu dáng CSS cho popup
    ├── popup.js         # Logic điều khiển và giao tiếp dữ liệu
    ├── content.js       # Script thực thi cuộn trên trang web
    └── icons/           # Thư mục chứa các kích thước icon mở rộng (16x16, 48x48, 128x128)
```

---

## 📝 Hướng Dẫn Sử Dụng

1. **Khoảng cách**: Nhập số pixel muốn cuộn mỗi lần. Số càng lớn, tốc độ cuộn cảm nhận được càng nhanh.
2. **Thời gian chờ**: Thời gian nghỉ (mili-giây) giữa các lần cuộn. `1000ms` tương ứng với `1 giây`. Số càng nhỏ, tần suất cuộn càng cao.
3. **Cuộn mượt mà**: 
   - Khi bật, trình duyệt sẽ cuộn mượt mà trượt xuống/lên.
   - Khi tắt, trình duyệt sẽ nhảy ngay lập tức đến vị trí tiếp theo (tốt cho việc cuộn tốc độ cực nhanh).
4. **Đối với Userscript**:
   - Bạn có thể **kéo thả phần tiêu đề** của bảng điều khiển để di chuyển nó đi bất kỳ đâu trên màn hình.
   - Click nút **`−`** ở góc phải tiêu đề để thu nhỏ thành một icon tròn nổi siêu gọn, nhấn lại vào icon đó để mở rộng bảng.
5. **Đối với Chrome Extension**:
   - Click vào icon tiện ích trên thanh công cụ để mở nhanh menu điều khiển.
   - Trạng thái cuộn tự động được quản lý riêng biệt cho từng Tab, giúp bạn có thể cuộn tự động ở tab này trong khi làm việc bình thường ở tab khác.
