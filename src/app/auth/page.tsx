"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Mail, Lock, User, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { getHomePathForRole } from "@/components/auth/RoleGate";
import { safeRedirectPath } from "@/lib/security";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect");
  const redirectTo = safeRedirectPath(rawRedirect, "/");
  const reason = searchParams.get("reason");
  const urlError = searchParams.get("error");

  const {
    isAuthenticated,
    isSupabaseReady,
    currentUser,
    cart,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    switchRole,
  } = useBookstore();

  const [mode, setMode] = useState<"login" | "register">(
    searchParams.get("mode") === "register" ? "register" : "login"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    urlError === "oauth_callback_failed"
      ? "Đăng nhập Google chưa hoàn tất. Vui lòng kiểm tra cấu hình OAuth hoặc thử lại."
      : ""
  );
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      const target = rawRedirect ? redirectTo : getHomePathForRole(currentUser.role);
      router.replace(target);
    }
  }, [isAuthenticated, rawRedirect, redirectTo, currentUser.role, router]);

  const totalCartItems = cart.reduce((s, i) => s + i.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (!email.includes("@")) {
      setErrorMsg("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }
    if (mode === "register") {
      if (fullName.trim().length < 2) {
        setErrorMsg("Vui lòng nhập họ tên đầy đủ.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg("Mật khẩu xác nhận không khớp.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await signInWithEmail(email.trim(), password);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Email hoặc mật khẩu chưa chính xác.");
          return;
        }
        router.replace(redirectTo);
      } else {
        const res = await signUpWithEmail(fullName.trim(), email.trim(), password);
        if (!res.ok) {
          setErrorMsg(res.error ?? "Không thể đăng ký tài khoản lúc này.");
          return;
        }
        if (res.needsEmailConfirm) {
          setInfoMsg(
            "Đăng ký thành công! Vui lòng mở email của bạn để xác nhận tài khoản rồi đăng nhập."
          );
          setMode("login");
          return;
        }
        router.replace(redirectTo);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await signInWithGoogle(redirectTo);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Chưa thể khởi chạy đăng nhập Google.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-52px)] bg-[#F5F5F7] px-4 py-12 sm:px-6">
      <div className="mx-auto grid max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E5E5EA] bg-white shadow-sm md:grid-cols-12">
        {/* Left editorial panel */}
        <div className="hidden flex-col justify-between bg-[#1D1D1F] p-10 text-white md:col-span-5 md:flex">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-white">
              <BookOpen className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              <span className="font-serif text-xl font-semibold">Mở Trang</span>
            </Link>
            <h1 className="mt-8 text-2xl font-semibold leading-snug tracking-tight">
              Đăng nhập để tiếp tục hành trình đọc sách
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1A6]">
              Giỏ hàng của bạn được lưu giữ an toàn trên trình duyệt và sẽ tự động đồng bộ ngay khi bạn đăng nhập thành công.
            </p>
          </div>

          <div className="space-y-2.5 border-t border-white/15 pt-6 text-xs text-[#D2D2D7]">
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#34C759]" aria-hidden="true" />
              Kết nối bảo mật & đồng bộ đơn hàng theo thời gian thực
            </p>
            {totalCartItems > 0 && (
              <p className="rounded-xl bg-white/10 px-3 py-2 text-white">
                Bạn đang có <strong>{totalCartItems} sản phẩm</strong> trong giỏ — sẽ được giữ nguyên sau khi đăng nhập.
              </p>
            )}
          </div>
        </div>

        {/* Right form panel */}
        <div className="p-6 sm:p-10 md:col-span-7">
          {reason === "checkout" && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#C9E0F7] bg-[#EBF3FC] px-4 py-3 text-xs text-[#0055AD]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Vui lòng <strong>đăng nhập hoặc tạo tài khoản</strong> để hoàn tất đặt hàng.
                Giỏ hàng hiện tại của bạn vẫn được giữ nguyên.
              </span>
            </div>
          )}

          {/* Tabs */}
          <div className="flex rounded-full bg-[#F5F5F7] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg("");
              }}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
                mode === "login" ? "bg-white text-[#1D1D1F] shadow-sm" : "text-[#6E6E73]"
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg("");
              }}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
                mode === "register" ? "bg-white text-[#1D1D1F] shadow-sm" : "text-[#6E6E73]"
              }`}
            >
              Đăng ký
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-[#F6C8C5] bg-[#FDECEC] px-3.5 py-2.5 text-xs text-[#C9342C]">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-[#C5E6D3] bg-[#E9F5EE] px-3.5 py-2.5 text-xs text-[#1F7A4C]">
              {infoMsg}
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-[#D2D2D7] bg-white py-2.5 text-sm font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Tiếp tục với Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-[#6E6E73]">
            <div className="h-px flex-1 bg-[#E5E5EA]" />
            <span>hoặc bằng email</span>
            <div className="h-px flex-1 bg-[#E5E5EA]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Họ và tên</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" aria-hidden="true" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" aria-hidden="true" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Mật khẩu</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" aria-hidden="true" />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] py-2.5 pl-10 pr-11 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6E6E73] hover:text-[#1D1D1F]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1D1D1F]">Xác nhận mật khẩu</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" aria-hidden="true" />
                  <input
                    required
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] py-2.5 pl-10 pr-11 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6E6E73] hover:text-[#1D1D1F]"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting
                ? "Đang xử lý..."
                : mode === "login"
                ? "Đăng nhập"
                : "Tạo tài khoản"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#6E6E73]">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
