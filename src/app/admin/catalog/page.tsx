"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, FolderTree, X, Search, Upload, Download } from "lucide-react";
import { useBookstore } from "@/components/providers/BookstoreProvider";
import { RoleGate } from "@/components/auth/RoleGate";
import { BookCoverImage } from "@/components/ui/BookCoverImage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatVND } from "@/lib/utils";
import type { Book, Category } from "@/types/bookstore";

export default function AdminCatalogPage() {
  return (
    <RoleGate allowedRoles={["admin"]} currentPath="/admin/catalog">
      <AdminCatalogContent />
    </RoleGate>
  );
}

function AdminCatalogContent() {
  const {
    books,
    categories,
    addBook,
    updateBook,
    deleteBook,
    addCategory,
    updateCategory,
    deleteCategory,
    pushToast,
  } = useBookstore();

  const [search, setSearch] = useState("");
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookModalOpen, setBookModalOpen] = useState(false);

  // Book form state
  const [title, setTitle] = useState("");
  const [isbn, setIsbn] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [publisherName, setPublisherName] = useState("NXB Trẻ");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "cat-1");
  const [price, setPrice] = useState(195000);
  const [originalPrice, setOriginalPrice] = useState(230000);
  const [stock, setStock] = useState(20);
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");

  // Category form state
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");

  const openCreateBook = () => {
    setEditingBook(null);
    setTitle("");
    setIsbn("");
    setAuthorName("");
    setPublisherName("NXB Trẻ");
    setCategoryId(categories[0]?.id ?? "cat-1");
    setPrice(195000);
    setOriginalPrice(230000);
    setStock(20);
    setCoverUrl("");
    setDescription("");
    setBookModalOpen(true);
  };

  const openEditBook = (b: Book) => {
    setEditingBook(b);
    setTitle(b.title);
    setIsbn(b.isbn);
    setAuthorName(b.authorName);
    setPublisherName(b.publisherName);
    setCategoryId(b.categoryId);
    setPrice(b.price);
    setOriginalPrice(b.originalPrice ?? 0);
    setStock(b.stock);
    setCoverUrl(b.coverUrl);
    setDescription(b.description);
    setBookModalOpen(true);
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !authorName.trim()) {
      pushToast("Vui lòng nhập tên sách và tác giả.", "error");
      return;
    }
    const cat = categories.find((c) => c.id === categoryId) ?? categories[0];
    const finalCover =
      coverUrl.trim() ||
      (isbn.trim()
        ? `https://covers.openlibrary.org/b/isbn/${isbn.trim().replace(/[^0-9X]/gi, "")}-L.jpg?default=false`
        : "/images/default-book-cover.svg");

    if (editingBook) {
      updateBook(editingBook.id, {
        title: title.trim(),
        isbn: isbn.trim() || editingBook.isbn,
        authorName: authorName.trim(),
        publisherName: publisherName.trim(),
        categoryId: cat?.id ?? editingBook.categoryId,
        categorySlug: cat?.slug ?? editingBook.categorySlug,
        categoryName: cat?.name ?? editingBook.categoryName,
        price: Number(price),
        originalPrice: originalPrice > 0 ? Number(originalPrice) : undefined,
        stock: Number(stock),
        coverUrl: finalCover,
        description: description.trim(),
      });
    } else {
      addBook({
        isbn: isbn.trim() || `ISBN-${Date.now()}`,
        title: title.trim(),
        subtitle: "",
        authorId: `auth-${Date.now()}`,
        authorName: authorName.trim(),
        publisherId: "pub-1",
        publisherName: publisherName.trim() || "NXB Trẻ",
        categoryId: cat?.id ?? "cat-1",
        categorySlug: cat?.slug ?? "van-hoc",
        categoryName: cat?.name ?? "Văn học",
        price: Number(price),
        originalPrice: originalPrice > 0 ? Number(originalPrice) : undefined,
        costPrice: Math.round(Number(price) * 0.6),
        stock: Number(stock),
        lowStockThreshold: 10,
        coverUrl: finalCover,
        coverTone: "#F5F5F7",
        pages: 260,
        publishYear: 2026,
        format: "Bìa mềm",
        description: description.trim() || `Ấn phẩm "${title.trim()}" của ${authorName.trim()}.`,
        sampleExcerpt: description.trim() || "Nội dung đọc thử đang được biên tập.",
        tableOfContents: ["Chương 1: Mở đầu", "Chương 2: Nội dung chính"],
        isFeatured: false,
        isFlashSale: false,
        isSlowMoving: false,
        active: true,
      });
    }
    setBookModalOpen(false);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug =
      catSlug.trim() ||
      catName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-");

    if (editingCat) {
      updateCategory(editingCat.id, { name: catName.trim(), slug, description: catDesc.trim() });
      setEditingCat(null);
    } else {
      addCategory({ name: catName.trim(), slug, description: catDesc.trim() });
    }
    setCatName("");
    setCatSlug("");
    setCatDesc("");
  };

  const filteredBooks = books.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.authorName.toLowerCase().includes(q) ||
      b.isbn.toLowerCase().includes(q)
    );
  });

  const parseCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const handleDownloadSampleCsv = () => {
    const header = "title,authorName,isbn,categorySlug,publisherName,price,originalPrice,stock,coverUrl,description";
    const sample1 = '"The Lean Startup","Eric Ries","9780307887894","kinh-te","NXB Trẻ",210000,250000,30,"","Khởi nghiệp tinh gọn cho doanh nghiệp hiện đại"';
    const sample2 = '"Zero to One","Peter Thiel","9780804139298","kinh-te","NXB Thế Giới",195000,220000,25,"","Tư duy đột phá từ không đến một"';
    const blob = new Blob([[header, sample1, sample2].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mau-nhap-sach.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Đã tải file CSV mẫu");
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      pushToast("Vui lòng chọn tệp định dạng .csv", "error");
      return;
    }

    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      pushToast("File CSV chưa có dữ liệu sách.", "error");
      return;
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (name: string) => headers.indexOf(name.toLowerCase());

    let imported = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const t = cols[idx("title")] ?? "";
      const a = cols[idx("authorName")] ?? "Nhiều tác giả";
      if (!t) continue;
      const code = (cols[idx("isbn")] ?? `CSV-${Date.now()}-${i}`).trim();
      const catSlug = (cols[idx("categorySlug")] ?? "van-hoc").trim();
      const cat = categories.find((c) => c.slug === catSlug) ?? categories[0];
      const p = Math.max(0, Number(cols[idx("price")]) || 150000);
      const op = Math.max(0, Number(cols[idx("originalPrice")]) || 0);
      const st = Math.max(0, Number(cols[idx("stock")]) || 10);
      const rawCover = (cols[idx("coverUrl")] ?? "").trim();
      const desc = (cols[idx("description")] ?? "").trim();

      addBook({
        isbn: code,
        title: t,
        subtitle: "",
        authorId: `auth-csv-${i}`,
        authorName: a,
        publisherId: "pub-1",
        publisherName: (cols[idx("publisherName")] ?? "NXB Trẻ").trim(),
        categoryId: cat?.id ?? "cat-1",
        categorySlug: cat?.slug ?? "van-hoc",
        categoryName: cat?.name ?? "Văn học",
        price: p,
        originalPrice: op > 0 ? op : undefined,
        costPrice: Math.round(p * 0.6),
        stock: st,
        lowStockThreshold: 10,
        coverUrl:
          rawCover ||
          `https://covers.openlibrary.org/b/isbn/${code.replace(/[^0-9X]/gi, "")}-L.jpg?default=false`,
        coverTone: "#F5F5F7",
        pages: 260,
        publishYear: 2026,
        format: "Bìa mềm",
        description: desc || `Ấn phẩm "${t}" của ${a}.`,
        sampleExcerpt: desc || "Nội dung đọc thử đang được cập nhật.",
        tableOfContents: ["Chương 1: Giới thiệu", "Chương 2: Nội dung chính"],
        isFeatured: false,
        isFlashSale: false,
        isSlowMoving: false,
        active: true,
      });
      imported++;
    }

    pushToast(`Đã nhập thành công ${imported} đầu sách từ file CSV`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-5 rounded-2xl bg-[#F5F5F7] p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Quản lý Sách & Danh mục
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Thêm, sửa, xóa thủ công hoặc nhập hàng loạt từ file CSV (tự động lấy ảnh bìa theo ISBN).
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-white px-3.5 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#FBFBFD]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Tải CSV mẫu
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0066CC] bg-[#EBF3FC] px-3.5 py-2 text-xs font-medium text-[#0055AD] hover:opacity-90">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Nhập từ CSV
              <input type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="sr-only" />
            </label>
            <button
              type="button"
              onClick={openCreateBook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm sách mới
            </button>
          </div>
        </div>
        <img
          src="/images/illus-customer.png"
          alt="Minh họa kệ sách và ấn phẩm"
          className="hidden md:block h-28 w-auto shrink-0 object-contain drop-shadow-sm"
        />
      </div>

      {/* Books CRUD Table — open editorial layout without redundant rounded card box */}
      <section className="border-t border-[#E5E5EA] pt-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#1D1D1F]">
              Danh sách sách ({filteredBooks.length})
            </h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sách, tác giả, ISBN..."
              className="w-full rounded-lg border border-[#E5E5EA] bg-[#FBFBFD] py-2 pl-9 pr-4 text-xs outline-none focus:border-[#0066CC] focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-y border-[#E5E5EA]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E5EA] text-xs font-medium text-[#6E6E73]">
              <tr>
                <th className="py-3 pr-4">Sách</th>
                <th className="py-3 px-4">Danh mục</th>
                <th className="py-3 px-4 text-right">Giá bán</th>
                <th className="py-3 px-4 text-right">Tồn kho</th>
                <th className="py-3 pl-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F2F7]">
              {filteredBooks.map((b) => (
                <tr key={b.id} className="hover:bg-[#FBFBFD]">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-3">
                      <BookCoverImage
                        src={b.coverUrl}
                        alt={b.title}
                        className="h-14 w-10 shrink-0 rounded-md border border-[#E5E5EA]"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#1D1D1F]">{b.title}</p>
                        <p className="text-xs text-[#6E6E73]">
                          {b.authorName} · ISBN {b.isbn}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge tone="neutral">{b.categoryName}</StatusBadge>
                  </td>
                  <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-[#1D1D1F]">
                    {formatVND(b.price)}
                  </td>
                  <td className="tabular-nums px-4 py-3.5 text-right">
                    <StatusBadge
                      tone={b.stock === 0 ? "danger" : b.stock <= b.lowStockThreshold ? "warning" : "success"}
                    >
                      {b.stock}
                    </StatusBadge>
                  </td>
                  <td className="pl-4 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditBook(b)}
                        aria-label={`Sửa ${b.title}`}
                        className="rounded-full border border-[#E5E5EA] p-2 text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBook(b.id)}
                        aria-label={`Xóa ${b.title}`}
                        className="rounded-full border border-[#F6C8C5] p-2 text-[#C9342C] hover:bg-[#FDECEC]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Categories CRUD */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-3xl border border-[#E5E5EA] bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <FolderTree className="h-4 w-4 text-[#0066CC]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#1D1D1F]">
              Danh mục sách ({categories.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E5EA] bg-[#FBFBFD] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">{c.name}</p>
                  <p className="text-xs text-[#6E6E73]">
                    slug: {c.slug} · {c.description}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(c);
                      setCatName(c.name);
                      setCatSlug(c.slug);
                      setCatDesc(c.description);
                    }}
                    className="rounded-full border border-[#E5E5EA] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#F5F5F7]"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(c.id)}
                    className="rounded-full border border-[#F6C8C5] bg-white px-3 py-1.5 text-xs font-medium text-[#C9342C] hover:bg-[#FDECEC]"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSaveCategory}
          className="rounded-3xl border border-[#E5E5EA] bg-[#FBFBFD] p-6 space-y-3 h-fit"
        >
          <h3 className="text-sm font-semibold text-[#1D1D1F]">
            {editingCat ? `Sửa danh mục: ${editingCat.name}` : "Thêm danh mục mới"}
          </h3>
          <input
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Tên danh mục (VD: Khoa học)"
            className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
          />
          <input
            value={catSlug}
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="Slug (tự tạo nếu để trống)"
            className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
          />
          <textarea
            rows={2}
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Mô tả ngắn danh mục"
            className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0066CC]"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-full bg-[#1D1D1F] py-2.5 text-sm font-medium text-white"
            >
              {editingCat ? "Lưu thay đổi" : "Thêm danh mục"}
            </button>
            {editingCat && (
              <button
                type="button"
                onClick={() => {
                  setEditingCat(null);
                  setCatName("");
                  setCatSlug("");
                  setCatDesc("");
                }}
                className="rounded-full border border-[#E5E5EA] bg-white px-4 py-2.5 text-xs"
              >
                Hủy
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Book Add/Edit Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#1D1D1F]/40 backdrop-blur-sm"
            onClick={() => setBookModalOpen(false)}
          />
          <form
            onSubmit={handleSaveBook}
            className="relative z-10 grid max-h-[90vh] w-full max-w-2xl grid-cols-1 gap-6 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:grid-cols-[160px_1fr] sm:p-8"
          >
            <button
              type="button"
              onClick={() => setBookModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-[#F5F5F7]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center">
              <div className="perspective-1200 w-36">
                <div className="book-3d-card relative rounded-r-md overflow-hidden border border-[#E5E5EA]">
                  <BookCoverImage
                    src={
                      coverUrl.trim() ||
                      (isbn.trim()
                        ? `https://covers.openlibrary.org/b/isbn/${isbn.trim().replace(/[^0-9X]/gi, "")}-L.jpg?default=false`
                        : "/images/default-book-cover.svg")
                    }
                    alt={title || "Xem trước bìa sách"}
                    className="aspect-[2/3] w-full"
                  />
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-[#6E6E73]">
                Xem trước 3D tự động lấy bìa qua ISBN
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-[#1D1D1F]">
                {editingBook ? "Chỉnh sửa sách" : "Thêm đầu sách mới"}
              </h3>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tên sách"
                className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Tác giả"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
                <input
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="ISBN-13"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input
                  value={publisherName}
                  onChange={(e) => setPublisherName(e.target.value)}
                  placeholder="Nhà xuất bản"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  placeholder="Giá bán"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value))}
                  placeholder="Giá gốc"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  placeholder="Tồn kho"
                  className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-sm"
                />
              </div>
              <input
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="URL ảnh bìa (bỏ trống để tự lấy qua ISBN)"
                className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-xs outline-none focus:border-[#0066CC] focus:bg-white"
              />
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả nội dung sách"
                className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#0066CC] focus:bg-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="rounded-full border border-[#E5E5EA] px-5 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0066CC] px-6 py-2 text-sm font-medium text-white hover:bg-[#0055AD]"
                >
                  {editingBook ? "Lưu cập nhật" : "Tạo sách mới"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
