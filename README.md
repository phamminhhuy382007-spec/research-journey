# Research Journey

Hệ thống quản lý học tập 12 tháng cho lộ trình nghiên cứu AI và nghiên cứu game (trước đây tên là "Lộ trình AI Research"). Đổi tên không ảnh hưởng dữ liệu: khóa lưu trữ, định dạng file JSON và tên file trên Gist giữ nguyên.

Ứng dụng web một file (`index.html`, HTML + CSS + JavaScript thuần, không cần build) để quản lý hành trình 12 tháng trở thành nhà nghiên cứu AI, kèm một lộ trình song song (tùy chọn) học làm game để nghiên cứu khoa học về game.

## Tính năng
- **Tổng quan (Dashboard):** tiến độ 12 tháng, giai đoạn hiện tại, ngày/tuần, giờ học, streak, kỹ năng trung bình, cột mốc sắp tới, nhiệm vụ quá hạn, biểu đồ giờ học 14 ngày.
- **Kế hoạch ngày:** nhiệm vụ theo mảng (Toán, Lập trình, ML/AI, Đọc bài báo, Thực hành, Nghiên cứu), 4 trạng thái, giờ dự kiến/thực tế, sản phẩm cần nộp, thêm/sửa/xóa/dời lịch, tìm kiếm và lọc.
- **Đánh giá tuần:** số liệu tự tính và bản nháp weekly review 5 mục.
- **Kỹ năng:** 26 kỹ năng, điểm 0–100 chỉ thay đổi khi tự đánh giá kèm bằng chứng.
- **Nghiên cứu:** ý tưởng, câu hỏi, giả thuyết, tổng quan tài liệu, cơ sở dữ liệu bài báo, datasets, thí nghiệm, baseline, kết quả, ghi chú, công bố tiềm năng.
- **Cột mốc 12 tháng** chỉnh sửa được.
- **Dữ liệu & sao lưu:** xuất/nhập JSON, xóa toàn bộ.

## Lộ trình Game Research (tùy chọn)
Bật bằng nút **Thêm lộ trình Game Research** ở Tổng quan, Cột mốc hoặc Dữ liệu & sao lưu (hoặc tích ô khi tạo kế hoạch mới). Dữ liệu lộ trình AI giữ nguyên.
- 12 cột mốc: Pygame 2D, toán/vật lý và thiết kế game (MDA), Godot/Unity, AI cổ điển (A*, FSM, behaviour tree), minimax/MCTS, reinforcement learning trong game, Procedural Content Generation, player modeling và playtest, tổng quan tài liệu (IEEE CoG, AIIDE, FDG, CHI PLAY, IEEE Transactions on Games), đề cương và testbed, thí nghiệm hoặc user study, viết bài.
- 13 kỹ năng game trong 3 nhóm (Phát triển game, Game AI, Nghiên cứu game); điểm ban đầu là ước lượng chưa kiểm chứng và chỉ đổi khi tự đánh giá kèm bằng chứng.
- 7 ngày nhiệm vụ đầu tiên (mặc định 1,5 h/ngày) và 4 tài liệu gốc trong Papers.
- Bộ chọn **Lộ trình đang xem** ở thanh bên: Cả hai, AI Research hoặc Game Research. Tổng quan, Kế hoạch ngày, Đánh giá tuần, Kỹ năng, Nghiên cứu và Cột mốc lọc theo lựa chọn này.
- File JSON xuất ra có `version: 2`; file `version: 1` cũ vẫn nhập được (mọi mục cũ thuộc lộ trình AI).

## Chạy trên máy
Mở trực tiếp `index.html` bằng trình duyệt, hoặc chạy máy chủ tĩnh:
```bash
npx serve .
```

## Đưa lên GitHub và GitHub Pages
```bash
git init
git add .
git commit -m "AI research learning manager"
git branch -M main
git remote add origin https://github.com/<tên-tài-khoản>/research-journey.git
git push -u origin main
```
Sau đó vào **Settings → Pages**, chọn *Deploy from a branch*, nhánh `main`, thư mục `/ (root)`. Trang sẽ có tại `https://<tên-tài-khoản>.github.io/research-journey/`.

