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

## Deploy

GitHub Actions kiểm tra kiểu và build trên pull request. Khi push lên `main`, workflow gửi `dist/` lên GitHub Pages. Có thể chạy lại thủ công từ tab Actions.

- Node.js `24`
- GitHub Pages source `GitHub Actions`
- Custom domain `wiki.oh.io.vn`
- DNS CNAME `wiki` trỏ tới `oh-io-vn.github.io`, đặt `DNS only` trong Cloudflare

## Cấu trúc chính

```text
content/              Bài viết MDX có sidebar và TOC
src/components/ui/    Component shadcn/ui
src/data/             Dữ liệu JSON được import lúc build
src/pages/            Trang Astro và Markdown tùy chỉnh
src/app.css           Theme Fumadocs, Tailwind và shadcn/ui
```

Thêm bài MDX có sidebar và TOC vào `content/`. Đặt trang Markdown độc lập trong `src/pages/`. Thêm trang có HTML, CSS hoặc JavaScript vào `src/pages/`. Dùng component Fumadocs hoặc shadcn/ui trước khi viết component riêng.

MDX có thể chạy component và JavaScript. Chỉ thêm tệp MDX từ nguồn bạn tin cậy. Không cần máy chủ ứng dụng hay database cho cấu hình này.
