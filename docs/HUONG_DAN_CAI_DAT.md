# Cài đặt thanh toán toàn bộ tiền phòng qua SePay

Bản này thêm máy chủ Netlify Functions. Không chỉ thay `booking.js` hoặc kéo riêng thư mục `website` lên Netlify như bản tĩnh trước.

## Cập nhật nút Gửi thử webhook

Chép tệp `netlify/functions/sepay-webhook.mjs` của ZIP mới vào cùng vị trí trong dự án đang deploy. Tại thư mục có `netlify.toml`, chạy `npx netlify-cli deploy --prod`, đợi hoàn tất rồi bấm **Gửi thử** trong SePay. Payload thử `id: 0` với chữ ký HMAC hợp lệ trả HTTP `200` và `{"success":true}`. Nhật ký Function có dòng `MonMen SePay webhook: test_received`. Phần này kiểm tra kết nối và chữ ký. Việc nhận tiền và tạo lịch cần đối chiếu bằng một đơn giao dịch thật.

## Chuyển sang BIDV và thanh toán 100% tiền phòng

Thông tin người nhận trong ảnh QR bạn cung cấp là BIDV, số nhận `<SO_TAI_KHOAN_NHAN>`, tên `<TEN_CHU_TAI_KHOAN>`. Website tạo QR riêng theo tổng tiền và mã đơn. Ví dụ tổng 689.000 ₫ thì số tiền thanh toán trước là 689.000 ₫.

1. Đăng nhập tài khoản SePay mới, kiểm tra số VA `<SO_TAI_KHOAN_NHAN>` đã liên kết đúng tài khoản BIDV người nhận. Tại Webhooks, tạo webhook cho **Tiền vào**, chọn đúng BIDV và VA này, định dạng JSON, xác thực HMAC-SHA256. URL là `https://TEN-MIEN-WEB/.netlify/functions/sepay-webhook`.
2. Trong Apps Script → Project Settings → Script Properties, nhập các giá trị ở bảng dưới. Bản này lưu ngân hàng và số nhận trong từng đơn ngay khi tạo.

| Script Property | Giá trị |
| --- | --- |
| `MONMEN_BANK_CODE` | `BIDV` |
| `MONMEN_BANK_ACCOUNT` | `<SO_TAI_KHOAN_NHAN>` |
| `MONMEN_BANK_NAME` | `<TEN_CHU_TAI_KHOAN>` |

3. Trong Netlify → Environment variables, đặt `SEPAY_WEBHOOK_SECRET` bằng Secret Key HMAC của webhook trong tài khoản SePay mới. `MONMEN_BACKEND_SECRET` phải khớp với giá trị cùng tên trong Apps Script. `MONMEN_APPS_SCRIPT_URL` là URL Web App đang dùng với Calendar MonMen.
4. Cập nhật nội dung `MonMenCalendar.gs` từ thư mục `google-apps-script` của ZIP này vào đúng dự án. Vào **Triển khai → Quản lý hoạt động triển khai**, sửa Web App hiện tại, chọn **Phiên bản mới**. Mở `/exec` để kiểm tra `version` là `full-payment-2026-11-18`.
5. Từ thư mục giải nén có `netlify.toml`, chạy `npx netlify-cli link` để chọn site, rồi `npx netlify-cli deploy --prod` để cập nhật website chính và Functions. Khi thử nháp, dùng URL nháp cùng endpoint Functions của phiên bản đó trong webhook.
6. Tạo đơn mới và kiểm tra QR đúng BIDV, số nhận, tổng tiền và mã đơn. Khi thanh toán đủ trước hạn, website xác nhận và ghi lịch. Nếu chỉ nhận một phần, QR cập nhật phần còn thiếu. Nếu SePay gửi lại cùng giao dịch, chỉ ghi nhận một lần.

