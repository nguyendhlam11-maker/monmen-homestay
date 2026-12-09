# Kiểm thử trước khi đưa cho khách

## Kết quả kiểm thử mã nguồn

Chạy `npm test` tại thư mục gốc, dùng Node.js 22 trở lên.

Kết quả kiểm thử mã nguồn: **61/61 bài đạt**.

Bộ test mô phỏng giao dịch, Sheet, Drive, Calendar, API và thao tác DOM. Không có giao dịch ngân hàng thật, không gửi email thật, không gọi Google Calendar thật. Môi trường soạn mã chưa chạy được Chromium nên chưa kiểm tra giao diện trực quan trên trình duyệt thật. Cần kiểm tra bổ sung trên máy tính và điện thoại theo phần dưới.

Các nhóm đã kiểm tra:

- Tạo đơn chờ không tạo sự kiện và không chiếm phòng.
- Giá theo phòng, thời lượng, ngày nhận phòng và số khách ở Arcade. Server tính lại giá khi tạo đơn, đối soát theo mức cọc đã lưu và tiếp tục xử lý các đơn cũ ở mức 100.000 ₫.
- Tối thiểu 120 phút, bước 5 phút, ngày hợp lệ, từ chối cơ sở ẩn ở máy chủ.
- Cọc đủ ghi đúng giờ ở; 30 phút dọn được tính ẩn, kể cả qua nửa đêm.
- Chống trùng đơn khi gửi lại; chống cộng tiền và ghi lịch lặp khi webhook retry.
- Hai đơn trả tiền cùng khung giờ, chuyển thiếu, chuyển dư, chuyển muộn, chuyển sai tài khoản/ngân hàng/chiều tiền.
- Google đã tạo sự kiện nhưng mất phản hồi; lỗi Calendar trước khi tạo; một lịch thủ công xuất hiện trước lần retry.
- Chữ ký giả, nội dung bị sửa, chữ ký quá hạn; không cho trình duyệt gọi API đánh dấu thanh toán.
- Token xem đơn không hợp lệ; chỉ lưu mã đơn và token vào sessionStorage, không lưu CCCD hoặc liên hệ vào đó.
- Form giữ nguyên màn, có QR và nút Zalo độc lập; mã QR hết hạn bị ẩn; sao chép nội dung sau thao tác bất đồng bộ.
- Email gửi sau cọc, không gửi lặp tự động khi lỗi; tệp CCCD đưa vào thùng rác sau 24 giờ.
- Hủy đơn giải phóng cả Calendar và trạng thái giữ phòng trong sổ.

## Kiểm tra đổi ngân hàng và thanh toán 100%

- Cấu hình BIDV và VA theo hướng dẫn, tạo một đơn có tổng tiền 689.000 ₫. QR phải có đúng ngân hàng, VA, mã đơn và số tiền 689.000 ₫.
- Trong môi trường test, gửi 344.500 ₫. Đơn chờ phần còn lại, QR 344.500 ₫ và chưa có sự kiện. Gửi thêm 344.500 ₫ bằng ID giao dịch mới, đơn được xác nhận.
- Giao dịch BIDV có số VA trong `subAccount` phải được khớp. Sai VA, sai ngân hàng và tiền ra không xác nhận đơn.
- Phát lại cùng giao dịch giữ tổng tiền và số sự kiện bằng kết quả lần đầu.
- Đơn MB cũ vẫn dùng thông tin và mức tiền cũ đã ghi trong JSON đơn.

## Các phép thử cho bản 18/11/2026

| Thao tác | Kết quả |
| --- | --- |
| Trang chủ chọn một khoảng trống rồi tìm phòng | Chỉ phòng phù hợp xuất hiện, có tổng tiền và cọc, bộ lọc cơ sở/hạng vẫn áp dụng |
| Bấm Đặt khung giờ này | Đúng phòng, ngày, giờ và số khách chuyển sang booking |
| Calendar có đơn 10–12 | Giờ nhận từ 12 giờ 30, phút 00–25 của giờ 12 bị khóa |
| Calendar có thêm đơn 18–20 | Giữa hai đơn chỉ nhận lượt ít nhất 3 giờ, trả chậm nhất 17 giờ 30 |
| Phòng hết khung trong ngày | Ngày đó bị loại khỏi danh sách ngày nhận |
| Chọn một giờ nhận, xem giờ trả | Chỉ các giờ trong cùng khoảng trống xuất hiện, không vượt qua một lịch đã đặt |
| Vinyl 22 giờ thứ Hai 23/11 đến 10 giờ thứ Ba | Tổng và thanh toán trước đều là 399.000 ₫ |
| Sunset thứ Bảy 21/11 từ 13 giờ đến 18 giờ 30, 4 khách | Tổng và thanh toán trước đều là 689.000 ₫ |
| Arcade thứ Tư combo 4 giờ, 6 người / 7 người | Tổng 499.000 ₫ / 599.000 ₫ |
| Phòng nhận thêm lịch trong khi khách đang chọn | Yêu cầu tạo đơn hoặc ghi nhận đủ cọc kiểm tra lại lịch và trả kết quả xử lý phù hợp |
| Chạy monmenCheckCalendars | Đọc được đủ 9 lịch, kiểm tra tài khoản thực thi phù hợp với quyền ở <email-quan-tri> |