## Lưu trữ dữ liệu: cần đọc
- **Trong Claude (Artifact):** dữ liệu lưu vào kho dữ liệu riêng của tài khoản Claude và đồng bộ giữa các thiết bị.
- **Ngoài Claude (máy cá nhân, GitHub Pages):** mặc định lưu bằng **localStorage** của trình duyệt (chỉ trên máy đó, mất khi xóa dữ liệu duyệt web). Hãy bật **đồng bộ GitHub Gist** ở dưới để lưu lên đám mây miễn phí.
- Dữ liệu bản Claude và bản GitHub là hai nơi riêng. Muốn chuyển, dùng **Dữ liệu & sao lưu → Tải file JSON** rồi **Nhập dữ liệu** ở bản kia.
- **Không commit file JSON dữ liệu cá nhân** lên repo công khai.

## Đồng bộ đám mây miễn phí với GitHub Gist
Chỉ hoạt động khi mở ứng dụng ngoài Claude (máy cá nhân hoặc GitHub Pages).

1. Mở https://github.com/settings/tokens/new?scopes=gist&description=AI%20Research%20LMS (Personal access token, classic).
2. Chỉ tích quyền **gist**. Chọn thời hạn (Expiration), ví dụ 90 ngày, rồi bấm **Generate token** và sao chép token (bắt đầu bằng `ghp_`).
3. Trong ứng dụng, vào **Dữ liệu & sao lưu → Đồng bộ đám mây miễn phí với GitHub Gist**, dán token, bấm **Kết nối**.
   - Lần đầu: ứng dụng tạo một Gist **bí mật** chứa file `ai-research-lms.json` (giữ tên file cũ để tương thích với Gist đã tạo).
   - Trên máy thứ hai: dán cùng token, ứng dụng tự tìm Gist cũ và tải dữ liệu về.
4. Từ đó, mỗi thay đổi được tự gửi lên Gist sau 2–3 giây; khi mở ứng dụng, nó tải bản mới nhất. Có nút **Đồng bộ ngay** và **Tải về từ Gist**.
5. Nếu cả hai máy cùng sửa trước khi đồng bộ, ứng dụng báo **xung đột** và hỏi bạn giữ bản trên Gist hay bản trên máy.

Lưu ý bảo mật:
- Token chỉ lưu trong localStorage của trình duyệt, không bao giờ nằm trong code hay repo. Nút **Ngắt kết nối** xóa token khỏi máy.
- Token có quyền sửa mọi Gist của bạn: chỉ dán trên máy riêng; nếu lộ, xóa token tại https://github.com/settings/tokens.
- Gist "bí mật" không hiện công khai nhưng ai có đường link vẫn đọc được. Đừng ghi thông tin nhạy cảm vào ứng dụng.

## Kiểm thử tự động
```bash
npm install
npx playwright install chromium
npm test
```
`tests/e2e.test.js` dùng một kho dữ liệu giả lập để kiểm tra: tạo/sửa/hoàn thành/dời/xóa nhiệm vụ, tính tiến độ, cập nhật điểm kỹ năng (bắt buộc có bằng chứng), xuất/nhập JSON và tải lại trang. `tests/gist.test.js` giả lập GitHub API để kiểm tra đồng bộ Gist giữa hai máy, kể cả xử lý xung đột. `tests/game.test.js` kiểm tra thêm lộ trình game vào dữ liệu có sẵn, bộ lọc theo lộ trình, nhập file version 1 và giao diện mobile.

## Cấu trúc
```
index.html            toàn bộ ứng dụng
tests/e2e.test.js     kiểm thử end-to-end bằng Playwright
tests/gist.test.js    kiểm thử đồng bộ GitHub Gist (GitHub API giả lập)
tests/game.test.js    kiểm thử lộ trình Game Research
package.json          lệnh chạy và kiểm thử
```
