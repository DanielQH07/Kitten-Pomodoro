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
- **Ảnh bản 3.0.0 (trên máy, trong `docs/store/3.0.0/`, không đưa lên git):** chụp extension chạy thật trên trang web thật, 1280×800, PNG 24 bit không trong suốt. Tải bộ `en-` cho tiếng Anh, bộ `vi-` cho tiếng Việt, đúng thứ tự:
  1. `1-cursor-eaten` mèo ăn con trỏ
  2. `2-naps-on-your-page` mèo ngủ trên trang làm việc
  3. `3-back-to-work` quay lại làm việc thì được trả con trỏ
  4. `4-break-time` chơi cần câu lông vũ giờ nghỉ
  5. `5-meet-kiki` mở khóa Kiki

  Ảnh nhỏ: `en-promo-440x280.png` / `vi-promo-440x280.png`. Icon 128×128: `extension/icons/icon128.png`. Bộ ảnh cũ ở `docs/store/` là của bản 2.x, đừng dùng lại.

> Không liệt kê tên các mạng xã hội trong mô tả: Store từng từ chối vì "nhồi từ khóa" (Yellow Argon).

## Description (English)
```
Start a focus session and a real-looking cat falls asleep on your page. Open a site that distracts you and she eats your mouse cursor. Go back to work and you get it back.

NEW IN 3.0
• A focus timer with a cat that naps on your page while you work
• Your cursor drops to the floor and gets eaten when you open a distracting site
• Move your mouse over her and she purrs. Pick her up and toss her anywhere
• A friendship bar that fills with real focus time, fireworks when you level up, and a second cat to unlock

HOW IT WORKS
1. Choose your minutes (25 of focus and 5 of break to begin with) and press start
2. Open a distracting site during the session: she warns you once, then your cursor is gone and the page is covered
3. Go back to work and your cursor comes back
Really need that page? Take a 5 minute pass, two per session. You can also pause or stop at any time.

ON YOUR BREAK
• Scroll freely, or play with the cat
• Pet her, rub her belly, wave a feather wand or drop a fish treat
• Finished sessions raise your friendship level. Scrolling during a session fades the bar, playing restores it
• Five hours of finished sessions unlock Kiki the tabby

YOU SET THE RULES
• Popular social media sites are ready to use, and you can add any other site
• Outside focus sessions the cat can also visit after you scroll for a while. You can turn this off
• Change the volume or turn the music off

ABOUT PERMISSIONS
• The cat only appears on the listed sites until you allow more
• Showing the sleeping cat on every page is optional. Chrome asks you first, and you can take it back at any time
• The extension does not read what is on your pages

PRIVATE
• No account, no ads, no tracking
• Everything stays on your computer

The cat videos are AI-generated with MiniMax H3. Music and sound credits are inside the extension. Screenshots show Blender open movies, a Wikipedia article (CC BY-SA) and a web text editor. Kitten Playbreak is not affiliated with the sites shown.
```

## Mô tả (Tiếng Việt)
```
Bấm bắt đầu tập trung là một chú mèo nằm ngủ ngay trên trang của bạn. Mở trang gây xao nhãng thì mèo ăn luôn con trỏ chuột. Quay lại làm việc là được trả lại.

CÓ GÌ MỚI Ở BẢN 3.0
• Đồng hồ tập trung, có mèo ngủ trên trang lúc bạn làm việc
• Mở trang gây xao nhãng là con trỏ rơi xuống sàn rồi bị mèo ăn mất
• Rê chuột trên mèo là mèo gừ gừ. Nắm mèo lên thảy đi đâu cũng được
• Thanh thân thiết đầy dần theo giờ tập trung thật, lên cấp thì bắn pháo hoa, có thêm bé mèo thứ hai để mở khóa

CÁCH DÙNG
1. Chọn số phút (sẵn 25 phút tập trung, 5 phút nghỉ) rồi bấm bắt đầu
2. Đang tập trung mà mở trang gây xao nhãng: mèo cảnh cáo một lần, sau đó con trỏ biến mất và trang bị che
3. Quay lại làm việc là con trỏ trở về
Cần trang đó thật? Xin 5 phút, mỗi phiên hai lần. Tạm dừng hoặc dừng lúc nào cũng được.

GIỜ NGHỈ
• Lướt mạng thoải mái hoặc chơi với mèo
• Xoa đầu, xoa bụng, vẫy cần câu lông vũ, thả bánh cá
• Xong phiên là tăng độ thân thiết. Lướt mạng trong phiên làm thanh bị mờ, chơi với mèo để hồng lại
• Tập trung đủ 5 giờ để mở khóa Kiki, một bé mèo vằn

BẠN ĐẶT LUẬT
• Có sẵn các mạng xã hội phổ biến, thêm trang khác tùy ý
• Ngoài phiên tập trung, mèo có thể ghé nhắc khi bạn lướt lâu. Tắt được
• Chỉnh âm lượng hoặc tắt nhạc

VỀ QUYỀN TRUY CẬP
• Mèo chỉ hiện ở các trang trong danh sách cho tới khi bạn cho phép thêm
• Cho mèo ngủ trên mọi trang là tùy chọn. Chrome sẽ hỏi trước, bạn gỡ lại lúc nào cũng được
• Extension không đọc nội dung trang

RIÊNG TƯ
• Không tài khoản, không quảng cáo, không theo dõi
• Mọi dữ liệu nằm trên máy bạn

Video mèo do AI tạo bằng MiniMax H3. Nguồn nhạc và âm thanh có trong extension. Ảnh chụp có phim mở của Blender, một bài Wikipedia (CC BY-SA) và một trang soạn văn bản. Kitten Playbreak không liên kết với các trang này.
```

## Privacy practices
**Single purpose:** A focus timer with a cat that keeps you off distracting websites: she sleeps on your page while you work, covers the sites you chose and hides the cursor there if you open them during a session, and plays with you on the break.

| Permission | Justification |
|---|---|
| storage | Saves the user's settings, today's time on the chosen sites, and the break end time, on the device only. |
| activeTab | Shows the cat on the current tab when the user clicks "Play with the cat now". |
| alarms | Ends the focus session on time and updates the minutes shown on the extension icon. |
| scripting | Injects the bundled content.js into the current tab for "Play with the cat now", and registers it on extra sites the user has allowed. |
| Host access (content script on the listed social sites) | Detects that one of these sites was opened during a focus session and shows the cat overlay on it. Outside a session, counts active time and shows the cat when the limit is reached. |
| Optional host permissions | Never requested at install. Requested only on a user action: one site at a time when the user adds their own site, or all sites when the user turns on "Nap on my pages while I work". The sleeping cat must appear on whichever page the user is working on, and those pages cannot be known in advance, so a narrower pattern does not work. The script only draws the cat; page content is never read. |
| Remote code | No. All code, video and audio are in the package. |

**Data usage:** xử lý "Web history" chỉ trên máy (tên trang và số giây trong ngày). Nếu form hỏi dữ liệu nào được *thu thập*, hãy đọc kỹ định nghĩa ở form: extension không gửi gì ra khỏi máy. Khi phân vân, chọn **Web history** là cách khai an toàn, khớp với chính sách. Tick cả ba cam kết ở cuối.