## 1. Kiểm tra giao diện trên máy của bạn

Dùng `netlify dev` hoặc một site test đã triển khai Functions. Chọn một ngày tương lai ở giờ Việt Nam.

| Thao tác | Kết quả phải thấy |
| --- | --- |
| Mở booking, chọn cơ sở | Chỉ 3 cơ sở đang mở, tổng 10 phòng |
| Mở danh sách phút | 00, 05, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55 |
| Đặt 08:00–09:55 | Báo chưa đủ 2 tiếng |
| Chọn Clause 08:00–10:00 vào ngày thứ Hai đến thứ Năm | Tổng và thanh toán trước 279.000 ₫, sau thanh toán còn lại 0 ₫ |
| Chọn Clause 08:00–10:30 vào ngày thứ Hai đến thứ Năm | Tổng và thanh toán trước 349.000 ₫ |
| Gửi yêu cầu sau khi xem giá | QR đúng với khoản cọc đã báo; chưa có sự kiện Calendar |
| Xem QR và số tài khoản | Đúng BIDV, số VA và tên người nhận khi quét trên app ngân hàng |
| Bấm gửi yêu cầu | Vẫn ở booking, không tự chuyển qua Zalo |
| Bấm sao chép rồi Gửi tin nhắn Zalo | Mở Zalo ở lần bấm riêng; nội dung có mã đơn, phòng và giờ |
| Tải lại cùng tab | Khôi phục trạng thái đơn; không lưu ảnh CCCD trong bộ nhớ trình duyệt |
| Bấm Đổi thông tin khi chưa chuyển cọc | Hủy mã chưa thanh toán, mở lại form; mã đã hủy không còn QR |
| Dùng điện thoại chiều rộng khoảng 360 px | QR và các nút vừa màn hình, không tràn ngang |

Không dùng ảnh CCCD thật để kiểm thử; dùng hai ảnh mẫu không chứa thông tin cá nhân.

## 2. Kiểm thử webhook trong môi trường test riêng

Tạo Apps Script test riêng để không dùng Calendar/Sheet thật, site Netlify test riêng, và khóa SePay test riêng. Dùng chế độ test của SePay nếu tài khoản hỗ trợ. Không gửi payload tiền giả có chữ ký vào hệ thống đang phục vụ khách.

Dùng đơn Clause 2 giờ ngày trong tuần có mức thanh toán 279.000 ₫ để chạy bảng bên dưới. Chọn đúng mã đơn và tài khoản ở môi trường test.

| Giao dịch test | Kết quả |
| --- | --- |
| 279.000 ₫, đúng mã/tài khoản, trong hạn | `confirmed`, một sự kiện đúng giờ |
| Gửi lại cùng ID giao dịch | Một sự kiện, tiền nhận 279.000 ₫ |
| 40.000 ₫ | `partial`, QR còn 239.000 ₫ |
| Thêm 239.000 ₫ với ID mới, trước hạn | `confirmed` |
| 299.000 ₫ | Xác nhận một lần, hiển thị dư 20.000 ₫ |
| Thiếu hoặc sai mã | Có dòng Transactions, chưa có lịch cho đơn |
| Chuyển sau hạn | `review`, không tự ghi lịch |
| Hai đơn cùng phòng/cùng giờ đều chuyển đủ cọc | Một `confirmed`, một `review`; chủ xử lý khoản còn lại |
| Chữ ký sai | HTTP 401, không ghi giao dịch/lịch |
| Google tạm lỗi khi ghi lịch | Webhook báo lỗi để retry; tiền đã lưu không mất; lịch được phục hồi khi kết nối trở lại |

Đơn nhận cọc 08:00–10:00 phải hiện 08:00–10:00 trên Calendar. Đặt tiếp 10:25–12:25 bị chặn, 10:30–12:30 được nhận. Theo quy tắc mở giờ từ sau đơn đầu tiên trong ngày, giờ nhận trước đơn 08:00 bị khóa.

## 3. Kiểm thử thật trước khi mở cho khách

Sau khi test riêng đạt, cấu hình khóa Live và liên kết BIDV/VA nhận tiền thật. Tạo một đơn trên website thật vào khung giờ trống tương lai mà bạn có thể dùng để thử.

