# 🐱 Kitten Pomodoro

Đồng hồ Pomodoro có một chú mèo trắng lông dài. Làm việc 25 phút, đến **5 phút nghỉ** thì mèo xuất hiện trên màn hình để bạn xoa đầu, câu bằng lông vũ, cho ăn bánh. Hết giờ nghỉ mèo tự đi ra.

Có 4 bản dùng chung một engine (`kitten2/`): **laptop Windows (exe)**, **Android (APK)**, **web/PWA** và **extension Chrome** (mèo canh lướt mạng xã hội).

> Chỉ mèo hiện trong giờ nghỉ. Giờ làm việc app chỉ là đồng hồ, không có mèo.

---

## Cách chơi (giống nhau ở mọi bản)

Trong giờ nghỉ sẽ có nút nổi **🐾** (có đồng hồ đếm ngược nhỏ). Chạm vào để mở menu:

| Nút | Làm gì |
|---|---|
| 🖐 **Bàn tay** | Vuốt đầu hoặc lưng mèo để xoa: lông xô theo tay, mèo gật đầu, gừ gừ. Chạm đuôi: mèo cào. Chạm thân: mèo kêu. Kéo thân mèo lên (hoặc giữ yên nửa giây rồi kéo) để xách mèo, thả ra mèo rơi xuống. |
| 🪶 **Cần câu** | Di chuyển cần câu, mèo quay theo, vồ, với lên. Nhấn chuột (hoặc chạm) để giật lông, mèo dễ vồ hơn. |
| 🐟 **Thả bánh** | Thả một miếng cá trước mặt mèo, mèo đi tới ăn (3 cái mỗi giờ nghỉ). |

- **Chuột phải** (laptop): quay về bàn tay.
- **Kéo nút 🐾** để đổi vị trí; nó tự dính vào mép trái/phải và mờ đi khi không dùng.
- Mèo thỉnh thoảng nhảy lên nửa trên màn hình, nằm ngủ, đuổi theo đồ chơi.
- **Độ thân thiết (extension):** tính bằng tổng giờ tập trung: 1, 2, 3, 5, 6, 24, 48, 168, 720 giờ cho Lv 2 tới 10. Lướt mạng trong phiên làm mờ một khúc thanh, chơi với mèo để bù; còn mờ thì chưa lên cấp. Kiki mở ở Lv 5.
- **Độ thân thiết (web, desktop, Android):** xoa đầu +1, ăn bánh +2, vồ trúng lông +3. Xem thanh Lv ở cửa sổ cài đặt (mục "Cách tăng điểm").
- **Chuỗi Pomodoro:** hoàn thành liên tiếp 2 / 4 / 8 phiên, mèo ăn mừng ở giờ nghỉ ngay sau đó (+5 / +15 / +40 điểm, từ mốc 4 có thêm 3 bánh). Chạm vào mèo để bỏ qua. Bấm Dừng, nghỉ quá 30 phút hoặc sang ngày mới thì chuỗi về 0. Tính năng này có ở bản laptop, Android và web.

---

## 💻 Bản laptop (Windows)

**Cài đặt**
1. Lấy file trong `dist/desktop/`:
   - `Kitten Pomodoro Setup 0.5.1.exe`: bản cài, có lối tắt trên Desktop.
   - `Kitten Pomodoro 0.5.1.exe`: bản portable, bấm là chạy.
2. Nếu Windows báo *"Windows protected your PC"* (app chưa ký số): bấm **More info → Run anyway**.

**Sử dụng**
1. Mở app → cửa sổ cài đặt hiện ra. Chỉnh số phút **Làm** / **Nghỉ**, âm lượng, bật/tắt nhạc nền.
2. Bấm **Bắt đầu làm việc**. Bạn có thể đóng cửa sổ: app thu vào **khay hệ thống** (cạnh đồng hồ Windows) và vẫn đếm giờ.
3. Hết giờ làm: một cửa sổ **trong suốt phủ toàn màn hình** hiện ra, mèo đi lại *đè lên* ứng dụng bạn đang dùng. Bạn **vẫn làm việc bình thường** ở các cửa sổ khác, chuột xuyên qua và chỉ "bắt" khi trỏ vào mèo hoặc nút 🐾.
4. Khi chọn **Cần câu**, cửa sổ mèo bắt chuột toàn màn hình; chuột phải để về bàn tay rồi làm việc tiếp.
5. Hết 5 phút, mèo tự đi ra và cửa sổ mèo ẩn đi.

**Menu khay hệ thống** (chuột phải vào icon 🐱): mở cài đặt, bắt đầu/dừng đếm giờ, *Thử giờ nghỉ ngay* (xem mèo liền), khởi động cùng Windows, thoát.

