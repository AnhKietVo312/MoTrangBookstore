# Hướng dẫn cấu hình Đăng nhập bằng Google (OAuth 2.0) với Supabase

Tài liệu này hướng dẫn từng bước để bật chức năng **Tiếp tục với Google** trên trang `/auth` của **Mở Trang Bookstore**.

---

## Bước 1: Tạo OAuth 2.0 Credentials trên Google Cloud Console

1. Truy cập [https://console.cloud.google.com/](https://console.cloud.google.com/).
2. Chọn hoặc tạo mới một Project (vd: `mo-trang-bookstore`).
3. Vào **APIs & Services → OAuth consent screen**:
   - Chọn **External** → nhấn **Create**.
   - Điền **App name**: `Mở Trang Bookstore`, **User support email** và **Developer contact email** (email của bạn).
   - Ở mục **Scopes**, giữ mặc định (`email`, `profile`, `openid`).
   - Ở mục **Test users** (khi đang ở chế độ Testing), thêm email Gmail của bạn để thử nghiệm.
4. Vào **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Application type**: `Web application`.
   - **Name**: `Mo Trang Supabase Auth`.
   - **Authorized JavaScript origins**:
     ```text
     http://localhost:3000
     https://your-production-domain.com
     ```
   - **Authorized redirect URIs** *(quan trọng nhất!)*:
     Lấy URL Callback từ Supabase Dashboard → Authentication → Providers → Google. Nó có dạng:
     ```text
     https://<YOUR_PROJECT_ID>.supabase.co/auth/v1/callback
     ```
5. Nhấn **Create** và sao chép **Client ID** và **Client Secret**.

---

## Bước 2: Bật Google Provider trên Supabase Dashboard

1. Mở Supabase Dashboard của project `mo-trang-bookstore`.
2. Vào **Authentication → Providers → Google**.
3. Bật công tắc **Enable Sign in with Google**.
4. Dán **Client ID** và **Client Secret** vừa tạo ở Bước 1.
5. Nhấn **Save**.

---

## Bước 3: Khai báo Redirect URLs được phép trong Supabase

1. Vào **Authentication → URL Configuration**.
2. **Site URL**: `http://localhost:3000` (hoặc domain production khi deploy).
3. Trong mục **Redirect URLs**, thêm:
   ```text
   http://localhost:3000/auth/callback
   http://localhost:3000/auth/callback**
   https://your-production-domain.com/auth/callback
   ```
4. Nhấn **Save**.

---

## Bước 4: Kiểm thử luồng giữ giỏ hàng sau khi đăng nhập Google

1. Mở `http://localhost:3000` (khi chưa đăng nhập).
2. Thêm 1–2 cuốn sách vào giỏ hàng → mở giỏ hàng → nhấn **Đăng nhập để đặt hàng**.
3. Hệ thống sẽ chuyển sang `/auth?reason=checkout&redirect=%2F%3FopenCart%3Dcheckout`.
4. Nhấn **Tiếp tục với Google** → chọn tài khoản Google.
5. Sau khi Google xác thực xong, Supabase chuyển về `/auth/callback` rồi tự động quay lại trang chủ, **mở thẳng bước Thanh toán** và **giữ nguyên toàn bộ giỏ hàng** lúc chưa đăng nhập!

---

## Xử lý lỗi thường gặp

- **`redirect_uri_mismatch`**: Kiểm tra lại **Authorized redirect URIs** bên Google Cloud phải khớp chính xác `https://<YOUR_PROJECT_ID>.supabase.co/auth/v1/callback` (không thừa dấu `/` cuối).
- **`Error exchanging code for session`**: Đảm bảo `http://localhost:3000/auth/callback` đã được thêm vào **Redirect URLs** trên Supabase.
- **Không thấy email trong bảng `public.profiles`**: Đảm bảo bạn đã chạy file [`supabase/schema.sql`](./supabase/schema.sql) có trigger `on_auth_user_created`.
