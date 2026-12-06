# Oh Wiki

Skeleton wiki tĩnh cho oh.io.vn. Dự án dùng Fumapress trên Astro, Fumadocs UI, Tailwind CSS, shadcn/ui và TypeScript.

## Yêu cầu

- Node.js `24`
- npm

## Chạy tại máy

```sh
npm install
npm run dev
```

## Build tĩnh

```sh
npm run build
npm run preview
```

Astro xuất HTML, CSS, JavaScript và tài sản tĩnh vào `dist/`. Tìm kiếm Fumadocs dùng chỉ mục FlexSearch được tạo lúc build và chạy trong trình duyệt.

## Ngôn ngữ và bài viết phục hồi

Nội dung được nhóm trong `content/<locale>/`. Site hiện hỗ trợ `en`, `fr`, `ca`, `de`, `pt`, `ja`, `es`, `ce`, `cs`, `vi`, `pl`, `sv`, `it`, `hu`, `fi` và `id`. Bài được đặt dưới locale nguồn. Nếu một bài chưa có bản riêng trong locale đang mở, trang dự phòng tiếng Anh nêu trạng thái và liên kết nguồn.

Danh sách đường dẫn cũ nằm trong `src/data/legacy-article-paths.json`. Chạy `node scripts/import-wikipedia-articles.mjs` để tạo lại các bản tóm lược đã ghi nguồn. Lệnh này truy cập Wikipedia qua API, còn build thông thường dùng nội dung đã commit và không cần mạng.

## Deploy

GitHub Actions kiểm tra kiểu và build trên pull request. Khi push lên `main`, workflow gửi `dist/` lên GitHub Pages. Có thể chạy lại thủ công từ tab Actions.

- Node.js `24`
- GitHub Pages source `GitHub Actions`
- Custom domain `oh.io.vn`
- Cloudflare chỉ quản lý DNS. Apex dùng các bản ghi A của GitHub Pages ở chế độ `DNS only`.

## Cấu trúc chính

```text
content/<locale>/    Bài MDX theo ngôn ngữ, có sidebar và TOC
src/components/ui/    Component shadcn/ui
src/data/             Dữ liệu JSON được import lúc build
scripts/              Công cụ nhập bài có ghi nguồn
src/pages/            Trang Astro và Markdown tùy chỉnh
src/app.css           Theme Fumadocs, Tailwind và shadcn/ui
```

Thêm bài MDX có sidebar và TOC vào thư mục locale phù hợp. Đặt trang Markdown độc lập trong `src/pages/`. Thêm trang có HTML, CSS hoặc JavaScript vào `src/pages/`. Dùng component Fumadocs hoặc shadcn/ui trước khi viết component riêng.

MDX có thể chạy component và JavaScript. Chỉ thêm tệp MDX từ nguồn bạn tin cậy. Không cần máy chủ ứng dụng hay database cho cấu hình này.