Mẹo: bấm **Thử giờ nghỉ ngay** để xem mèo mà không phải chờ 25 phút.

---

## 📱 Bản Android

**Cài đặt**
1. Chép `dist/Kitten-Pomodoro.apk` sang điện thoại (Zalo, Google Drive, cáp USB…).
2. Mở file APK. Nếu máy hỏi, cho phép **Cài đặt từ nguồn không xác định** cho ứng dụng đang dùng để mở file.
3. Mở **Kitten Pomodoro** từ màn hình chính. App chạy toàn màn hình, **không cần mạng**.

> APK này là bản debug ký tạm, dùng để thử trên máy của bạn. Muốn đăng Google Play thì cần build bản release có khóa ký riêng.

**Mèo ra ngoài màn hình chính (nên bật)**
1. Mở app lần đầu sẽ có thẻ *Cho mèo ra màn hình chính?*: bấm **Bật ngay** (hoặc bấm **Bật** ở dòng *🐱 Mèo ra ngoài màn hình chính*).
2. Android mở trang cài đặt *Hiển thị trên các ứng dụng khác*: chọn **Kitten Pomodoro**, gạt bật rồi quay lại app. Nếu công tắc bị mờ (Android 13+ với app cài từ APK), app sẽ hướng dẫn mở *⋮ → Cho phép cài đặt bị hạn chế*.
3. Từ giờ trong giờ nghỉ mèo đi lại trên màn hình chính và đè lên mọi app, rõ nét 100%. Vùng ngay quanh mèo nhận chạm cho mèo; phần còn lại của màn hình dùng bình thường. Khi đang cầm **Cần câu**, cả màn hình dành cho việc chơi với mèo; chọn lại **Bàn tay** để dùng app bên dưới.
4. Mèo đang chắn chỗ? Kéo mèo lên cao rồi thả: mèo đáp xuống tầng ngay dưới chỗ thả và ở đó một lúc. Hất nhanh lên trên thì mèo bay lên tầng cao nhất. Xoay ngang máy thì mèo tự đáp xuống cạnh dưới mới và đi theo chiều ngang.
5. App hiện một thông báo cố định "Mèo tới lúc HH:mm" để đếm giờ cả khi bạn đã thoát app; bấm **Tắt mèo** trên thông báo để dừng.
6. Máy Xiaomi/Oppo/Vivo/Samsung: nếu mèo không tới đúng giờ, vào cài đặt pin của app chọn **Không giới hạn** (để hệ thống không tắt app chạy nền).

**Sử dụng**
1. Chỉnh phút Làm / Nghỉ rồi bấm **Bắt đầu làm việc**. *Thử giờ nghỉ ngay* sẽ đưa bạn về màn hình chính để xem mèo.
2. Hết giờ làm, mèo xuất hiện. Chạm nút 🐾 để chọn Bàn tay / Cần câu / Thả bánh.
3. Xoa đầu: vuốt ngón tay qua đầu mèo. Xách mèo: giữ và kéo thân.
4. Âm thanh dùng nút âm lượng của điện thoại.
5. Xoay ngang được: thanh công cụ tự thu gọn.

Chưa bật quyền thì mèo chỉ hiện trong app như trước.

**Cài thẳng từ web (không cần APK):** đưa `dist/kitten-pomodoro-web.zip` (giải nén) lên hosting HTTPS như Netlify (kéo thả thư mục), mở link bằng Chrome Android → ⋮ → *Thêm vào màn hình chính*. Khi deploy lại, tăng số trong `const V = 'kitten2-vN'` ở `kitten2/sw.js` để điện thoại nhận bản mới.

---

## 🧩 Extension Chrome: Kitten Playbreak (mèo canh lướt web)

Lướt Facebook, YouTube, TikTok… đủ số phút thì mèo tới ngồi lên trang, phủ một lớp mờ, chặn trang trong vài phút. Trong lúc đó vẫn xoa đầu, câu lông, cho ăn bánh như bản app, có tiếng kêu và gừ gừ.

**Cài đặt (chưa đăng Chrome Web Store)**
1. Giải nén `dist/kitten-pomodoro-extension.zip` ra một thư mục (giữ thư mục đó, đừng xóa).
2. Mở `chrome://extensions` → bật **Developer mode** (góc trên phải) → **Load unpacked** → chọn thư mục vừa giải nén.
3. Ghim icon 🐱 lên thanh công cụ để mở bảng cài đặt cho nhanh.