Các đơn được tạo trước khi chuyển đổi tiếp tục dùng ngân hàng, số nhận và mức thanh toán đã lưu trong đơn. Giao dịch tới SePay cũ cần được tài khoản cũ gửi bằng webhook đã cấu hình tương ứng để đi vào hệ thống. Khi thay Secret Key của endpoint, những lần gọi ký bằng khóa cũ sẽ không qua xác thực.

### Đối soát VA BIDV

SePay có thể gửi số tài khoản ngân hàng trong `accountNumber`, còn VA nhận tiền trong `subAccount`. Bản này đọc cả hai trường và xác nhận đúng VA BIDV của đơn. Các giao dịch sai ngân hàng hoặc sai VA được lưu để đối soát.

Tài liệu cấu hình chính thức có tại [SePay Webhooks](https://docs.sepay.vn/tich-hop-webhooks.html), [cấu trúc webhook và VA](https://developer.sepay.vn/vi/sepay-webhooks/tich-hop-webhook) và [QR động](https://docs.sepay.vn/tao-qr-code-vietqr-dong.html).

### Calendar của <email-quan-tri>

Đăng nhập tài khoản đang quản lý dự án Apps Script và kiểm tra tài khoản thực thi Web App. Có hai cách dùng các lịch thuộc `<email-quan-tri>`.

- Nếu Web App chạy dưới `<email-quan-tri>`, tài khoản này cần đọc/ghi được các lịch phòng, Sheet đơn và thư mục Drive dùng bởi dự án. Tạo hoặc cập nhật Web App với **Thực thi với tư cách tôi**.
- Nếu Web App chạy dưới tài khoản quản lý cũ, chia sẻ từng lịch phòng từ `<email-quan-tri>` cho tài khoản thực thi với quyền thay đổi sự kiện.

Trong Script Properties, mỗi `MONMEN_CALENDAR_<mã phòng>` phải là ID lịch của đúng phòng tại tài khoản mới. Email chủ tài khoản và ID lịch phòng là hai cấu hình khác nhau. Xem ID tại **Google Calendar → Cài đặt lịch → Tích hợp lịch → ID lịch**. Đối chiếu các ID theo bảng.

| Phòng | Script Property |
| --- | --- |
| 201 Clause | `MONMEN_CALENDAR_clause` |
| 301 Vinyl | `MONMEN_CALENDAR_vinyl` |
| 401 Midori | `MONMEN_CALENDAR_cau-giay-401` |
| 402 Sherry | `MONMEN_CALENDAR_cau-giay-402` |
| 501 Bourbon | `MONMEN_CALENDAR_cau-giay-501` |
| 502 Spritez | `MONMEN_CALENDAR_cau-giay-502` |
| 601 Arcade | `MONMEN_CALENDAR_cau-giay-601` |
| 701 Sunset | `MONMEN_CALENDAR_cau-giay-701` |
| 403 HoiAn | `MONMEN_CALENDAR_hoan-kiem-403` |

Chạy `monmenCheckCalendars` để kiểm tra tài khoản thực thi và khả năng đọc từng lịch. Sau triển khai, tạo một đơn thử nhận cọc để kiểm tra quyền tạo sự kiện trên đúng lịch. Khi chuyển toàn bộ Apps Script sang tài khoản mới, kiểm tra thêm quyền mở Sheet, Drive, tác vụ định kỳ và hàm email.

### Lọc phòng và chọn ngày giờ

Trang chủ có bộ lọc ngày nhận, giờ nhận, ngày trả, giờ trả và số khách. Kết quả hiển thị phòng còn trống cùng tổng tiền và cọc. Nút **Đặt khung giờ này** chuyển lựa chọn sang trang booking.

Trong form, chọn phòng và tháng để lấy lịch. Chỉ ngày có khung nhận phòng phù hợp xuất hiện trong danh sách. Giờ và phút không còn chỗ được khóa, ngày và giờ trả chỉ nằm trong cùng khoảng trống với giờ nhận.

Theo quy tắc bạn yêu cầu, ngày có đơn bắt đầu nhận khách từ sau đơn đầu tiên và 30 phút dọn. Ví dụ có đơn 10–12 giờ thì giờ nhận sớm nhất là 12 giờ 30. Khoảng giữa hai đơn yêu cầu tối thiểu 3 giờ, Arcade và HoiAn có combo từ 4 giờ. Máy chủ kiểm tra lại khi tạo đơn và khi ghi nhận đủ cọc.

### Giá ngày 18/11/2026

- Bảng giá và công thức được triển khai theo hai phần quy tắc bạn cung cấp. Bản mã này chưa truy cập trực tiếp hàm `fn_tinh_tien` trong database.
- Mặc định 2 khách. Cuối tuần gồm thứ Sáu, thứ Bảy và Chủ nhật theo giờ Việt Nam. Combo dùng thứ của giờ vào. Qua đêm và ngày đêm dùng thứ của từng đêm/ngày.
- Máy so sánh các combo giờ, bốn khung qua đêm và ngày đêm rồi chọn tổng thấp nhất. Nếu bằng nhau, ưu tiên số giờ bao phủ lớn hơn. Giờ lẻ làm tròn lên 1 tiếng. Combo 8 giờ dùng khi nhận và trả cùng ngày.
- Qua đêm thử 21–09, 22–10, 23–11, 00–12. Khung 00–12 được tính là đêm bắt đầu từ tối ngày trước. Các khoảng ngoài khung được cộng thời lượng rồi tính tròn lên từng giờ, mỗi giờ tính tiền dùng giá của ngày bắt đầu giờ đó.
- Ngày đêm tính theo khối 24 giờ từ lúc vào. Giảm 5% từ 3 khối, 10% từ 5 khối và 15% từ 7 khối. Phụ thu khách cộng trước khi giảm và tổng làm tròn lên nghìn đồng. Thanh toán trước bằng 100% tổng cuối cùng.
- Các combo là mức mua trọn gói. Máy có thể chọn gói dài hơn thời gian thực ở khi gói đó rẻ hơn combo ngắn cộng giờ lẻ. Thời gian đặt và sự kiện Calendar vẫn theo đúng giờ nhận/trả khách chọn.
- Nhóm 3–6 người ở Arcade dùng bảng nhóm, người thứ 7 trở đi thêm 100.000 ₫ mỗi người. Các phòng khác từ người thứ 3 thêm 100.000 ₫ mỗi người mỗi đơn.
- Ưu đãi đêm bắt đầu tối thứ Hai là 399.000 ₫ cho tối đa 2 khách, dùng khi rẻ hơn niêm yết. Combo trưa, giảm khách quen và lần đầu ở mức tắt/0%.
- Hai ví dụ đối chiếu là Vinyl 22 giờ 23/11 đến 10 giờ 24/11 = 399.000 ₫, Sunset 13 giờ đến 18 giờ 30 ngày 21/11, 4 người = 689.000 ₫ và thanh toán trước 689.000 ₫.

Công thức và bảng giá chung nằm ở `website/pricing.js`. Sau khi sửa, chạy `node scripts/sync-booking-core.mjs` để đồng bộ bản nhúng trong `MonMenCalendar.gs`, rồi `npm test` trước khi triển khai cả website và Apps Script. Bảng giá trong trang chi tiết phòng lấy từ cùng dữ liệu này.

## 1. Chuẩn bị

Bạn cần tài khoản ngân hàng nhận tiền, tài khoản SePay đã liên kết đúng ngân hàng và VA, quyền quản lý dự án Apps Script hiện tại và site Netlify.

Sao lưu mã đang chạy. Giải nén gói này; mở thư mục có `package.json`, `netlify.toml`, `website`, `netlify`, `server`.

Cài Node.js 22 trở lên. Trong Terminal chạy:

```sh
node scripts/generate-secrets.mjs
```

Lệnh tạo hai khóa khác nhau. Giữ kín chúng. Không điền vào `booking.js`, không đưa lên Git và không gửi mật khẩu ngân hàng hoặc OTP cho người khác.

## 2. Cập nhật Apps Script

1. Dùng đúng dự án Apps Script đã tạo lịch các phòng trước đây. Thay toàn bộ nội dung `MonMenCalendar.gs` bằng tệp cùng tên trong `google-apps-script/`.
2. Giữ `Mã.gs` chứa hàm `monmenSendExistingBookingEmail(e)` đang dùng. Nếu hàm email cũ còn tên `doPost(e)`, đổi riêng tên đó thành `monmenSendExistingBookingEmail(e)`. Cả dự án chỉ được có **một `doPost` và một `doGet`**, nằm trong tệp mới. Bộ ZIP không chứa mã email gốc của bạn; nếu thiếu hàm email, lịch và thanh toán vẫn hoạt động, cột dữ liệu đơn ghi `emailStatus: error` để chủ xử lý liên hệ qua Zalo.
3. Project Settings → Script Properties, thêm các giá trị sau. Không xóa các `MONMEN_CALENDAR_...` cũ.

| Script Property | Giá trị |
| --- | --- |
| `MONMEN_BACKEND_SECRET` | Khóa thứ nhất vừa tạo |
| `MONMEN_BANK_CODE` | `BIDV` cho người nhận mới, hoặc `MB` khi cấu hình ngân hàng MB |
| `MONMEN_BANK_ACCOUNT` | Số tài khoản hoặc số VA nhận tiền |
| `MONMEN_BANK_NAME` | Tên chủ tài khoản đúng như ứng dụng ngân hàng hiển thị |

4. Trong phần **Dịch vụ → dấu +**, thêm **Google Calendar API v3**. Nếu dự án dùng Google Cloud project riêng, bật Google Calendar API trong Cloud Console của project đó. Đặt múi giờ dự án `Asia/Ho_Chi_Minh`.
5. Chọn và chạy **`monmenSetupPayments`** trong trình soạn thảo, cấp quyền cho dự án của bạn. Hàm dùng lại lịch cũ, tạo Sheet `MonMen · Đơn cọc và giao dịch`, thư mục Drive `MonMen · Hồ sơ cọc riêng tư` và trigger `monmenProcessPayments` mỗi 5 phút. Nhật ký in đường dẫn Sheet ở lần tạo đầu; sau đó bạn có thể tìm theo tên trong Drive. Không chia sẻ công khai các tài liệu này.
6. Triển khai → Quản lý bản triển khai → sửa Web App hiện tại → **Phiên bản mới**. Chạy dưới tài khoản **Tôi**, quyền truy cập **Bất kỳ ai** để máy chủ Netlify gọi được. Ứng dụng vẫn tự xác thực yêu cầu bằng khóa bí mật.
7. Lấy URL `/exec` của bản triển khai. Mở URL sẽ trả `{"service":"MonMen","version":"full-payment-2026-11-18"}`.
8. Nếu trước đây có các Web App deployment khác còn chạy mã giữ lịch cũ, lưu trữ/archived các deployment cũ không dùng. Nếu để đường dẫn cũ còn hoạt động, người khác có thể tiếp tục gọi chức năng giữ lịch không cần cọc của phiên bản cũ.

Không xóa lịch đặt cũ tự động. Các sự kiện cũ có mô tả đúng định dạng của bản trước được nhận biết để tránh cộng hai lần thời gian dọn. Chủ homestay tự kiểm tra và xóa các đơn thử trước khi vận hành.

## 3. Cấu hình máy chủ Netlify

Trong **Project configuration → Environment variables**, thêm biến cho phạm vi **Functions** và ngữ cảnh triển khai sử dụng:

| Biến môi trường | Giá trị |
| --- | --- |
| `MONMEN_APPS_SCRIPT_URL` | URL Web App ở bước 2, kết thúc bằng `/exec` |
| `MONMEN_BACKEND_SECRET` | Chính xác khóa cùng tên trong Script Properties |
| `SEPAY_WEBHOOK_SECRET` | Khóa thứ hai, sẽ cấu hình cùng giá trị trong webhook SePay |

Mỗi lần đổi biến môi trường, triển khai lại Functions. Không thêm tiền tố công khai như `VITE_` cho những khóa này.

Để chạy trên máy, sao chép `.env.example` thành `.env` và điền ba giá trị trên. Tệp `.env` chỉ dành cho máy của bạn.

Trong Terminal tại thư mục gói:

```sh
npm test
npx netlify-cli login
npx netlify-cli link
npx netlify-cli dev
```

Lệnh `link` phải chọn đúng site. Mở địa chỉ local do `netlify dev` in ra, rồi mở `/booking.html`. Chạy qua `file://` hoặc máy chủ tĩnh đơn thuần sẽ không có API cọc.

Muốn xem bản nháp được triển khai với Functions:

```sh
npx netlify-cli deploy
```

Kiểm tra log cho thấy cả `monmen` và `sepay-webhook` đã được triển khai. `netlify.toml` đã chỉ định publish directory là `website` và functions directory là `netlify/functions`.

Sau khi kiểm thử đúng site và cấu hình thật, xuất bản:

```sh
npx netlify-cli deploy --prod
```

Nếu bạn dùng Git để deploy, đưa **toàn bộ gói mã nguồn** vào repo, trừ `.env`, `.netlify`, `node_modules`. Giữ `netlify.toml` ở thư mục gốc repo, không đặt base directory thành `website`.

## 4. Liên kết ngân hàng và tạo webhook SePay

1. Trên trang quản trị SePay mới, liên kết đúng ngân hàng của người nhận. Đối chiếu số VA đang nhận tiền với `MONMEN_BANK_ACCOUNT`.
2. Tích hợp → Webhooks → Thêm webhook.
3. Loại sự kiện **Tiền vào**, chọn đúng tài khoản ngân hàng và VA nhận tiền; Content-Type **application/json**.
4. URL nhận:

```text
https://TEN-MIEN-CUA-BAN/.netlify/functions/sepay-webhook
```

Thay tên miền bằng tên miền Netlify hoặc tên miền riêng của site đã triển khai Functions. Không dùng URL Apps Script làm webhook.

5. Chọn xác thực **HMAC-SHA256**. Đặt Secret Key đúng bằng `SEPAY_WEBHOOK_SECRET` đã lưu ở Netlify. Nếu SePay cấp khóa thay vì cho nhập, sao chép khóa được cấp sang biến Netlify rồi deploy lại.
6. Bật tự động gửi lại khi lỗi. Để nhận và đối chiếu cả các khoản khách gõ sai nội dung, không bật bộ lọc bỏ qua giao dịch thiếu mã. Server tự tìm duy nhất một mã dạng `MM` + 20 ký tự hex trong nội dung chuyển khoản; không phụ thuộc trường `code` được SePay tách sẵn.
7. Chưa dùng chế độ giả lập trên backend đang phục vụ khách thật. Một webhook mô phỏng được ký bằng khóa thật cũng là dữ liệu tin cậy đối với máy chủ. Cần tách **site test + Apps Script test + khóa webhook test** khi dùng sandbox.

Khi chuyển tiền thật, website xác nhận dựa trên dữ liệu SePay gửi. Bấm “Kiểm tra thanh toán”, ảnh chụp biên lai hoặc lời nhắn “đã chuyển” không tự đánh dấu đã cọc.

## 5. Vận hành

- Sheet `Orders` có mã đơn, trạng thái, tiền nhận, phòng, thời gian, liên hệ khách và JSON chi tiết. Không sửa/xóa dòng trực tiếp vì mã xử lý dựa vào sổ này.
- Sheet `Transactions` lưu từng ID giao dịch, mã đơn nếu nhận ra và dữ liệu đối chiếu. Khoản sai mã/tài khoản hoặc không khớp không tự tạo lịch.
- `waiting` là chưa nhận cọc, `partial` là nhận thiếu, `confirming` là đã đủ cọc đang ghi Calendar, `confirmed` là đã có lịch, `review` là cần chủ xử lý, `cancelled` là đã hủy. Đơn `waiting` quá hạn được hiển thị “hết hạn” trên website.
- QR có hạn tối đa 15 phút. Khi đơn chờ, khách khác vẫn có thể đặt. Người đủ điều kiện được máy chủ xử lý trước sẽ có lịch. Đơn còn lại nhận tiền rồi nhưng hết chỗ sẽ chuyển `review`. Chủ liên hệ để đổi giờ hoặc hoàn tiền thủ công.
- Khoản thiếu được cộng dồn; phần đã nhận trước hạn cần đủ số tiền thanh toán của đơn để tự xác nhận. Khoản muộn, sai mã và đơn `review` cần đối chiếu với giao dịch thật trên ngân hàng nhận tiền.
- Webhook có thể chậm hoặc lỗi. SePay retry và trigger 5 phút giúp phục hồi các giao dịch **đã vào sổ**. Giao dịch chưa từng được SePay gửi thành công phải được gửi lại trong lịch sử webhook SePay. Đối chiếu ngân hàng định kỳ; không coi trang lỗi là khách chưa chuyển.
- Email chạy qua hàm email cũ ở trigger định kỳ sau khi nhận cọc, không gửi lúc tạo đơn chưa thanh toán. Lỗi email không hủy lịch đã trả tiền. `emailStatus: sending/error` cần chủ kiểm tra email đã gửi trước khi gửi bổ sung để tránh trùng.
- Ảnh CCCD được thu nhỏ trước khi gửi, giữ riêng tư để phục vụ email; trigger đưa tệp hồ sơ vào thùng rác sau 24 giờ. Thùng rác Drive và email đã gửi có vòng đời riêng, không phải xóa vĩnh viễn ngay. Chủ tự quản lý thời hạn lưu sổ liên hệ/giao dịch và hộp thư.

### Hủy đơn đã xác nhận

Đặt Script Property `MONMEN_CANCEL_ORDER` bằng mã đơn rồi chạy **`monmenCancelPaidOrder`** trong Apps Script. Hàm xóa sự kiện của đơn và đánh dấu hủy trong sổ. Khoản hoàn cọc do chủ xử lý riêng trên ngân hàng.

Không chỉ xóa sự kiện bằng tay trong Calendar, vì đơn `confirmed` trong Sheet vẫn chặn khung giờ. Không kéo giờ của sự kiện đã cọc bằng tay mà bỏ quên sổ đơn. Nếu cần đổi giờ ở bản này, chủ đối chiếu tiền, hủy đúng hàm rồi tạo lịch thay thế sau khi kiểm tra lịch và khoảng dọn.

### Đổi trạng thái cơ sở

`website/site-config.js` điều khiển hiển thị. `MONMEN_CLOSED_BRANCHES` trong Apps Script chặn đặt ở máy chủ. Khi mở lại một cơ sở, cập nhật cả hai nơi, chạy `monmenSetupCalendars` nếu cần tạo lịch mới và triển khai lại cả hai phần.

## Nguồn tài liệu tích hợp

- https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc
- https://developer.sepay.vn/vi/sepay-webhooks/tich-hop-webhook
- https://developer.sepay.vn/vi/sepay-webhooks/tao-webhook
- https://developer.sepay.vn/vi/sepay-webhooks/tao-qr-va-form-thanh-toan
- https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
- https://developers.google.com/apps-script/guides/services/advanced
- https://docs.netlify.com/build/functions/configuration/

Chi phí thực tế phụ thuộc gói SePay, hạn mức ngân hàng, Netlify và Google tại lúc sử dụng. Tạo QR không đồng nghĩa dịch vụ báo tiền vào miễn phí không giới hạn.
