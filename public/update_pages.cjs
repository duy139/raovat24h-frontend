const fs = require('fs');

const pages = [
  {
    file: 'lien-he.html',
    title: 'LIÊN HỆ',
    h1: 'THÔNG TIN LIÊN HỆ HỖ TRỢ KHÁCH HÀNG',
    menus: [
      { id: 'lh-tongdai', text: '1. Tổng đài CSKH' },
      { id: 'lh-email', text: '2. Hỗ trợ qua Email' },
      { id: 'lh-vanphong', text: '3. Văn phòng đại diện' }
    ],
    content: `
      <h2 id="lh-tongdai" class="anchor-section">1. Tổng đài Chăm sóc khách hàng (CSKH)</h2>
      <p>Quý khách có thể liên hệ trực tiếp đến tổng đài CSKH của RaoVat24H để được hỗ trợ nhanh nhất về các vấn đề đăng tin, thanh toán hoặc báo cáo vi phạm.</p>
      <ul>
        <li><span class="highlight">Hotline:</span> 1900 1234 (1.000đ/phút)</li>
        <li><span class="highlight">Thời gian hoạt động:</span> 08:00 - 22:00 (Từ Thứ 2 đến Chủ Nhật, bao gồm cả ngày lễ)</li>
      </ul>

      <h2 id="lh-email" class="anchor-section">2. Hỗ trợ qua Email</h2>
      <p>Đối với các vấn đề cần gửi kèm hình ảnh, tài liệu chứng minh (ví dụ: khiếu nại tài khoản, báo lỗi nạp tiền), Quý khách vui lòng gửi email về các địa chỉ sau:</p>
      <ul>
        <li><span class="highlight">Hỗ trợ chung:</span> support@raovat24h.vn</li>
        <li><span class="highlight">Bộ phận Pháp chế (Giải quyết tranh chấp/Bản quyền):</span> legal@raovat24h.vn</li>
        <li><span class="highlight">Hợp tác & Quảng cáo:</span> partner@raovat24h.vn</li>
      </ul>
      <p>Thời gian phản hồi dự kiến cho các email là trong vòng 24 - 48 giờ làm việc.</p>

      <h2 id="lh-vanphong" class="anchor-section">3. Văn phòng đại diện</h2>
      <p>Quý đối tác hoặc cơ quan chức năng cần làm việc trực tiếp, vui lòng liên hệ tại trụ sở văn phòng của chúng tôi:</p>
      <p><span class="highlight">Địa chỉ:</span> Tòa nhà RaoVat24H Tower, Khu vực Hóc Môn, Thành phố Hồ Chí Minh, Việt Nam.</p>
      <p>Vui lòng đặt lịch hẹn trước qua email để được đón tiếp chu đáo nhất.</p>
    `
  },
  {
    file: 'cau-hoi.html',
    title: 'FAQ',
    h1: 'CÂU HỎI THƯỜNG GẶP (FAQ)',
    menus: [
      { id: 'faq-dangtin', text: '1. Vấn đề đăng tin' },
      { id: 'faq-taikhoan', text: '2. Vấn đề tài khoản' },
      { id: 'faq-thanhtoan', text: '3. Vấn đề nạp tiền & VIP' }
    ],
    content: `
      <h2 id="faq-dangtin" class="anchor-section">1. Các câu hỏi về Đăng tin</h2>
      <h3>1.1 Tại sao tin đăng của tôi bị từ chối?</h3>
      <p>Tin của bạn có thể bị từ chối do một trong các lý do sau: Hình ảnh tải lên không hợp lệ (ảnh mờ, ảnh lấy từ mạng, ảnh chứa watermark của bên thứ 3), Tiêu đề hoặc mô tả chứa từ ngữ nhạy cảm, cấm kỵ, hoặc bạn đang đăng bán sản phẩm thuộc danh mục cấm giao dịch.</p>
      
      <h3>1.2 Làm sao để tin của tôi lên trang nhất?</h3>
      <p>Tin đăng mới sẽ tự động hiển thị ở đầu danh sách theo thời gian thực. Theo thời gian khi có nhiều tin mới hơn, tin của bạn sẽ bị đẩy xuống. Bạn có thể sử dụng dịch vụ "Đẩy tin" (trả phí) để đưa tin lên lại vị trí đầu tiên nhằm tăng hiệu quả tiếp cận người mua.</p>

      <h2 id="faq-taikhoan" class="anchor-section">2. Các câu hỏi về Tài khoản</h2>
      <h3>2.1 Làm sao để đổi số điện thoại đã đăng ký?</h3>
      <p>Hiện tại, để đảm bảo tính xác thực và an toàn giao dịch, hệ thống chưa hỗ trợ tự đổi số điện thoại. Mỗi số điện thoại đại diện cho một danh tính người bán. Nếu bạn mất số điện thoại, vui lòng liên hệ CSKH và cung cấp CMND/CCCD để được hỗ trợ.</p>

      <h3>2.2 Tại sao tài khoản của tôi bị khóa?</h3>
      <p>Tài khoản bị khóa thường do các hành vi vi phạm Quy chế hoạt động như: đăng tin rác (spam) liên tục, bị nhiều người dùng khác báo cáo lừa đảo, hoặc có dấu hiệu bán hàng giả/hàng cấm.</p>

      <h2 id="faq-thanhtoan" class="anchor-section">3. Các câu hỏi về Nạp tiền & Gói VIP</h2>
      <h3>3.1 Nạp tiền vào tài khoản mất bao lâu?</h3>
      <p>Các giao dịch thanh toán qua cổng VNPay/Momo/ZaloPay thường được xử lý tức thì. Số dư sẽ cập nhật ngay trong tài khoản của bạn sau khi giao dịch báo thành công.</p>
      <h3>3.2 Tôi có thể rút tiền thừa ra không?</h3>
      <p>Không. Số dư trên hệ thống (Đồng RaoVat) chỉ được sử dụng để thanh toán các dịch vụ trên Nền tảng và không có giá trị quy đổi ngược ra tiền mặt.</p>
    `
  },
  {
    file: 'huong-dan.html',
    title: 'HƯỚNG DẪN',
    h1: 'HƯỚNG DẪN ĐĂNG TIN VÀ QUẢN LÝ TIN ĐĂNG',
    menus: [
      { id: 'hd-buoc1', text: '1. Chuẩn bị thông tin' },
      { id: 'hd-buoc2', text: '2. Các bước thao tác' },
      { id: 'hd-meo', text: '3. Mẹo bán hàng nhanh' }
    ],
    content: `
      <h2 id="hd-buoc1" class="anchor-section">1. Chuẩn bị thông tin trước khi đăng</h2>
      <p>Để tin đăng được duyệt nhanh và thu hút người xem, bạn cần chuẩn bị:</p>
      <ul>
        <li><span class="highlight">Hình ảnh:</span> Chụp từ 3-6 bức ảnh rõ nét sản phẩm thực tế dưới nhiều góc độ.</li>
        <li><span class="highlight">Tiêu đề:</span> Ngắn gọn, súc tích, mô tả đúng trọng tâm sản phẩm (VD: "Bán iPhone 13 Pro Max 256GB màu Xanh, ngoại hình 99%").</li>
        <li><span class="highlight">Mô tả:</span> Điền đầy đủ tình trạng (mới/cũ), hạn bảo hành, nguồn gốc, các điểm cần lưu ý.</li>
      </ul>

      <h2 id="hd-buoc2" class="anchor-section">2. Thao tác đăng tin trên hệ thống</h2>
      <p>Thực hiện theo các bước sau:</p>
      <ol>
        <li>Đăng nhập vào tài khoản RaoVat24H.</li>
        <li>Bấm vào nút <strong>"Đăng tin"</strong> (Biểu tượng dấu + trên ứng dụng hoặc nút màu cam trên Web).</li>
        <li>Chọn chính xác <span class="highlight">Danh mục</span> sản phẩm bạn muốn bán (VD: Đồ điện tử > Điện thoại).</li>
        <li>Điền các thông tin đã chuẩn bị ở Bước 1 vào form.</li>
        <li>Kiểm tra lại vị trí giao dịch, số điện thoại liên hệ.</li>
        <li>Bấm <strong>"Đăng tin ngay"</strong>. Hệ thống sẽ tiếp nhận và kiểm duyệt trong vòng 5-15 phút.</li>
      </ol>

      <h2 id="hd-meo" class="anchor-section">3. Mẹo giúp bán hàng nhanh chóng</h2>
      <p>Để tăng tỷ lệ chốt đơn, bạn nên:</p>
      <ul>
        <li>Tham khảo giá các sản phẩm tương tự trên thị trường để đưa ra mức giá cạnh tranh.</li>
        <li>Điền thông tin mô tả trung thực; sự thành thật về các lỗi nhỏ của sản phẩm cũ sẽ giúp người mua tin tưởng bạn hơn.</li>
        <li>Thường xuyên kiểm tra tin nhắn nội bộ (Chat) để trả lời người mua kịp thời.</li>
      </ul>
    `
  },
  {
    file: 'quy-che.html',
    title: 'QUY CHẾ',
    h1: 'QUY CHẾ HOẠT ĐỘNG SÀN GIAO DỊCH TMĐT RAOVAT24H',
    menus: [
      { id: 'qc-nguyentac', text: '1. Nguyên tắc hoạt động' },
      { id: 'qc-quyenloi', text: '2. Quyền & Nghĩa vụ Ban Quản trị' },
      { id: 'qc-thanhvien', text: '3. Nghĩa vụ của Thành viên' }
    ],
    content: `
      <h2 id="qc-nguyentac" class="anchor-section">1. Nguyên tắc hoạt động chung</h2>
      <p>Sàn giao dịch TMĐT RaoVat24H (gọi tắt là Sàn) do Công ty Cổ phần Thương mại & Dịch vụ Trực tuyến thực hiện hoạt động và vận hành. Đối tượng phục vụ của Sàn là tất cả các thương nhân, tổ chức, cá nhân có nhu cầu mua bán, thanh lý hàng hóa hoặc quảng bá dịch vụ.</p>
      <p>Sản phẩm, hàng hóa, dịch vụ tham gia giao dịch trên Sàn phải đáp ứng đầy đủ các quy định của pháp luật có liên quan, không thuộc các trường hợp cấm kinh doanh, cấm quảng cáo theo quy định của pháp luật.</p>

      <h2 id="qc-quyenloi" class="anchor-section">2. Quyền và Nghĩa vụ của Ban quản trị</h2>
      <h3>2.1 Quyền của Ban quản trị</h3>
      <ul>
        <li>Tiến hành cung cấp các dịch vụ cho những thành viên tham gia sau khi đã hoàn thành các thủ tục và điều kiện bắt buộc mà Sàn nêu ra.</li>
        <li>Có quyền từ chối, tạm ngừng hoặc chấm dứt quyền sử dụng dịch vụ của thành viên trong trường hợp thành viên cung cấp thông tin thiếu chính xác, vi phạm pháp luật hoặc vi phạm quy chế hoạt động của Sàn.</li>
        <li>Giữ bản quyền sử dụng dịch vụ và các nội dung trên Sàn theo luật bản quyền.</li>
      </ul>
      <h3>2.2 Nghĩa vụ của Ban quản trị</h3>
      <ul>
        <li>Đăng ký thiết lập website cung cấp dịch vụ sàn giao dịch TMĐT theo quy định của pháp luật.</li>
        <li>Xây dựng và công bố công khai Quy chế hoạt động.</li>
        <li>Ngăn chặn và loại bỏ khỏi website những thông tin bán hàng hóa, dịch vụ thuộc danh mục hàng hóa, dịch vụ cấm kinh doanh, hàng giả, hàng nhái.</li>
      </ul>

      <h2 id="qc-thanhvien" class="anchor-section">3. Nghĩa vụ của Thành viên/Người dùng</h2>
      <p>Người dùng cam kết những thông tin cung cấp cho Sàn và thông tin về hàng hóa, dịch vụ đăng tải lên Sàn là chính xác và hoàn chỉnh.</p>
      <p>Người dùng tự chịu trách nhiệm về bảo mật, lưu giữ mọi hoạt động sử dụng dịch vụ dưới tên đăng ký, mật khẩu và hộp thư điện tử của mình.</p>
      <p>Người dùng cam kết không sử dụng dịch vụ của Sàn vào những mục đích bất hợp pháp, lừa đảo, đe doạ, thăm dò thông tin bất hợp pháp, phá hoại, tạo ra và phát tán virus gây hư hại tới hệ thống, cấu hình, truyền tải thông tin của Sàn.</p>
    `
  },
  {
    file: 'tranh-chap.html',
    title: 'TRANH CHẤP',
    h1: 'CƠ CHẾ GIẢI QUYẾT TRANH CHẤP VÀ KHIẾU NẠI',
    menus: [
      { id: 'tc-nguyentac', text: '1. Nguyên tắc giải quyết' },
      { id: 'tc-quytrinh', text: '2. Quy trình khiếu nại' },
      { id: 'tc-trachnhiem', text: '3. Vai trò của RaoVat24H' }
    ],
    content: `
      <h2 id="tc-nguyentac" class="anchor-section">1. Nguyên tắc giải quyết tranh chấp</h2>
      <p>RaoVat24H luôn đề cao cách thức giải quyết tranh chấp thông qua thương lượng và hòa giải giữa các bên liên quan nhằm duy trì sự tin cậy của thành viên vào chất lượng dịch vụ của nền tảng.</p>
      <p>Mọi khiếu nại phát sinh trong quá trình giao dịch (hàng hóa không đúng mô tả, lừa đảo chuyển tiền không giao hàng...) phải được thực hiện một cách trung thực, có bằng chứng xác thực đi kèm.</p>

      <h2 id="tc-quytrinh" class="anchor-section">2. Quy trình gửi và xử lý khiếu nại</h2>
      <p>Khi phát sinh tranh chấp, các bước xử lý được thực hiện như sau:</p>
      <ol>
        <li><span class="highlight">Bước 1:</span> Thành viên gửi khiếu nại tới Ban quản trị qua email CSKH: support@raovat24h.vn hoặc sử dụng tính năng "Báo cáo tin đăng" tích hợp sẵn tại giao diện của mỗi tin bài.</li>
        <li><span class="highlight">Bước 2:</span> Bộ phận Pháp chế và CSKH sẽ tiếp nhận khiếu nại. Tùy theo tính chất vụ việc, RaoVat24H sẽ yêu cầu người khiếu nại cung cấp các bằng chứng (ảnh chụp màn hình chat, biên lai chuyển tiền, hình ảnh sản phẩm).</li>
        <li><span class="highlight">Bước 3:</span> RaoVat24H tiến hành đóng băng tạm thời tài khoản bị khiếu nại để xác minh. Yêu cầu chủ tài khoản bị khiếu nại giải trình trong vòng 48 giờ.</li>
        <li><span class="highlight">Bước 4:</span> Nếu xác định có hành vi lừa đảo/vi phạm, RaoVat24H sẽ khóa vĩnh viễn tài khoản vi phạm. Trường hợp vụ việc có dấu hiệu hình sự, RaoVat24H sẽ hướng dẫn người khiếu nại gửi hồ sơ tới Cơ quan Công an và phối hợp cung cấp dữ liệu (log hệ thống, IP, định danh) khi có yêu cầu từ cơ quan chức năng.</li>
      </ol>

      <h2 id="tc-trachnhiem" class="anchor-section">3. Vai trò và giới hạn trách nhiệm của RaoVat24H</h2>
      <p>RaoVat24H là nền tảng trung gian kết nối người mua và người bán. Chúng tôi không trực tiếp can thiệp vào quá trình giao dịch tài sản giữa hai bên. Do đó, RaoVat24H KHÔNG có thẩm quyền tài phán cũng như KHÔNG chịu trách nhiệm bồi thường thiệt hại tài sản cho các bên.</p>
      <p>Trách nhiệm của chúng tôi là hỗ trợ cung cấp thông tin, đóng vai trò hòa giải viên và áp dụng các biện pháp chế tài hệ thống (khóa tài khoản, cảnh báo) đối với các hành vi sai phạm được chứng minh.</p>
    `
  },
  {
    file: 'chinh-sach-ban-hang.html',
    title: 'BÁN HÀNG',
    h1: 'CHÍNH SÁCH BÁN HÀNG VÀ DỊCH VỤ TRẢ PHÍ',
    menus: [
      { id: 'cs-goivip', text: '1. Dịch vụ Đẩy tin & VIP' },
      { id: 'cs-thanhtoan', text: '2. Quy định nạp thanh toán' },
      { id: 'cs-hoantien', text: '3. Chính sách hoàn tiền' }
    ],
    content: `
      <h2 id="cs-goivip" class="anchor-section">1. Dịch vụ Đẩy tin & Tài khoản VIP</h2>
      <p>Để tối ưu hiệu quả bán hàng, người dùng có thể sử dụng các dịch vụ giá trị gia tăng sau:</p>
      <ul>
        <li><span class="highlight">Đẩy tin:</span> Giúp đưa tin đăng của bạn lên vị trí đầu tiên của trang danh mục tại thời điểm thực hiện thao tác đẩy.</li>
        <li><span class="highlight">Tin VIP / Tin nổi bật:</span> Gắn nhãn VIP, ghim tin tại các vị trí dễ thấy trong một khoảng thời gian cố định (7 ngày, 14 ngày, 30 ngày) tùy theo gói dịch vụ đã mua.</li>
      </ul>

      <h2 id="cs-thanhtoan" class="anchor-section">2. Quy định Nạp tiền và Thanh toán</h2>
      <p>Người dùng có thể nạp tiền vào tài khoản nội bộ (Đồng RaoVat) thông qua các phương thức thanh toán trực tuyến được tích hợp (VNPay, Momo, Chuyển khoản ngân hàng).</p>
      <p>Hệ thống tự động quy đổi số tiền nạp sang Đồng RaoVat theo tỷ giá được công bố công khai (VD: 1.000 VNĐ = 1 Đồng RaoVat). Số dư này chỉ dùng để mua các dịch vụ kỹ thuật số trên hệ thống.</p>

      <h2 id="cs-hoantien" class="anchor-section">3. Chính sách hủy dịch vụ và Hoàn tiền</h2>
      <p>Do đặc thù của các dịch vụ kỹ thuật số được cung cấp tức thì, RaoVat24H áp dụng chính sách <span class="highlight">KHÔNG HOÀN TIỀN</span> đối với mọi giao dịch đã thanh toán thành công.</p>
      <p>Trường hợp ngoại lệ được hoàn tiền (cộng lại số dư Đồng RaoVat vào tài khoản) bao gồm:</p>
      <ul>
        <li>Hệ thống bị lỗi kỹ thuật dẫn đến việc Người dùng bị trừ tiền nhưng không nhận được dịch vụ.</li>
        <li>Người dùng thực hiện mua gói VIP cho một tin đăng, nhưng sau đó tin đăng bị hệ thống kiểm duyệt xóa bỏ (do nhầm lẫn của kiểm duyệt viên). Nếu tin đăng bị xóa do người dùng cố tình vi phạm quy chế, phí dịch vụ sẽ không được hoàn lại.</li>
      </ul>
      <p>Số dư tài khoản không có giá trị quy đổi ngược ra tiền mặt và không thể chuyển nhượng sang tài khoản khác.</p>
    `
  }
];

