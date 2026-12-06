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

## Cloudflare Pages

GitHub Actions chạy kiểm tra kiểu và build trên pull request. Khi push lên `main`, workflow triển khai thư mục `dist/` lên Cloudflare Pages qua Wrangler sau khi cấu hình xong Cloudflare.

- Node.js `24`
- Cloudflare Pages project `oh-io-vn-wiki`, production branch `main`
- Production domain `wiki.oh.io.vn`
- Repository Actions secret `CLOUDFLARE_API_TOKEN`, dùng token chỉ có quyền `Account / Cloudflare Pages / Edit`
- Repository Actions variable `CLOUDFLARE_DEPLOY_ENABLED=true` để bật bước deploy
- Account ID `db4085e11726e7ae060bf624f8f44a8e`, khai báo trong workflow

Deploy thủ công từ máy phát triển bằng `npx wrangler pages deploy dist --project-name oh-io-vn-wiki --branch main` sau khi đã đăng nhập Wrangler.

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
