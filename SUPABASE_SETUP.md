# Hướng dẫn khởi tạo Cơ sở dữ liệu Supabase — Mở Trang Bookstore

Tài liệu này hướng dẫn chi tiết cách triển khai cơ sở dữ liệu PostgreSQL, phân quyền **RBAC (4 vai trò)**, **Row Level Security (RLS)**, Storage và biến môi trường cho hệ thống **Mở Trang Bookstore**.

> **Lưu ý quan trọng:** Ứng dụng được thiết kế theo kiến trúc **Dual-Mode Adapter** (`src/lib/data-mode.ts`):
> - Khi **chưa** điền khóa Supabase trong `.env.local`, hệ thống tự động chạy ở chế độ **Demo Full-Feature** với đầy đủ dữ liệu mẫu, chuyển đổi vai trò nhanh và lưu trạng thái cục bộ để bạn kiểm thử ngay lập tức.
> - Khi **đã** điền biến môi trường Supabase, ứng dụng tự động kết nối tới Supabase PostgreSQL & Auth thật.

---

## Bước 1: Tạo Project mới trên Supabase

1. Đăng nhập tại [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Nhấn **New Project**.
3. Đặt tên project: `mo-trang-bookstore`.
4. Chọn **Region**: `Southeast Asia (Singapore)` để tối ưu độ trễ cho người dùng Việt Nam.
5. Tạo mật khẩu Database mạnh và lưu vào trình quản lý mật khẩu (không commit vào Git).

---

## Bước 2: Chạy Schema & RLS Policies

1. Trong Supabase Dashboard, mở **SQL Editor → New Query**.
2. Sao chép toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql).
3. Dán vào trình soạn thảo SQL và nhấn **Run**.
4. Xác nhận các bảng chính đã xuất hiện trong **Table Editor**:
   - Người dùng & Bảo mật: `profiles`, `addresses`, `login_history`, `audit_logs`
   - Danh mục & Kho: `categories`, `authors`, `publishers`, `books`, `book_stock_movements`
   - Khuyến mãi & Cấu hình: `promotions`, `banners`, `system_settings`
   - Đơn hàng & Vận chuyển: `orders`, `order_items`, `delivery_proofs`, `cod_remittances`, `return_requests`
   - Chăm sóc KH & Vận hành: `reviews`, `wishlists`, `restock_alerts`, `support_tickets`, `ticket_messages`, `shift_reports`

---

## Bước 3: Cấu hình Authentication, Google OAuth & Tạo 4 Tài khoản RBAC

> Để bật nút **Tiếp tục với Google**, xem hướng dẫn chi tiết tại [`GOOGLE_AUTH_SETUP.md`](./GOOGLE_AUTH_SETUP.md).

1. Vào **Authentication → Providers → Email** và bật **Enable Email provider**.
2. Khuyến nghị bật **Confirm email** khi chạy môi trường Production.
3. Vào **Authentication → Users → Add user → Create new user** để tạo 4 tài khoản mẫu:
   - `admin@motrang.vn`
   - `nhanvien@motrang.vn`
   - `khachhang@motrang.vn`
   - `shipper@motrang.vn`
4. Sau khi tạo xong, chạy đoạn SQL sau để gán vai trò tương ứng trong bảng `public.profiles`:

```sql
update public.profiles set role = 'admin', full_name = 'Nguyễn Minh Khang' where email = 'admin@motrang.vn';
update public.profiles set role = 'staff', full_name = 'Trần Thu Hà' where email = 'nhanvien@motrang.vn';
update public.profiles set role = 'customer', full_name = 'Lê Hoàng Nam', membership = 'vang' where email = 'khachhang@motrang.vn';
update public.profiles set role = 'shipper', full_name = 'Phạm Quốc Bảo' where email = 'shipper@motrang.vn';
```

---

## Bước 4: Tạo Storage Bucket cho ảnh bằng chứng giao hàng

1. Vào **Storage → New bucket**.
2. Tạo bucket `delivery-proofs`:
   - **Public bucket**: Tắt (`false` — bảo mật ảnh khách hàng và chữ ký).
   - Giới hạn dung lượng file: `5 MB`.
   - MIME types cho phép: `image/jpeg, image/png, image/webp`.
3. Tạo policy chỉ cho phép `shipper` upload và `admin`/`staff` đọc:

```sql
create policy "Shipper upload delivery proofs"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'delivery-proofs'
  and public.current_user_role() in ('shipper', 'admin')
);

create policy "Staff and Admin read delivery proofs"
on storage.objects for select
to authenticated
using (
  bucket_id = 'delivery-proofs'
  and public.current_user_role() in ('admin', 'staff', 'shipper')
);
```

---

## Bước 5: Thiết lập biến môi trường `.env.local`

Sao chép file `.env.example` thành `.env.local` ở thư mục gốc dự án:

```bash
cp .env.example .env.local
```

Lấy thông tin tại **Supabase Dashboard → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_public_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Cảnh báo bảo mật:** Tuyệt đối **KHÔNG** gắn tiền tố `NEXT_PUBLIC_` cho `SUPABASE_SERVICE_ROLE_KEY` hoặc các secret thanh toán/vận chuyển. Khóa này chỉ được phép dùng ở Server Actions / API Route Handlers.

---

## Bước 6: Checklist Bảo mật Production

- [x] Bật **RLS (Row Level Security)** trên toàn bộ 23 bảng.
- [x] Hàm `current_user_role()` dùng `SECURITY DEFINER` với `search_path = public` để tránh lỗi leo thang đặc quyền.
- [x] Người dùng tự cập nhật `profiles` bị chặn sửa trường `role` bằng điều kiện `WITH CHECK`.
- [x] Kiểm chứng đầu vào (validation) ở cả Client và Server API bằng **Zod**.
- [x] Tự động ghi `audit_logs` cho các thao tác nhạy cảm: khóa tài khoản, đổi vai trò, duyệt hoàn tiền lớn (>500.000đ), đối soát COD.
- [x] Lưu lịch sử đăng nhập (`login_history`) kèm IP và User-Agent.
- [x] Bảo vệ đường dẫn quản trị `/admin`, `/staff`, `/shipper` theo đúng vai trò.
- [x] Cấu hình CORS, CSP và Security Headers trong `next.config.ts`.