const templatePath = 'd:/raovat-web/public/dieu-khoan.html';
const htmlTemplate = fs.readFileSync(templatePath, 'utf8');

pages.forEach(page => {
  // Replace title
  let content = htmlTemplate.replace(/<title>.*?<\/title>/, `<title>${page.h1} - RaoVat24H</title>`);
  
  // Replace sidebar title
  content = content.replace(/<div class="sidebar-title">.*?<\/div>/, `<div class="sidebar-title">${page.title}</div>`);
  
  // Build new menu list
  const newMenuList = page.menus.map(m => `<li class="menu-item"><a href="#${m.id}" class="menu-link">${m.text}</a></li>`).join('\n            ');
  content = content.replace(/<ul class="menu-list">.*?<\/ul>/s, `<ul class="menu-list">\n            ${newMenuList}\n        </ul>`);
  
  // Reconstruct <main class="wrapper"> content
  const headerContent = `
        <h1>${page.h1}</h1>
        <p class="sub-title">Hệ thống Thương mại Điện tử RaoVat24H</p>
        
        <div class="date-updated">
            Cập nhật lần cuối: Ngày 16 tháng 07 năm 2026
        </div>
`;

  const footerContact = `
        <div class="footer-contact">
            <h3>THÔNG TIN LIÊN HỆ VÀ ĐẠI DIỆN PHÁP LÝ</h3>
            <p><strong>Ban Quản Trị Hệ Thống Thương Mại Điện Tử RaoVat24H</strong></p>
            <p><span class="highlight">Địa chỉ văn phòng điều hành:</span> Khu vực Hóc Môn, Thành phố Hồ Chí Minh, Việt Nam.</p>
            <p><span class="highlight">Bộ phận Chăm sóc Khách hàng & Hỗ trợ Kỹ thuật:</span> support@raovat24h.vn</p>
            <p><span class="highlight">Bộ phận Pháp chế & Giải quyết Khiếu nại:</span> legal@raovat24h.vn</p>
            <p style="font-size: 13px; margin-top: 20px; color: #555; line-height: 1.6; text-align: justify;">
                <em><span class="highlight">Ghi chú pháp lý quan trọng:</span> Các chính sách và thông tin liên hệ được công bố trên trang này có giá trị lưu hành nội bộ nhằm đảm bảo quyền lợi tốt nhất cho người dùng.</em>
            </p>
        </div>

        <div class="academic-note">
            * Lưu ý: Đây là sản phẩm thuộc đồ án môn học phục vụ mục đích báo cáo và nghiệm thu qua môn.
        </div>
    </main>
</div>

</body>
</html>`;

  // Find index of <main class="wrapper"> and replace everything inside
  const mainOpenTag = '<main class="wrapper">';
  const mainOpenIdx = content.indexOf(mainOpenTag);
  
  const beforeMain = content.substring(0, mainOpenIdx + mainOpenTag.length);
  
  const finalHtml = beforeMain + headerContent + page.content + footerContact;
  
  fs.writeFileSync('d:/raovat-web/public/' + page.file, finalHtml, 'utf8');
  console.log('Updated ' + page.file);
});