**Bảng cài đặt** (bấm icon 🐱, tự lưu):
- **Mèo tới sau (phút):** tổng thời gian bạn ở trên các trang đã chọn. Chỉ tính khi tab đang mở và cửa sổ Chrome đang được dùng.
- **Mèo ở lại (phút):** mèo chặn trang bao lâu. Video đang xem tự dừng, kể cả khi trang tự phát bài kế tiếp; video toàn màn hình được thoát ra để thấy mèo.
- **Mèo khó đuổi:** nút *Đuổi mèo* bị khóa tới khi bạn chơi với mèo 5 lần (xoa đầu, cho ăn, mèo vồ trúng lông).
- **Trang mèo canh:** Facebook, YouTube, YT Shorts, TikTok, Instagram, X, Reddit, Threads, cộng thêm trang tự nhập (mỗi dòng một trang, ví dụ `shopee.vn`). Với trang tự nhập, bấm **Lưu trang và cho phép** để Chrome cấp quyền riêng cho trang đó.
- Âm lượng, nhạc nền, thời gian đã lướt hôm nay, độ thân thiết, nút **Gọi mèo ngay** (gọi mèo ở tab đang mở).
- Ngôn ngữ: tiếng Việt nếu Chrome dùng tiếng Việt, còn lại là tiếng Anh. Các trang mạng xã hội mở sẵn trước khi cài cần tải lại một lần.

Khi mèo tới: đồng hồ nhỏ ở trên cùng hiện thời gian còn lại; bấm vào đồng hồ mới hiện nút **Đuổi mèo**; nút 🐾 bên phải mở Bàn tay / Cần câu / Thả bánh.

Build lại: `node extension/sync.js` (chép engine + clip vào `extension/kitten/`) rồi *Load unpacked* thư mục `extension/`, hoặc `bash tools/package.sh` để ra file zip. Extension dùng bộ clip nhẹ 1008×576 do `tools/build_ext_clips.sh` nén (cần `ffmpeg`, `package.sh` tự gọi); thiếu bộ này thì `sync.js` dùng clip gốc và báo.

---

## 🌐 Chạy thử trên máy (web)

```
node tools/serve.js
```
Mở http://localhost:8765/kitten2/ (thêm `?break` để vào thẳng giờ nghỉ). Trên điện thoại cùng Wi-Fi: `http://<IP máy>:8765/kitten2/`.

---

## Tài nguyên không nằm trong repo
`Video/`, `sounds/`, `images/`, `kitten2/clips/`, `kitten2/sounds/`, `dist/`, và các file `.exe`/`.zip`/`.apk` bị gitignore (nặng hoặc chưa rõ bản quyền). Muốn build lại cần có sẵn trên máy:
- `kitten2/clips/`: 36 clip WebM mèo đã tách nền và `clips.json` (không công khai).
- `kitten2/assets/`: bàn tay, cần câu và biểu tượng. Bàn tay + cần câu cắt từ `tools/art/*.webp` bằng `python tools/build_art.py`; biểu tượng vẽ trong `tools/art/icons.html`, xuất bằng `tools/build_icons.js` rồi `tools/build_icons.py`.
- `kitten2/sounds/`: âm thanh đã xử lý, sinh bằng `python tools/build_sounds.py` từ thư mục `sounds/`.

## Tự build các bản
Cần Node.js; Android cần thêm JDK 17 và Android SDK (platform 34).

| Bản | Lệnh | Kết quả |
|---|---|---|
| Laptop | `cd desktop && npm install && npm run dist` | `dist/desktop/*.exe` |
| Chạy thử desktop | `cd desktop && npm start` | |
| Android | `cd android-app && npm install && npm run build`, rồi chép `android/app/build/outputs/apk/debug/app-debug.apk` | APK |
| Web + extension (zip) | `bash tools/package.sh` | `dist/kitten-pomodoro-web.zip`, `dist/kitten-pomodoro-extension.zip` |
| Icon từ logo | `python tools/make_icons.py` rồi `python android-app/icons.py` | |

Mã nguồn chính: `kitten2/engine.js` (mèo, đồ chơi, âm thanh), `kitten2/index.html` + `app.js` (giao diện, trạng thái), `extension/` (content script + popup), `desktop/main.js` (cửa sổ cài đặt + cửa sổ mèo trong suốt), `android-app/` (vỏ Capacitor).

## Ghi nguồn
Nhạc và âm thanh: CC0. Lông vũ: Twemoji (CC BY 4.0). Video mèo: AI tạo bằng **MiniMax H3**, giấy phép không cho phân phối ở Mỹ, EU, Anh, Hàn Quốc nếu chưa xin phép. Chi tiết: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Quyền riêng tư của extension: [PRIVACY.md](PRIVACY.md).
