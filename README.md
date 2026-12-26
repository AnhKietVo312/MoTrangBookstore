# Mở Trang — Hệ thống Bookstore Đa Vai Trò (Next.js, React, TypeScript & Supabase)

Website hiệu sách trực tuyến hoàn chỉnh được xây dựng cho **4 nhóm người dùng**: **Quản lý (Admin)**, **Nhân viên (Staff)**, **Khách hàng (Customer)** và **Shipper**, thiết kế theo phong cách tối giản Apple-inspired editorial (font `Be Vietnam Pro` + `Newsreader`).

## Các phân hệ chính

| Đường dẫn | Vai trò | Chức năng chính |
| --- | --- | --- |
| `/` | Khách hàng / Công khai | Hero editorial, tìm kiếm theo tên/tác giả/ISBN, bộ lọc danh mục, Flash Sale & voucher, đọc thử, mục lục, đánh giá, yêu thích, báo có hàng, giỏ hàng & checkout |
| `/account` | Khách hàng | Hạng thành viên (Đồng/Bạc/Vàng/Kim Cương), sổ địa chỉ, đổi mật khẩu, theo dõi đơn thời gian thực, in/tải hóa đơn, yêu cầu đổi trả, mua lại nhanh, hỗ trợ ticket |
| `/staff` | Nhân viên | Xác nhận đơn & kiểm chứng COD, đóng gói, in phiếu giao, kho & kiểm kê (cảnh báo tồn thấp), điều phối shipper/GHN, CSKH ticket, duyệt đánh giá vi phạm, báo cáo ca |
| `/shipper` | Shipper | Danh sách lấy/giao ưu tiên tuyến, dẫn đường bản đồ, gọi/SMS khách, giao thành công kèm OTP/ảnh chụp/chữ ký, báo giao thất bại/chuyển hoàn, theo dõi COD đang giữ, nộp quỹ & hoa hồng |
| `/admin` | Quản lý (Admin) | Biểu đồ doanh thu/lợi nhuận/tỷ lệ hủy, top bán chạy & tồn chậm, RBAC (tạo/khóa/đổi vai trò), lịch sử đăng nhập & audit log (xuất CSV), khuyến mãi & ngân sách, đối soát COD, duyệt hoàn tiền lớn (>500k), cấu hình hệ thống & sao lưu |

## Khởi chạy nhanh

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Bạn có thể dùng nút **Chuyển nhanh vai trò RBAC** ở thanh điều hướng trên cùng để kiểm thử đồng bộ cả 4 vai trò ngay lập tức.

## Kết nối Supabase

Xem hướng dẫn chi tiết từng bước tại [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) và file schema đầy đủ (kèm RLS 23 bảng, triggers và seed data) tại [`supabase/schema.sql`](./supabase/schema.sql).

## Kiểm thử & Build

```bash
npm test
npx tsc --noEmit
npm run build
```
