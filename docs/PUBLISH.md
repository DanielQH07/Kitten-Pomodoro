# Đóng gói & xuất bản

Chạy `bash tools/package.sh` sau mỗi lần sửa code/sprite/âm thanh: đồng bộ `app/` và tạo `dist/kitten-pomodoro-extension.zip`.

## 1. Extension Chrome
**Dùng thử (không cần store):** `chrome://extensions` → bật Developer mode → Load unpacked → chọn `extension/`.

**Lên Chrome Web Store:**
1. Tạo tài khoản developer tại https://chrome.google.com/webstore/devconsole (phí một lần 5 USD).
2. New item → tải `dist/kitten-pomodoro-extension.zip`.
3. Điền theo [STORE_LISTING.md](STORE_LISTING.md): mô tả, lý do xin quyền, chính sách quyền riêng tư và **các nước phải bỏ chọn**.
4. Gửi duyệt: thường vài ngày, có thể tới vài tuần.

**Kiếm tiền:** Google không trả tiền theo lượt tải và store không còn thu tiền hộ. Dùng donate (Ko-fi qua PayPal, QR MoMo/ngân hàng; Buy Me a Coffee không rút được về Việt Nam), hoặc bản Pro bán bên ngoài.

## 2. App di động
Mình làm bản **PWA** trong `app/` để thử ngay (dùng lại nguyên code mèo của extension).

**Thử trên Android (không cần cài gì thêm):**
- Cách A (cài như app thật): đưa thư mục `app/` lên hosting HTTPS miễn phí (Netlify Drop: kéo thả thư mục `app/` lên app.netlify.com/drop; hoặc GitHub Pages / Cloudflare Pages). Mở link bằng Chrome trên điện thoại → menu ⋮ → **Cài đặt ứng dụng / Thêm vào màn hình chính**.
- Cách B (xem nhanh, cùng wifi): `node tools/serve.js` trên PC, mở `http://<IP máy tính>:8765/app/index.html` trên điện thoại. Không cài được và không offline, nhưng đủ xem mèo + âm thanh.
- Lần đầu chạm màn hình để mở khoá âm thanh (quy định của trình duyệt).

**iPhone:** mở cùng link bằng Safari → Chia sẻ → **Thêm vào Màn hình chính**.

**Giới hạn của PWA:** mèo chỉ sống **trong app**; hẹn giờ không chạy khi tắt màn hình/ẩn app; thông báo không đáng tin cậy.

**Bản store thật (làm sau):**
- Bọc PWA bằng **Capacitor** (cùng một code cho Android + iOS), cần Android Studio (+ JDK) để build `.aab`.
- Android: viết thêm module native Kotlin dùng quyền `SYSTEM_ALERT_WINDOW` để mèo nổi **trên mọi app**; Google Play phí một lần 25 USD.
- iOS: phải có Mac hoặc dịch vụ build cloud (Codemagic, EAS); Apple Developer 99 USD/năm. iOS **không cho vẽ đè lên app khác**; chỉ làm được thông báo, Live Activity, widget, và chặn app qua Screen Time (cần xin quyền Apple). Apple dễ từ chối app chỉ là "website bọc lại", nên cần tính năng native (thông báo, widget).

## 3. Bản quyền tài nguyên
Xem [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Âm thanh đều là CC0. Giới hạn còn lại là video MiniMax H3: không phân phối ở Mỹ, EU, Anh, Hàn Quốc nếu chưa xin phép. Giới hạn này áp dụng cho **mọi bản**, gồm cả web, Windows và Android.
