# Our World

App máy tính chứa nhiều mini app cá nhân. Mở app là tới màn chào để chọn app; mọi mini app dùng chung cửa sổ, chế độ overlay, menu bar, phím tắt và tự cập nhật.

| Mini app | Mô tả |
|---|---|
| Dịch giọng nói | Nghe → chép lời bằng Whisper trên máy → phụ đề tiếng Việt và gợi ý câu đáp bằng Claude Code CLI |
| Tìm việc | Tìm job mới mỗi ngày, so CV với JD, theo dõi đơn nộp, ôn phỏng vấn, ghi lại kết quả |
| Nghe nhạc | Thư viện nhạc trên máy và link, playlist, nghe nền; điều khiển ngay trên thanh trên. Tìm nhạc qua Audius (từ khoá được gửi tới Audius); link YouTube mở trên trình duyệt |
| Nhân vật | Globe hoặc Clove chớp mắt, nói theo giọng bạn, vài biểu cảm; dùng thay webcam qua OBS Virtual Camera |
| Ôn Aptis | Tiếng Anh từ bảng chữ cái đến B2: bài thực hành, giáo trình VOA, 3000 từ, ôn mỗi ngày, nói chuyện với Globe, luyện đề Aptis |
| Vườn cây | Game trồng cây trong nhà: săn hạt hiếm, vòng quay, điểm danh, dự báo thời tiết |

## Bảo mật

- **File chọn hay kéo vào** (CV, nhạc, ghi âm) được kiểm trước khi dùng: chương trình, script đổi đuôi, PDF có mã tự chạy, Word có macro bị chặn. Đây không phải phần mềm diệt virus.
- **Trước khi cập nhật**, thanh cập nhật liệt kê thay đổi có thể gây hại (thư viện mới, lệnh chạy khi cài, code chạy chương trình ngoài, địa chỉ mạng mới) để bạn đọc rồi mới bấm.
- **Phòng chat**: thiết bị mới chỉ vào được bằng link hoặc mã QR của chủ phòng. Đường truyền không mã hoá, không dùng thì tắt.
- **Email việc làm**: chỉ đọc thư Gmail xác nhận đúng trang gửi.
- **Bản cài** không cho chương trình khác chạy nhờ (Electron fuses, không cổng gỡ lỗi).

## Cài đặt (macOS 14.2+)

Cần: Node 22+, Homebrew, Claude Code CLI đã đăng nhập (`claude auth login`). Không cần Docker; dữ liệu nằm trong SQLite.

```bash
npm run setup        # whisper.cpp, ffmpeg, model (~500 MB), thư viện, cơ sở dữ liệu
npm run install-app  # đóng gói, cài vào /Applications và mở
```

Sau lần đầu có thể bấm đúp `install-and-open.command`, hoặc mở **Our World** như mọi app khác. Khi mã nguồn trong thư mục này thay đổi, app hiện **"Có bản cập nhật mới"**.

`npm run dev` dùng khi phát triển. Âm thanh hệ thống thường không ghi được ở chế độ này vì macOS gắn quyền cho Terminal/IDE.

## Cách dùng

- **Cửa sổ thường** (mặc định): như mọi app. Mỗi lần mở app là cỡ 850×700 ở giữa màn hình.
- **Overlay** (bật bằng nút ở góc phải trên): khung nhỏ luôn nổi. App nhớ chế độ đã chọn.
- **Ẩn app** (ở cả hai chế độ) thì còn lại icon núp ở mép màn hình: rê chuột để nhô ra, bấm để mở, kéo để dời.
- Nút logo ở góc trái trên ("Về nhà") đưa về màn chọn app, tách riêng khỏi menu của từng app ở giữa. Về đó thì việc đang chạy (ví dụ ghi âm) vẫn tiếp tục.
- **Bố cục** (Cài đặt chung): lưới 3 cột, kéo mini app để đổi thứ tự, app tự dồn lại không chừa ô trống; thêm thư mục rồi kéo app vào (app chỉ nằm ở một nơi, mặc định là "Tất cả"). Màn chào hiện đúng bố cục này.
- **Khoá app** (ổ khoá của từng app trong Cài đặt chung): một mật khẩu chung (từ 6 ký tự), tắt app là khoá lại; mỗi app chọn thời gian tự khoá khi không dùng (vừa rời app, 1–30 phút, 1 giờ, 24 giờ, không tự khoá); đang thao tác, xem video hay app đang chạy việc thì không khoá. Phiên từ 5 phút trở xuống bị khoá khi máy ngủ hoặc khoá màn hình. Quên mật khẩu thì đặt lại sau khi macOS xác minh chủ máy. **Khoá Our World** (dòng đầu trong Cài đặt chung) dùng cùng mật khẩu, khoá cả app khi mở, khi máy ngủ hoặc khoá màn hình và sau phiên đã chọn; lúc đang khoá, thông báo giấu nội dung. Đây là khoá cửa vào: dữ liệu trên đĩa không được mã hoá.
- Mini app chỉ khởi động khi được mở lần đầu; phím tắt của nó có hiệu lực từ lúc đó. Riêng việc nhắc học của Ôn Aptis chạy từ lúc mở app.

