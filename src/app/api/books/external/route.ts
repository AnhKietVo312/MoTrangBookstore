import { NextRequest, NextResponse } from "next/server";

export interface ExternalBookItem {
  externalId: string;
  isbn: string;
  title: string;
  authorName: string;
  publisherName: string;
  publishYear: number;
  pages: number;
  coverUrl: string;
  description: string;
  source: "openlibrary" | "googlebooks";
}

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  publisher?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  isbn?: string[];
  cover_i?: number;
  first_sentence?: string[];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ data: [], source: "openlibrary" });
  }

  // Try Open Library Search API (free, no API key required, real book covers)
  try {
    const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8&fields=key,title,author_name,publisher,first_publish_year,number_of_pages_median,isbn,cover_i,first_sentence`;
    const olRes = await fetch(olUrl, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });

    if (olRes.ok) {
      const json = (await olRes.json()) as { docs?: OpenLibraryDoc[] };
      const items: ExternalBookItem[] = (json.docs ?? [])
        .filter((d) => Boolean(d.title))
        .slice(0, 8)
        .map((d, idx) => {
          const isbn = d.isbn?.find((code) => code.length === 13) ?? d.isbn?.[0] ?? `OL-${idx}-${Date.now()}`;
          const coverUrl = d.cover_i
            ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg?default=false`
            : d.isbn?.[0]
            ? `https://covers.openlibrary.org/b/isbn/${d.isbn[0]}-L.jpg?default=false`
            : "/images/default-book-cover.svg";

          return {
            externalId: d.key ?? isbn,
            isbn,
            title: d.title ?? "Chưa rõ tiêu đề",
            authorName: d.author_name?.[0] ?? "Nhiều tác giả",
            publisherName: d.publisher?.[0] ?? "NXB Quốc tế",
            publishYear: d.first_publish_year ?? 2024,
            pages: d.number_of_pages_median ?? 240,
            coverUrl,
            description:
              d.first_sentence?.[0] ??
              `Ấn phẩm "${d.title}" của tác giả ${d.author_name?.[0] ?? "đang cập nhật"}, dữ liệu lấy trực tiếp từ Open Library.`,
            source: "openlibrary",
          };
        });

      if (items.length > 0) {
        return NextResponse.json({ data: items, source: "openlibrary" });
      }
    }
  } catch {
    // Fallback to Google Books API below
  }

  // Fallback: Google Books public API
  try {
    const gbUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=8`;
    const gbRes = await fetch(gbUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });

    if (gbRes.ok) {
      const gbJson = (await gbRes.json()) as {
        items?: Array<{
          id: string;
          volumeInfo?: {
            title?: string;
            authors?: string[];
            publisher?: string;
            publishedDate?: string;
            pageCount?: number;
            description?: string;
            industryIdentifiers?: Array<{ type: string; identifier: string }>;
            imageLinks?: { thumbnail?: string; smallThumbnail?: string };
          };
        }>;
      };

      const items: ExternalBookItem[] = (gbJson.items ?? []).map((item) => {
        const info = item.volumeInfo ?? {};
        const rawThumb = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? "";
        const coverUrl = rawThumb
          ? rawThumb.replace(/^http:\/\//i, "https://")
          : "/images/default-book-cover.svg";
        const isbn =
          info.industryIdentifiers?.find((i) => i.type === "ISBN_13")?.identifier ??
          info.industryIdentifiers?.[0]?.identifier ??
          item.id;

        return {
          externalId: item.id,
          isbn,
          title: info.title ?? "Chưa rõ tiêu đề",
          authorName: info.authors?.[0] ?? "Nhiều tác giả",
          publisherName: info.publisher ?? "NXB Quốc tế",
          publishYear: Number((info.publishedDate ?? "2024").slice(0, 4)) || 2024,
          pages: info.pageCount ?? 240,
          coverUrl,
          description:
            info.description?.slice(0, 320) ??
            "Thông tin sách được đồng bộ trực tiếp từ Google Books API.",
          source: "googlebooks",
        };
      });

      return NextResponse.json({ data: items, source: "googlebooks" });
    }
  } catch {
    // Graceful empty response
  }

  return NextResponse.json(
    { data: [], error: "Không thể kết nối API sách bên ngoài lúc này." },
    { status: 502 }
  );
}
