# IMAGE MAP PRO

## Mô tả dự án

IMAGE MAP PRO là một công cụ tạo bản đồ hình ảnh (image map) trực tuyến với giao diện hiện đại và dễ sử dụng. Ứng dụng cho phép người dùng tải lên hình ảnh, vẽ các vùng (regions) trên hình ảnh và tự động tạo mã HTML `<map>` tương ứng.

## Hình ảnh minh họa

### Giao diện chính
![Giao diện chính của IMAGE MAP PRO](screenshots/main-interface.png)

*Giao diện chính với canvas vẽ và sidebar công cụ*

### Ví dụ vẽ vùng
![Ví dụ vẽ vùng trên hình ảnh](screenshots/drawing-example.png)

*Ví dụ vẽ các vùng tương tác trên hình ảnh*

### Mã HTML được tạo
![Mã HTML được tạo tự động](screenshots/generated-code.png)

*Mã `<map>` HTML được tạo từ các vùng đã vẽ*

**Lưu ý**: Để thêm hình ảnh minh họa thực tế, hãy chụp ảnh màn hình của ứng dụng và lưu vào thư mục `screenshots/` với tên tương ứng.

## Tính năng chính

- **Tải lên hình ảnh**: Hỗ trợ tải hình ảnh từ máy tính hoặc nhập URL
- **Vẽ vùng tương tác**: Click để thêm điểm, tạo hình dạng tùy chỉnh
- **Zoom và Pan**: Phóng to/thu nhỏ và di chuyển hình ảnh dễ dàng
- **Lưu và tải dự án**: Lưu dự án dưới dạng file JSON
- **Tạo mã HTML**: Tự động tạo mã `<map>` chuẩn HTML
- **Sao chép và nhập mã**: Dễ dàng sao chép mã hoặc nhập mã có sẵn
- **Danh sách vùng**: Hiển thị và quản lý các vùng đã tạo

## Cài đặt và chạy

### Yêu cầu hệ thống
- Máy chủ web hỗ trợ PHP (Apache, Nginx, v.v.)
- PHP 7.0 trở lên

### Hướng dẫn cài đặt
1. Sao chép toàn bộ thư mục dự án vào thư mục gốc của máy chủ web
2. Đảm bảo thư mục `projects/` và `uploads/` có quyền ghi (write permission)
3. Truy cập vào `index.html` qua trình duyệt web

### Cấu trúc thư mục
```
/
├── index.html          # Trang chính
├── main.js            # Logic JavaScript
├── style.css          # Stylesheet
├── list_projects.php  # API liệt kê dự án
├── load_project.php   # API tải dự án
├── save_project.php   # API lưu dự án
├── api/               # Thư mục API
│   ├── list.php
│   ├── load.php
│   └── save.php
├── projects/          # Thư mục lưu dự án JSON
└── uploads/           # Thư mục tải lên hình ảnh
```

## Cách sử dụng

1. **Tải hình ảnh**: Click "Import Image" để chọn file hình ảnh hoặc nhập URL
2. **Vẽ vùng**: Click trên hình ảnh để thêm điểm tạo hình dạng
3. **Điều chỉnh**: Sử dụng chuột phải để di chuyển, cuộn để zoom
4. **Tạo mã**: Mã HTML sẽ tự động tạo trong phần "Generated Code"
5. **Lưu dự án**: Nhập tên dự án và click "Save File"

## Công nghệ sử dụng

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: PHP
- **Canvas**: HTML5 Canvas API
- **Fonts**: Google Fonts (Inter, Fira Code)

## Ghi chú

- Ứng dụng hoạt động hoàn toàn trên trình duyệt
- Dữ liệu được lưu cục bộ hoặc trên máy chủ qua API PHP
- Hỗ trợ đa dạng định dạng hình ảnh phổ biến

## Phát triển

Để phát triển thêm tính năng:
- Chỉnh sửa `main.js` cho logic frontend
- Thêm/chỉnh sửa file PHP trong `api/` cho backend
- Tùy chỉnh giao diện trong `style.css`

## Giấy phép

Dự án này được phát hành dưới giấy phép MIT.