| Phím | Tác dụng |
|---|---|
| Ctrl+Shift+T | Hiện / ẩn app |
| Esc | Quay lại / ẩn overlay |
| Ctrl+Shift+Space | Dịch giọng nói: bắt đầu / dừng ghi |
| Ctrl+Shift+Return | Dịch giọng nói: gửi ngay phần đã nghe |

### Dịch giọng nói

- Nội dung nghe được (micro, âm thanh máy, file) hiện bên trái kèm tiếng Việt; gợi ý trả lời ở bên phải.
- Lần đầu ghi, cấp quyền **Microphone** và **Screen & System Audio Recording**, rồi mở lại app.
- Nút Tự động: đang ghi mà ngừng nói đủ số giây đã chọn thì gợi ý luôn.
- Bôi đen chữ trong tin nhắn để giải nghĩa bằng Claude hoặc tra Từ điển macOS.

### Tìm việc

Một đường đi từ tìm việc tới kết quả.

- **Tiêu chí**: lần đầu khai vị trí muốn tìm, kỹ năng, nơi làm, lương tối thiểu, từ không muốn thấy. Bấm **Lưu và tìm job**.
- **Danh sách**: mọi job đã tìm được đều được lưu, mỗi lần cập nhật chỉ thêm job mới. Card xanh là đúng vị trí và kỹ năng, vàng là đúng một phần; bấm ⭐ để lưu ý. Lọc theo Hợp với bạn, Đã Star, nguồn, hoặc gõ chữ. Job ngoài nơi làm đã chọn hay có từ không muốn thấy được ẩn (bấm để xem lại). Bấm card xem nguồn, link gốc, JD.
- **Nguồn**: **VietnamWorks, TopDev, Remotive** app tự tìm. **ITviec, TopCV, LinkedIn** lấy từ email việc làm trong Gmail (nút **Kết nối Gmail**, làm theo 3 bước; đăng nhập Google với quyền chỉ đọc, lấy thư 30 ngày gần nhất); muốn lấy thêm thì mở trang trong cửa sổ riêng của app để lướt, app không tự bấm hay tự tải trang. Tự cập nhật mỗi ngày một lần từ 8h sáng khi app đang chạy, mở app muộn thì tìm bù. Mỗi card ghi ngày lấy job về và cách đây mấy ngày.
- **Phân tích**: upload nhiều CV (PDF, DOCX, MD, TXT; không đọc được file scan), tick chọn CV cần so, bấm con mắt để xem bằng Quick Look. Bấm **So với CV** ở một job, hoặc dán nội dung JD hay link tin tuyển dụng. Kết quả: điều cần lưu ý và trọng tâm, đánh giá kiểu HR khó tính, so sánh CV, từng yêu cầu JD, cách nói khéo, chủ đề cần ôn.
- **Ứng tuyển**: job đang cân nhắc, đã nộp, phỏng vấn, thành công, trượt; mỗi job có nhật ký riêng để ghi bài học.
- **Ôn tập**: mở hoặc tạo một chủ đề là soạn luôn câu hỏi Junior, Middle, Senior, kèm đáp án và cách nói. Xóa, star, tự thêm câu (bỏ trống đáp án thì AI viết).
- **Ghi chép**: feedback sau phỏng vấn và nhật ký ứng tuyển; được tính đến khi phân tích và soạn câu hỏi.

### Nhân vật

