# Nội dung điền vào Chrome Web Store

## Trước khi bấm gửi duyệt
1. Đưa `PRIVACY.md` lên nhánh `main` của GitHub để link chính sách mở được.
2. Mở bằng tay hai trang BigSoundBank trong `THIRD_PARTY_NOTICES.md`, xác nhận vẫn ghi CC0.
3. **Distribution → Regions:** chọn từng vùng và **bỏ chọn** các nước sau, vì giấy phép MiniMax H3 (điều V.4) không cho phân phối video đầu ra ở đó:
   - United States, United Kingdom, South Korea
   - EU: Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Ireland, Italy, Latvia, Lithuania, Luxembourg, Malta, Netherlands, Poland, Portugal, Romania, Slovakia, Slovenia, Spain, Sweden

   Muốn mở các nước này: xin phép MiniMax (api@minimax.io hoặc https://platform.minimax.io/h3-license), hoặc làm lại clip bằng model có giấy phép dùng được toàn cầu.
4. Tải lên `dist/kitten-pomodoro-extension.zip`.

## Thông tin chung
- **Category:** Well-being (hoặc Productivity > Workflow & Planning nếu không thấy)
- **Language:** English (mặc định), thêm Vietnamese
- **Privacy policy URL:** https://github.com/DanielQH07/Kitten-Pomodoro/blob/main/PRIVACY.md
- **Support URL:** https://github.com/DanielQH07/Kitten-Pomodoro/issues
- **Ảnh (có sẵn trên máy trong `docs/store/`, không đưa lên git):** ảnh chụp 1280×800 `en-1` tới `en-5` và `vi-1` tới `vi-5`, ảnh nhỏ `en-promo-440x280.png` / `vi-promo-440x280.png`. Icon 128×128 lấy ở `extension/icons/icon128.png`. Tải bộ `en-` cho tiếng Anh, bộ `vi-` cho tiếng Việt.

> Không liệt kê tên các mạng xã hội trong mô tả: Store từng từ chối vì "nhồi từ khóa" (Yellow Argon).

## Description (English)
```
Scrolling for too long? A fluffy white cat walks onto the page and stays until your break is over.

The difference: you can actually play with this cat.

PLAY DURING YOUR BREAK
• Pet its head and hear it purr
• Wave a feather wand and watch it chase and pounce
• Drop a fish treat and it comes over to eat
• Pick it up and put it somewhere else
• Earn friendship points and level up

YOU SET THE RULES
• Choose when the cat arrives and how long it stays
• Comes ready for popular social media sites, and you can add any other site
• Need the page back? Click the timer at the top to shoo the cat
• Stubborn cat mode: play with the cat 5 times before it leaves early
• Videos pause while the cat is visiting
• Change the volume or turn the music off

PRIVATE
• No account, no ads, no tracking
• Everything stays on your computer

The cat videos are AI-generated with MiniMax H3. Music and sound credits are inside the extension.
```

## Mô tả (Tiếng Việt)
```
Lướt mạng quá lâu? Một chú mèo trắng lông dài sẽ bước lên trang và ở lại tới hết giờ nghỉ.

Điểm khác biệt: bạn chơi được với mèo.

CHƠI TRONG GIỜ NGHỈ
• Xoa đầu để mèo gừ gừ
• Vẫy cần câu lông vũ cho mèo đuổi và vồ
• Thả bánh cá, mèo tự đi tới ăn
• Nhấc mèo lên, đặt sang chỗ khác
• Tích điểm thân thiết và lên cấp

BẠN ĐẶT LUẬT
• Chọn khi nào mèo tới và ở lại bao lâu
• Có sẵn các mạng xã hội phổ biến, thêm trang khác tùy ý
• Cần dùng trang gấp? Bấm đồng hồ ở trên cùng để đuổi mèo
• Chế độ mèo khó đuổi: chơi với mèo 5 lần mèo mới chịu về sớm
• Video tự dừng khi mèo ghé chơi
• Chỉnh âm lượng hoặc tắt nhạc

RIÊNG TƯ
• Không tài khoản, không quảng cáo, không theo dõi
• Mọi dữ liệu nằm trên máy bạn

Video mèo do AI tạo bằng MiniMax H3. Nguồn nhạc và âm thanh có trong extension.
```

## Privacy practices
**Single purpose:** Reminds you to take a break from distracting websites by showing an interactive cat on the page after a time you choose.

| Permission | Justification |
|---|---|
| storage | Saves the user's settings, today's time on the chosen sites, and the break end time, on the device only. |
| activeTab | Shows the cat on the current tab when the user clicks "Call the cat now". |
| scripting | Injects the bundled content.js into the current tab for "Call the cat now", and registers it on extra sites the user has allowed. |
| Host access (content script on the listed social sites) | Counts active time on these sites and displays the cat overlay when the limit is reached. |
| Optional host permissions | Requested one site at a time, only when the user adds their own site. |
| Remote code | No. All code, video and audio are in the package. |

**Data usage:** xử lý "Web history" chỉ trên máy (tên trang và số giây trong ngày). Nếu form hỏi dữ liệu nào được *thu thập*, hãy đọc kỹ định nghĩa ở form: extension không gửi gì ra khỏi máy. Khi phân vân, chọn **Web history** là cách khai an toàn, khớp với chính sách. Tick cả ba cam kết ở cuối.