Chủ tài khoản tự thực hiện một khoản cọc theo đúng số tiền và mã QR của đơn. Trước khi chuyển, kiểm tra người nhận và số tài khoản trên app ngân hàng. Sau đó đối chiếu:

1. Ngân hàng thực sự nhận đúng số tiền cọc của đơn.
2. SePay có giao dịch tương ứng, webhook trả HTTP 200 với `{"success":true}`.
3. Sheet có một giao dịch và đơn `confirmed`.
4. Calendar có đúng một lịch; website hiện đã xác nhận.
5. Email qua hàm cũ tới đúng người nhận dự kiến sau lượt trigger; Zalo mở bằng nút riêng.

Sau thử nghiệm, hủy đơn bằng `monmenCancelPaidOrder` theo hướng dẫn cài đặt. Chủ tự xử lý lại khoản tiền thử nếu cần. Không xóa dòng Transactions để làm lại phép thử; tạo mã đơn mới cho lần tiếp theo.

## Xử lý khi kết quả chưa đúng

- Nếu `/exec` hiện phiên bản khác `full-payment-2026-11-18`, kiểm tra deployment Apps Script đang được Netlify gọi.
- API website trả 404: Functions chưa được deploy hoặc đang dùng máy chủ tĩnh.
- API trả 503: kiểm tra biến môi trường, quyền Web App, Script Properties, trigger và hạn mức Google. Không kết luận khách chưa chuyển tiền.
- Webhook trả 401: xem dòng `MonMen SePay webhook:` trong log Function `sepay-webhook` của đúng bản deploy. `missing_timestamp` và `missing_signature` báo thiếu header tương ứng. `invalid_timestamp` hoặc `timestamp_outside_window` báo sai định dạng hoặc lệch quá 5 phút. `signature_mismatch` báo chữ ký không khớp với dữ liệu và khóa của bản deploy. Log chỉ ghi tên lỗi.
- Nếu SePay chỉ hiện mã HTTP, mở Netlify → Cloud compute → Functions của bản vừa thử. Hoặc chạy `npx netlify-cli logs --function sepay-webhook --url <DRAFT_DEPLOY_URL> --since 10m` với URL gốc của bản nháp. Nếu chưa có lần gọi Function, kiểm tra URL webhook và quyền truy cập bản nháp.
- SePay Gửi thử có thể dùng mã giao dịch mẫu `id: 0`. Bản cập nhật trả HTTP `200` và `{"success":true}` khi chữ ký hợp lệ, ghi log `MonMen SePay webhook: test_received` và kết thúc phép thử trước bước gọi Apps Script. Kết quả này kiểm tra kết nối và chữ ký. Để kiểm tra nhận tiền và ghi Calendar, dùng một đơn có giao dịch thật theo phần trên. Các lỗi dữ liệu khác trả `400` kèm `invalid_json` hoặc `invalid_transaction` trong response và log.
- Nếu giao dịch thật không có mã đơn bị webhook báo `503`, tìm `TX` cộng ID giao dịch trong tab `Transactions`. Bản Apps Script cập nhật ghi khoản này để đối soát rồi kết thúc, bỏ qua bước tìm đơn bằng mã trống. Sau khi cập nhật phiên bản trên deployment hiện tại, dùng nút **Gọi lại** của giao dịch trong SePay. Kỳ vọng HTTP `200`, một dòng duy nhất trong `Transactions` và không có lịch mới.
- Đã có Transactions nhưng chưa có Calendar: xem trạng thái `review` hoặc `confirming`, chạy `monmenProcessPayments`, kiểm tra quyền Calendar API. Có thể gửi lại webhook trong SePay; ID trùng không cộng tiền lần nữa.
- Nếu đơn còn `confirming`, tìm dòng `MonMen Calendar:` trong nhật ký Apps Script của lần chạy `monmenProcessPayments` hoặc `doPost`. Dòng này cho biết lần đọc (`get`) hay tạo (`post`) lịch gặp lỗi, cùng mã HTTP và lý do Google trả về nếu có. Nếu được hỏi quyền khi chạy hàm trong trình chỉnh sửa, cấp quyền bằng tài khoản quản lý Calendar. Phát lại giao dịch đã có sau khi xử lý lỗi.
- Ngân hàng đã nhận tiền nhưng chưa có Transactions: kiểm tra liên kết ngân hàng, bộ lọc webhook, log giao dịch và yêu cầu gửi lại trên SePay.
- Chỉ email lỗi: kiểm tra hàm `monmenSendExistingBookingEmail`, hạn mức email và địa chỉ nhận trong mã cũ; lịch đã cọc không bị hủy vì email lỗi.