- Chọn nhân vật: **Globe** (linh vật của app) hoặc **Clove** (đóng thế khi stream game). Mỗi nhân vật nhớ riêng độ nhạy, các mốc cảm xúc, nền và cỡ; micro dùng chung.
- **Thả nhân vật ra màn hình** mở một cửa sổ 16:9 không viền. Trong OBS: thêm "macOS Screen Capture" → Window Capture → cửa sổ "Avatar" → Fit to screen → **Start Virtual Camera**; app gọi video chọn "OBS Virtual Camera" (hướng dẫn đầy đủ ngay trong tool).
- 8 biểu cảm. Chọn tay (⌃⌥1…8) hoặc **tự đổi theo ngưỡng**: tối đa 6 mốc âm lượng, mỗi mốc chọn biểu cảm và chuyển động; chỉnh thời gian giữ mặt và trạng thái khi im lặng lâu. ⌃⌥0 bật tắt tự đổi.
- Nền: trong suốt (chỉ còn Globe trên màn hình) hoặc các màu; mỗi mục cài đặt thu gọn được.
- **Xem thử** diễn lần lượt theo đúng các mốc đang cài, có giọng đọc của macOS.
- Phím tắt chỉ có hiệu lực khi cửa sổ nhân vật đang mở. Micro chỉ dùng để đo độ to, không ghi lại.
- Đổi ảnh gốc `resources/icons/source.png` thì chạy `npm run avatar` để tách lại lớp (toạ độ khuôn mặt nằm trong `scripts/make-avatar.swift`).

### Ôn Aptis

