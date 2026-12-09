# MonMen — Thanh toán 100% tiền phòng qua SePay / BIDV

Bản mã nguồn sẵn để cấu hình và kiểm thử triển khai. Chưa được kết nối với tài khoản ngân hàng hoặc website thật của bạn.

Người nhận BIDV theo ảnh là `<SO_TAI_KHOAN_NHAN>`, tên `<TEN_CHU_TAI_KHOAN>`. Cấu hình thông tin này trong Script Properties và dùng khóa HMAC từ webhook của tài khoản SePay mới.

Mở **HUONG_DAN_CAI_DAT.md** và làm lần lượt. Kiểm tra theo **KIEM_THU.md** trước khi cho khách dùng.

## Đã có trong bản này

- Giữ 10 phòng ở 3 cơ sở đang mở (Hoàn Kiếm có 303 Bali và 403 HoiAn), ẩn Nguyễn Bỉnh Khiêm.
- Trang chủ lọc phòng còn trống theo thời gian và số khách. Form lấy ngày/giờ từ lịch từng phòng. Bước phút 5 phút, tối thiểu 3 giờ khi ở giữa hai đơn, Arcade và HoiAn có combo từ 4 giờ.
- Calendar hiển thị đúng thời gian ở; máy chủ tự chừa 30 phút dọn phòng ở cả hai phía khi kiểm tra lịch liền kề.
- So sánh giá combo, qua đêm và ngày đêm theo quy tắc 18/11/2026, tính phụ thu khách, ưu đãi và giảm dài ngày. Chọn phòng và giờ nhận/trả để xem tiền phòng và số tiền thanh toán trước bằng 100% tổng tiền. Bấm gửi yêu cầu để nhận QR đúng tổng tiền của đơn cùng mã chuyển khoản và nội dung Zalo.
- Khi chờ cọc, phòng chưa bị giữ. QR có hạn 15 phút hoặc đến giờ nhận phòng nếu sớm hơn.
- Chỉ máy chủ xác thực thông báo SePay mới được ghi nhận tiền. Kiểm tra tiền vào, ngân hàng của đơn, tài khoản hoặc VA nhận, mã đơn, số tiền và lịch trống trước khi ghi Calendar.
- Chuyển thiếu được cộng dồn bằng những ID giao dịch khác nhau. Gửi lại cùng giao dịch không tăng tiền hoặc tạo thêm lịch. Chuyển dư được hiển thị để đối chiếu.
- Tiền đến muộn hoặc phòng đã hết chỗ chuyển sang cần xử lý. Chủ homestay chủ động đổi giờ/hoàn tiền; phần mềm không tự chuyển tiền hoàn.
- Giới hạn tạo đơn theo IP và số điện thoại; dữ liệu CCCD nằm trong hồ sơ Drive riêng tư, đưa vào thùng rác sau 24 giờ. Thông tin liên hệ và nhật ký đối chiếu vẫn còn trong Sheet riêng của chủ.

Tài khoản Calendar đang dùng là `<email-quan-tri>`. Mở hướng dẫn cài đặt để đối chiếu ID và quyền của từng lịch.

## Thư mục

- `website/` — giao diện và ảnh phòng.
- `netlify/functions/` — API website và webhook SePay.
- `server/` — xác thực chữ ký và kết nối Apps Script.
- `google-apps-script/MonMenCalendar.gs` — lịch, đơn cọc, sổ giao dịch, tác vụ gửi email.
- `tests/` — kiểm thử tự động bằng dịch vụ mô phỏng, không chuyển tiền và không ghi Calendar thật.

Dùng Node.js 22 trở lên. Chạy `npm test` tại thư mục chứa `package.json`. Không có thư viện npm phụ thuộc cho phần máy chủ.

Đây là phương án cho website nhỏ dùng Apps Script + Sheets. Hạn mức Netlify, Google và gói SePay vẫn áp dụng. Không có cam kết chống mọi hình thức tấn công hoặc miễn phí không giới hạn. Nếu lượng đơn lớn, nên chuyển sổ đơn sang cơ sở dữ liệu có giao dịch và hàng đợi.