- **Học** (màn đầu): hai việc mỗi ngày, việc nên làm tiếp được tô đậm: **Ôn tập** và **Học bài mới**. Xong hai việc là đủ; muốn thêm thì bấm **Bài mới hôm nay**.
- **Học bài mới** (khoảng 15–30 phút): **học từng bước trước, bài tập ở cuối buổi**. Mỗi chương nhỏ được cắt thành các thẻ ngắn (`shared/guide.ts`): mục tiêu → ý cần biết → xem bảng và nghe → ví dụ → mẫu câu đổi từ → **thử ngay** (tự nói to rồi xem câu mẫu, ví dụ đánh vần tên mình; đề ở `shared/content/tries.ts`) → ghi nhớ lại; thẻ nào cũng có dòng “👉 việc của bạn” nói rõ phải làm gì và không có câu chấm điểm. Thứ tự: học chương 1 → học 10 từ mới → học chương 2 → Globe báo → **bài tập cuối buổi** (luyện nhanh từng chương, bài tập 10 từ, trộn lại). **Học xong nội dung nào là tick “đã học” và đưa vào sổ ôn ngay** (Globe báo ở màn “Đã học”), không đợi tới bài tập. Có nút **Dừng học** ở mọi lúc: nội dung đã học giữ tick, nội dung đang dở được lưu tới bước nào (`steps` trong tiến độ), phần chưa học thành nội dung đầu tiên của lần học kế tiếp (cùng ngày hoặc hôm sau). Có thể làm bài tập riêng cho phần đã học rồi nghỉ. **Từ vựng**: tab Lộ trình có mục “Từ vựng” (`WordBook.tsx`) cho biết đã học bao nhiêu trên tổng số từ (thông dụng và học thuật riêng), liệt kê từ đã học và chưa học. Hết kho thì mỗi ngày 10 từ bất kỳ (từ cũ, từ học thuật…), vẫn tính là xong phần từ của ngày.
- **Lộ trình**: sổ học, không phải chỗ học chính. Mục **Đã học** liệt kê bài đã học theo ngày; mục **Toàn bộ bài** là 30 chủ đề, 128 chương đi từ chữ cái, số, ngày tháng, địa chỉ, ghép câu, trường học, mô tả người và cảnh, chỉ đường, part 1 lên tới B2. Mỗi chủ đề và chương có cờ **Chưa học / Đang học / Đã học**; bấm vào chương để xem lại toàn bộ nội dung, nút tự học nằm ở cuối. Bài mỗi ngày là chương chưa học đầu tiên theo thứ tự trong `shared/content/path.ts`, nên tự học chương phía sau không làm lệch bài.
- **Tự học một chương** (mở từ Lộ trình hoặc Kho học): các bước học có hướng dẫn như trên → **luyện từ, luyện câu, bài tập** (mỗi thẻ hỏi nhiều lượt, khó dần; đúng tự sang câu, sai hỏi lại cuối lượt; ví dụ trong bài quay lại thành bài điền) → câu mới do Claude soạn tương tự → nói, viết. Làm xong phần nào lưu phần đó; đủ các phần thì chương tự thành **Đã học** (bỏ đánh dấu được). Chương làm đúng dưới 60% được gợi ý làm lại. Bài VOA vẫn học theo video và lời thoại.
- **Cô Globe hơi bựa**: lúc ôn tập hay học bài mới, đúng thì khen và cổ vũ, sai thì cà khịa nhẹ rồi động viên (lời thoại trong `shared/teacher.ts`).
- **Ôn tập với cô Globe** (khoảng 15–30 phút, 46–90 câu theo 5 cấp độ khó): Globe dặn dò (bài đã học, bài được chọn hôm nay, số câu), đếm 3-2-1, mỗi câu 30 giây, hết giờ có gợi ý và thêm 10 giây; nhận xét xong tự sang câu, câu sai hỏi lại cuối buổi. Chia thành vòng ngắn (trắc nghiệm có ghép cặp, nghe, viết, nói) và nghỉ vài giây giữa các vòng. Globe nói tiếng Việt (giọng Linh của macOS) kèm biểu cảm của tool Nhân vật.
- Đề ôn chọn theo lịch lặp lại (1, 2, 4, 7, 15, 30 ngày) và chỗ hay sai; **từ vựng đã học ngày nào cũng được kiểm**; một phần là hỏi lại cùng thẻ theo cách khác. Toàn câu kiểu quiz và trò chơi: trắc nghiệm, nghe chọn nghĩa, điền chỗ trống, xếp câu, **điền chữ còn thiếu** (b _ n _ n _), **xếp chữ cái thành từ**, ghép từ với nghĩa. Claude soạn thêm câu mới và gợi ý mỗi ngày; không có Claude thì ôn bằng đề dựng trên máy.
- **Kho học**: sáu ngăn để tự chọn: Cơ bản nhất (chữ cái, đánh vần, đọc số, giờ, ngày, địa chỉ, màu, đại từ, giới từ…, luyện nghe số và đánh vần), Giao tiếp, Ngữ pháp, Từ vựng (3000 từ, chủ đề, họ từ), Giáo trình VOA Let's Learn English – Level 1 (52 bài có video, audio, lời thoại; nằm ngoài lộ trình), Viết & mẹo thi.
- **Globe**: trò chuyện tiếng Anh bằng giọng nói hoặc gõ, có sửa lỗi. Nhắc học lúc 12:30 và 20:30 nếu hôm đó chưa học (app phải đang chạy, đóng cửa sổ vẫn tính là đang chạy).
- **Luyện thi**: chỉ có đề: Core 50 câu/25 phút, Reading, Listening (giọng đọc của macOS), Writing và Speaking có AI chấm; nút **Đề mới** nhờ AI soạn thêm.
- **Tiến độ**: đúng theo kỹ năng, thử sức xếp cấp, lịch điểm danh, chỗ hay sai. Cài đặt chỉ có **Xoá dữ liệu học**.
- Luyện nói dùng Whisper trên máy (model `ggml-small.bin`, cài bằng `npm run setup`). Chấm nói dựa trên lời chép lại nên **không chấm được phát âm**; điểm AI chỉ để tham khảo.
- Cần mạng cho audio/video VOA và cho Claude (đề ôn mới, chấm bài, trò chuyện, soạn đề; nội dung bài viết và lời đã chép được gửi đi). Bản ghi âm chỉ nằm trong bộ nhớ.
- Đề tự soạn hoặc AI soạn theo định dạng Aptis General (không phải đề thật). Nguồn và giấy phép dữ liệu: `src/tools/aptis/shared/data/SOURCES.md`; sinh lại bằng `scripts/aptis-data.py`.
- Dùng lại hình nhân vật của app Nhân vật và bộ chép lời Whisper của app Dịch giọng nói.

### Vườn cây

Cả game nằm trên một màn: một căn phòng có cây ở giữa, cửa sổ nhìn ra trời đổi theo buổi và thời tiết thật. Giờ, nhiệt kế, ví và các icon nhỏ nằm ở góc, bấm vào mở cửa sổ nhỏ; chấm đỏ nghĩa là có quà đang chờ.

- **Nuôi cây:** lần đầu được tặng một cây Common. Cây lớn theo giờ thật. Tưới rút ngắn 1/10 thời gian (cách nhau 1/5), phân bón bớt nửa thời gian còn lại. Không có chuyện cây chết.
- **Hạt:** gieo lần lượt theo thứ tự trong túi, trùng loại cũ vẫn được; hết hạt thì nhặt một hạt Common miễn phí. Kiếm hạt qua vòng quay, điểm danh, thành tựu, quà lên cấp, túi hạt ở tiệm, hoặc thu hoạch (35% rơi thêm).
- **Độ hiếm:** tỉ lệ của mỗi bậc chia đều cho các món cùng bậc. Cây và chậu tới **Epic** kiếm được qua chơi thường ngày; **Legend và Mythic chỉ có ở vòng quay may mắn**.

| Bậc | Tỉ lệ hạt, chậu ngẫu nhiên | Thời gian lớn | Vàng | Kim cương | Kinh nghiệm |
|---|---|---|---|---|---|
| Common (trắng) | 45% | 10 phút | 20 | 1 | 10 |
| Uncommon (xanh lá) | 30% | 20 phút | 35 | 1 | 18 |
| Rare (xanh dương) | 18% | 45 phút | 60 | 2 | 35 |
| Epic (tím) | 7% | 90 phút | 100 | 3 | 60 |
| Legend (vàng) | chỉ vòng quay | 3 giờ | 180 | 5 | 110 |
| Mythic (đỏ) | chỉ vòng quay | 6 giờ | 300 | 8 | 200 |

Ba cột cuối là phần luôn nhận được khi thu hoạch.

- **Kinh nghiệm và kỹ năng:** cấp 1 lên 2 cần 40, mỗi cấp thêm 10, dừng ở 400. Mỗi cấp tự mở một kỹ năng theo vòng: tưới nhanh → may mắn → quà kim cương → tưới nhanh → học hỏi, lặp mãi. Kỹ năng kiểu tỉ lệ có trần (tưới nhanh −1% mỗi bậc, tối đa 30%; may mắn tối đa 20 bậc), đầy thì rút khỏi vòng; quà kim cương (+10) và học hỏi (+2 kinh nghiệm mỗi lần thu) không giới hạn. Lên cấp còn được quà: một hạt, cấp chia hết cho 5 được chậu Rare, chia hết cho 10 được chậu Epic.
- **Thành tựu (🏆):** việc nhỏ làm đi làm lại. Đủ số lần thì bấm Nhận, đếm lại vòng mới (làm dư được tính sang) và ghi thêm một lần hoàn thành. Mỗi lần nhận được vàng và một món ngẫu nhiên, nửa là hạt, nửa là chậu:

| Mức | Việc | Chắc chắn có | Bậc của món |
|---|---|---|---|
| Dễ | tưới 5 lần, bón 2 lần | 30 vàng | Common 70% · Uncommon 30% |
| Vừa | thu hoạch 3 cây, quay 5 lần | 80 vàng | Uncommon 60% · Rare 40% |
| Khó | tưới 40 lần, thu hoạch 15 cây, điểm danh 7 lần | 150 vàng, 5 kim cương | Rare 80% · Epic 20% |

- **Vòng quay:** cứ 4 giờ một lượt miễn phí, ngoài ra 100 vàng một lượt. Mười ô vẽ bằng nhau nhưng tỉ lệ khác nhau: 30 vàng 28% · hạt thường 20% · chậu thường 16,8% · 150 vàng 12% · phân bón 12% · 5 kim cương 9% · hạt Legend 1% · chậu Legend 1% · hạt Mythic 0,1% · chậu Mythic 0,1% ("thường" là Common tới Epic theo bảng trên). Mỗi bậc may mắn bớt tỉ lệ ô 30 vàng để chia cho 150 vàng, kim cương và các ô Legend, Mythic.
- **Thú cưng:** chó, mèo, thỏ, hamster, vẹt (18 con, mỗi con một tên) ở góc phòng; sáng chơi (bóng, vòng quay, xích đu), trưa ăn, chiều rửa mặt, tối ngủ, trời mưa thì ngắm mưa.
- **Điểm danh:** chu kỳ 28 ngày tính từ lần đầu, gồm bảng tuần (7 ô) và bảng tháng (28 ô), một lần bấm lấp cả hai. Ô lấp theo số lần điểm danh, không theo lịch; ngày lỡ phải **điểm danh bù** (50 vàng, sau khi đã điểm danh hôm nay). Ngày thường được vàng, hạt, chậu, phân bón; kim cương cùng hạt, chậu Rare và Epic ở các mốc 7 ngày.
- **Sổ sưu tầm:** hai ngăn. *Cây* (món chính): loại nào đã trồng và trồng bao nhiêu cây; 2 cây trùng đổi 1 hạt bậc trên (cao nhất là Epic), vẫn giữ lại 1 cây. *Chậu*: cấp, hiệu ứng và chậu đang dùng.
- **Hiệu ứng cây:** Common, Uncommon không có; Rare lấp lánh nhẹ, rồi Epic, Legend, Mythic lộng lẫy dần. Tưới hay bón xong, cây "vươn vai" và lấp lánh một chút.
- **Chậu:** 12 cái, mỗi bậc 2 cái. Từ Rare trở lên có hiệu ứng riêng (cả hình lẫn chỉ số), chỉ chậu đang dùng mới tính. Có lần đầu là cấp 1, lên cấp 2 cần thêm 2 cái, cấp 3 thêm 3 cái…; mỗi cấp thêm 0,1%.

| Chậu | Bậc | Hiệu ứng ở cấp 1 | Cách có |
|---|---|---|---|
| Đất nung, Bạc hà | Common | – | có sẵn / tiệm, quà |
| Sọc biển, Chấm bi dâu | Uncommon | – | tiệm, quà |
| Dưa hấu | Rare | +4% cơ hội rơi hạt | tiệm, quà |
| Thùng gỗ | Rare | +5% vàng | tiệm, quà |
| Nắng mai | Epic | +8% kinh nghiệm | quà, vòng quay |
| Đêm sao | Epic | chờ tưới ngắn hơn 7% | quà, vòng quay |
| Cầu vồng | Legend | +10% cơ hội rơi hạt | chỉ vòng quay |
| Hoàng gia | Legend | +12% vàng | chỉ vòng quay |
| Phượng hoàng | Mythic | +18% kinh nghiệm | chỉ vòng quay |
| Ngân hà | Mythic | 20% được gấp đôi kim cương | chỉ vòng quay |

- **Tiệm:** vàng và kim cương mua túi hạt, phân bón, và đồ cho phòng: chậu, giấy tường, sàn, đèn trần, thú cưng, đồ lớn ở góc; loại nào cũng có từ 10 món.
- **Thông báo:** ghé thăm cây buổi sáng (7–10 giờ) và chiều tối (18–21 giờ); điểm danh từ 12 giờ nếu hôm đó chưa điểm danh; tưới khi đất đã khô 10 phút (7–22 giờ, mỗi lần khô nhắc một lần). Bấm thông báo mở thẳng vườn. App phải đang chạy, và vườn đã được mở ít nhất một lần.
- **⚙️ Vườn của bạn:** ngày bắt đầu, đã làm vườn bao lâu, số cây đã trồng…; ở cuối là **Trồng lại vườn mới**, xoá toàn bộ dữ liệu vườn (giữ nơi xem thời tiết). Ngăn **Máy đang tốn** cho xem CPU, RAM của app (tính như Activity Monitor) và GPU cả máy theo bốn mức màu (xanh ổn, vàng hơi bất thường, cam gần ngưỡng, đỏ nên chú ý), cùng những thứ đang chạy trong vườn.
- **Thời tiết:** hiện tại, 24 giờ tới, hôm nay và ngày mai, từ [Open-Meteo](https://open-meteo.com) (không cần key, nhớ tạm 30 phút). Chọn trong 22 thành phố (mặc định TP. Hồ Chí Minh) hoặc **Vị trí hiện tại**.
- **Riêng tư:** Open-Meteo chỉ nhận toạ độ nơi đã chọn. Riêng khi chọn Vị trí hiện tại, app hỏi [ipwho.is](https://ipwho.is) vị trí ước đoán từ địa chỉ mạng (chỉ đúng cỡ thành phố, bật VPN thì sai).
- Con số để chỉnh ở `shared/catalog.ts`, `attendance.ts`, `wheel.ts`, `level.ts`, `pots.ts`, `achievements.ts`; giờ nhắc ở `main/reminder.ts`; luật chơi ở `shared/game.ts`; hình vẽ ở `renderer/art/`.

## Cấu trúc

```
src/
  core/                 khung app, không biết gì về tool cụ thể
    main/               cửa sổ, tab mép, phím tắt, cập nhật, SQLite, Claude CLI, nạp tool
    preload/  shared/
    renderer/           Dashboard, cài đặt chung, header, component dùng chung
  tools/
    main.ts  preload.ts  renderer.ts     danh sách đăng ký tool
    voice-assistant/
      info.ts           mã, tên, mô tả
      main/             phần chạy nền
      preload.ts        cầu IPC
      shared/           kiểu dữ liệu dùng chung
      renderer/         giao diện
prisma/schema/          base.prisma + mỗi tool một file
```

**Hoạt ảnh:** cả app đi chung một nhịp (`core/renderer/motion/`): 30 khung/giây khi đang bấm, 20 khi chỉ ngắm, 10 khi bạn sang app khác, dừng hẳn khi cửa sổ ẩn. Nhiều hạt thì vẽ trên canvas.

## Thêm tool mới

```bash
npm run new-tool -- <ma-tool> "<Tên>" "<Mô tả>"
```

Lệnh này tạo khung và đăng ký sẵn. Cách dùng những phần chung (thông báo, micro, danh sách, popup, hiệu ứng, lưu dữ liệu) ghi ở `.claude/skills/mini-app/`; `tests/conventions.test.ts` kiểm tra tự động vài quy ước. Làm tay thì theo các bước sau.

1. Tạo `src/tools/<ma-tool>/info.ts` xuất một `ToolInfo` (mã chỉ gồm chữ thường và gạch nối).
2. Phần nền `main/index.ts`: xuất `MainTool` có `activate(context)`, trả về `{ dispose() }`. `context` cho sẵn IPC, gửi sự kiện, báo trạng thái bận và phím tắt. Cần việc nhẹ chạy từ lúc mở app (nhắc giờ) thì thêm `background(context)`. Thêm vào `src/tools/main.ts`.
3. Nếu giao diện cần gọi phần nền: viết `preload.ts` (xem tool giọng nói), thêm vào `src/tools/preload.ts`.
4. Giao diện `renderer/index.ts`: xuất `RendererTool`; module của nó có `Screen` (đặt `<AppHeader>` trên cùng) và `start()`. Thêm vào `src/tools/renderer.ts`, tool sẽ tự hiện ở Dashboard.
5. Nếu cần lưu dữ liệu: tạo `prisma/schema/<ma-tool>.prisma` (tên model có tiền tố của tool) rồi chạy
   `DATABASE_URL="file:$PWD/out/dev.db" npx prisma migrate dev --name <ten>`.
   Cài đặt đơn giản thì dùng `SettingsStore`, không cần bảng mới.

CSS riêng của tool: thêm một dòng `@import` trong `src/core/renderer/styles/index.css`.

Mini app có danh sách (bài hát, cuộc trò chuyện…) thì dùng `ListPanel` và `ListItem` trong `src/core/renderer/components/ui/List.tsx`; nút xóa ở bất cứ đâu dùng `ui/Delete.tsx`. Icon riêng đưa vào `badges`; ghim, đổi tên, xóa đã có sẵn.

## Dữ liệu và riêng tư

Mọi thứ nằm ở `~/Library/Application Support/my-apps/` (`my-apps.db`, model). Audio được xử lý trên máy và không lưu lại. Văn bản gửi cho Claude (gồm cả CV, JD, ghi chép) đi qua dịch vụ Anthropic; Claude CLI chạy không có tool, MCP, plugin hay hook. Hãy báo cho người đối thoại khi bạn ghi âm họ, theo quy định nơi bạn ở.

## Icon

Icon app sinh từ `resources/icons/source.png` (PNG nền trong suốt, nên từ 1024×1024; icon app được lót khối trắng): `npm run icons`.

## Kiểm thử

```bash
npm run check                # kiểu (tsc) + ESLint + knip (file/export/thư viện thừa) + test; build/đóng gói/cài app tự chạy bước này trước
npm run lint:fix             # tự sửa lỗi lint sửa được
RUN_INTEGRATION=1 npm test   # chạy thật Whisper, VAD, ffmpeg, Claude (macOS)
```

Commit bị chặn nếu `check:fast` (kiểu, lint, đồ thừa) còn lỗi; hook nằm ở `.githooks/`, tự bật khi chạy `npm install`.
