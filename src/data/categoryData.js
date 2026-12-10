// src/data/categoryData.js

export const categories = [
    // 1. Bất động sản
    {
        label: 'Bất động sản',
        value: 'bat-dong-san',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424068/Pngtree_modern_luxury_two_story_residential_21591287_Phone_j8bh15.png',
        subcategories: [
            { label: 'Mua bán', value: 'bds-mua-ban' },
            { label: 'Cho thuê', value: 'bds-cho-thue' },
            { label: 'Dự án', value: 'bds-du-an' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán căn hộ 2PN, 70m2, view đẹp, gần Q1', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá (VNĐ/Tháng)', type: 'price', placeholder: 'Nhập giá hoặc ghi 0 nếu thỏa thuận', validation: { required: true, min: 0, max: 500000000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả vị trí, tiện ích, pháp lý, tình trạng nội thất...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            { name: 'dienTich', label: 'Diện tích (m²)', type: 'number', placeholder: 'Nhập diện tích', validation: { required: true, min: 10, max: 10000 } },
            { name: 'soPhongNgu', label: 'Số phòng ngủ', type: 'select', options: ['1', '2', '3', '4', '5+'], validation: { required: false } },
            { name: 'soPhongVeSinh', label: 'Số phòng vệ sinh', type: 'select', options: ['1', '2', '3', '4+'], validation: { required: false } },
            { name: 'huongNha', label: 'Hướng nhà', type: 'select', options: ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Tây Nam', 'Đông Bắc', 'Tây Bắc'], validation: { required: false } },
        ]
    },
    // 2. Xe cộ
    {
        label: 'Xe cộ',
        value: 'xe-co',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759423499/2000_cgcrks.png',
        subcategories: [
            { label: 'Ô tô', value: 'oto' },
            { label: 'Xe máy', value: 'xe-may' },
            { label: 'Xe tải, xe ben', value: 'xe-tai-ben' },
            { label: 'Xe điện', value: 'xe-dien' },
            { label: 'Xe đạp', value: 'xe-dap' },
            { label: 'Phương tiện khác', value: 'phuong-tien-khac' },
            { label: 'Phụ tùng xe', value: 'phu-tung-xe' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán Vario 150 đời 2020 odo 5000km', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá mong muốn', validation: { required: true, min: 5000000, max: 50000000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng xe, giấy tờ, lịch sử bảo dưỡng...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            {
                name: 'hangXe', label: 'Hãng xe', type: 'select', options:
                    [
                        // Xe máy
                        'Honda', 'Yamaha', 'Suzuki', 'Piaggio', 'SYM',
                        // Ô tô
                        'Toyota', 'Ford', 'Hyundai', 'Kia', 'Mazda', 'Mitsubishi', 'VinFast',
                        'Khác' // Luôn có lựa chọn 'Khác'
                    ], validation: { required: true }
            },
            { name: 'namSanXuat', label: 'Năm sản xuất', type: 'number', placeholder: 'VD: 2020', validation: { required: true, min: 1980, max: "CURRENT_YEAR" } },
            { name: 'soKmDaDi', label: 'Số km đã đi', type: 'number', placeholder: 'VD: 15000', validation: { required: true, min: 0, max: 2000000 } },
            {
                name: 'loaiNhienLieu',
                label: 'Loại nhiên liệu/Động cơ',
                type: 'select',
                options: ['Xăng', 'Dầu Diesel', 'Điện', 'Hybrid', 'Khác'], validation: { required: false }
            },
            { name: 'loaiHopSo', label: 'Loại hộp số', type: 'select', options: ['Tự động', 'Số sàn'], validation: { required: false } },
        ]
    },
    // 3. Đồ điện tử
    {
        label: 'Đồ điện tử',
        value: 'do-dien-tu',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424265/5000_gl6jui.webp',
        subcategories: [
            { label: 'Điện thoại', value: 'dien-thoai' },
            { label: 'Máy tính bảng', value: 'may-tinh-bang' },
            { label: 'Laptop', value: 'laptop' },
            { label: 'Máy tính để bàn', value: 'may-tinh-de-ban' },
            { label: 'Máy ảnh, máy quay', value: 'may-anh-quay' },
            { label: 'Tivi, Âm thanh', value: 'tivi-am-thanh' },
            { label: 'Thiết bị đeo thông minh', value: 'thiet-bi-deo' },
            { label: 'Phụ kiện (Màn hình, Chuột,...)', value: 'phu-kien-dt' },
            { label: 'Linh kiện (RAM, Card,...)', value: 'linh-kien-dt' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: iPhone 15 Pro Max 256GB Xanh Titan Fullbox', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá sản phẩm', validation: { required: true, min: 10000, max: 200000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng máy, pin, ngoại hình, phụ kiện...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới (chưa qua sử dụng)', 'Đã qua sử dụng (còn mới)', 'Đã qua sử dụng (có trầy xước)', 'Cần sửa chữa'], validation: { required: true } },
            {
                name: 'hang',
                label: 'Hãng',
                type: 'select',
                options: [
                    // Điện thoại, Laptop
                    'Apple', 'Samsung', 'Oppo', 'Xiaomi', 'Vivo', 'Realme',
                    'Dell', 'HP', ' ', 'Asus', 'Acer', 'Microsoft Surface',
                    // Tivi, Âm thanh
                    'Sony', 'LG', 'TCL',
                    'Khác'
                ], validation: { required: true }
            },
            { name: 'baoHanh', label: 'Bảo hành', type: 'select', options: ['Còn bảo hành', 'Hết bảo hành', 'Không có'], validation: { required: false } },
        ]
    },

    // 4. Thú cưng
    {
        label: 'Thú cưng',
        value: 'thu-cung',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424264/12000_p8czid.webp',
        subcategories: [
            { label: 'Chó', value: 'cho' },
            { label: 'Mèo', value: 'meo' },
            { label: 'Gà', value: 'ga' },
            { label: 'Chim', value: 'chim' },
            { label: 'Thú cưng khác', value: 'thu-cung-khac' },
            { label: 'Phụ kiện, Thức ăn, Dịch vụ', value: 'phu-kien-dich-vu-pet' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán chó Poodle Tiny thuần chủng 3 tháng tuổi', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 0, max: 100000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả giống, cân nặng, sức khỏe, đã tiêm phòng chưa, giấy tờ (nếu có)...', validation: { required: true, minLength: 20 } },
            { name: 'giongLoai', label: 'Giống loài', type: 'text', placeholder: 'VD: Chó Poodle, Mèo Anh Lông Dài', validation: { required: true } },
            { name: 'tuoi', label: 'Tuổi (tháng/năm)', type: 'text', placeholder: 'VD: 3 tháng tuổi', validation: { required: true } },
            { name: 'gioiTinh', label: 'Giới tính', type: 'select', options: ['Đực', 'Cái'], validation: { required: false } },
        ]
    },
    // 5. Tủ lạnh, máy lạnh, máy giặt
    {
        label: 'Tủ lạnh, máy lạnh, máy giặt',
        value: 'dien-lanh-gia-dung',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424262/9000_th7ftn.webp',
        subcategories: [
            { label: 'Tủ lạnh', value: 'tu-lanh' },
            { label: 'Máy lạnh, điều hòa', value: 'may-lanh-dieu-hoa' },
            { label: 'Máy giặt', value: 'may-giat' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Thanh lý máy lạnh Daikin Inverter 1.5HP còn BH', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 100000, max: 200000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, năm mua, lý do bán, bảo hành còn lại...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            {
                name: 'hangSanXuat',
                label: 'Hãng sản xuất',
                type: 'select',
                options: [
                    'Panasonic', 'LG', 'Samsung', 'Daikin', 'Aqua', 'Toshiba', 'Electrolux', 'Sharp',
                    'Khác'
                ], validation: { required: true }
            },
            { name: 'dungTichCongSuat', label: 'Dung tích/Công suất', type: 'text', placeholder: 'VD: 90 lít, 1.5 HP', validation: { required: true } },
        ]
    },
    // 6. Đồ gia dụng, nội thất, cây cảnh
    {
        label: 'Đồ gia dụng, nội thất, cây cảnh',
        value: 'do-gia-dung-noi-that',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424263/14000_lvxkf9.webp',
        subcategories: [
            { label: 'Bàn ghế', value: 'ban-ghe' },
            { label: 'Tủ, kệ gia đình', value: 'tu-ke' },
            { label: 'Giường, chăn ga gối nệm', value: 'giuong-nem' },
            { label: 'Bếp, lò, đồ điện nhà bếp', value: 'bep-lo' },
            { label: 'Dụng cụ nhà bếp', value: 'dung-cu-bep' },
            { label: 'Quạt', value: 'quat' },
            { label: 'Đèn', value: 'den' },
            { label: 'Cây cảnh, đồ trang trí', value: 'cay-canh-trang-tri' },
            { label: 'Thiết bị vệ sinh, nhà tắm', value: 'thiet-bi-ve-sinh' },
            { label: 'Nội thất, đồ gia dụng khác', value: 'noi-that-khac' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán bộ bàn ăn gỗ sồi 6 ghế còn mới 99%', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 1000, max: 100000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, chất liệu, kích thước, lý do bán...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            { name: 'chatLieu', label: 'Chất liệu', type: 'text', placeholder: 'VD: Gỗ, Sắt, Inox, Vải', validation: { required: false } },
            { name: 'kichThuoc', label: 'Kích thước', type: 'text', placeholder: 'VD: Dài x Rộng x Cao', validation: { required: false } },
        ]
    },
    // 7. Thời trang
    {
        label: 'Thời trang, Đồ dùng cá nhân',
        value: 'thoi-trang',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424257/3000_pzid3l.webp',
        subcategories: [
            { label: 'Quần áo', value: 'quan-ao' },
            { label: 'Đồng hồ', value: 'dong-ho' },
            { label: 'Giày dép', value: 'giay-dep' },
            { label: 'Túi xách', value: 'tui-xach' },
            { label: 'Nước hoa', value: 'nuoc-hoa' },
            { label: 'Phụ kiện thời trang khác', value: 'phu-kien-thoi-trang-khac' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Áo thun Polo chính hãng size L mới 99%', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 1000, max: 100000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, thương hiệu, chất liệu, size, lý do bán...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới (chưa sử dụng)', 'Đã sử dụng (còn mới)', 'Đã sử dụng (có lỗi nhỏ)'], validation: { required: true } },
            { name: 'kichCo', label: 'Kích cỡ', type: 'select', options: ['S', 'M', 'L', 'XL', 'Free size', 'Khác'], validation: { required: false } },
            { name: 'mauSac', label: 'Màu sắc', type: 'text', placeholder: 'VD: Đen, Trắng, Đỏ', validation: { required: false } },
            { name: 'doiTuong', label: 'Đối tượng', type: 'select', options: ['Nam', 'Nữ', 'Unisex', 'Trẻ em'], validation: { required: false } },
        ]
    },
    // 8. Giải trí, Thể thao, Sở thích
    {
        label: 'Giải trí, Thể thao, Sở thích',
        value: 'giai-tri-the-thao',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424255/4000_gvh2if.webp',
        subcategories: [
            { label: 'Nhạc cụ', value: 'nhac-cu' },
            { label: 'Sách', value: 'sach' },
            { label: 'Đồ thể thao, Dã ngoại', value: 'do-the-thao-da-ngoai' },
            { label: 'Đồ sưu tầm, đồ cổ', value: 'do-suu-tam-co' },
            { label: 'Thiết bị chơi game', value: 'thiet-bi-game' },
            { label: 'Sở thích khác', value: 'so-thich-khac' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán đàn Guitar Acoustic còn mới 90%', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 1000, max: 100000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, thương hiệu, chất liệu, phụ kiện kèm theo...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            { name: 'theLoai', label: 'Thể loại/Chủng loại', type: 'text', placeholder: 'VD: Đàn Guitar, Sách kỹ năng, Vợt Tennis', validation: { required: true } },
        ]
    },
    // 9. Đồ dùng văn phòng, công nông nghiệp
    {
        label: 'Đồ dùng văn phòng, công nông nghiệp',
        value: 'van-phong-cong-nong',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424261/8000_h1sajd.webp',
        subcategories: [
            { label: 'Đồ dùng văn phòng', value: 'do-van-phong' },
            { label: 'Đồ chuyên dụng, Giống nuôi trồng', value: 'do-chuyen-dung' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Thanh lý máy in Canon LBP 2900 còn tốt', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 10000, max: 500000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, công dụng, thương hiệu, bảo hành (nếu có)...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            { name: 'loaiHinh', label: 'Loại hình', type: 'text', placeholder: 'VD: Máy in, Giống cây ăn quả, Máy bơm', validation: { required: true } },
        ]
    },
    // 10. Mẹ và bé
    {
        label: 'Mẹ và bé',
        value: 'me-va-be',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424255/11000_t7kkgt.webp',
        subcategories: [
            { label: 'Đồ dùng cho bé', value: 'do-dung-cho-be' },
            { label: 'Đồ chơi', value: 'do-choi' },
            { label: 'Đồ dùng cho mẹ', value: 'do-dung-cho-me' },
            { label: 'Thời trang mẹ và bé', value: 'thoi-trang-me-be' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Xe đẩy em bé Graco mới 95% cho bé 0-3 tuổi', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá', validation: { required: true, min: 1000, max: 50000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả tình trạng, thương hiệu, chất liệu, tính năng, độ tuổi phù hợp...', validation: { required: true, minLength: 20 } },
            { name: 'condition', label: 'Tình trạng', type: 'select', options: ['Mới', 'Đã qua sử dụng'], validation: { required: true } },
            { name: 'doTuoi', label: 'Độ tuổi phù hợp', type: 'text', placeholder: 'VD: 0-6 tháng, 1-3 tuổi', validation: { required: true } },
            { name: 'nhuCau', label: 'Nhu cầu', type: 'text', placeholder: 'VD: Cho ăn, Vệ sinh, Học tập', validation: { required: false } },
        ]
    },
    // 11. Việc làm (Đây là danh mục đặc thù, không có subcategories mà là 'vị trí/ngành nghề')
    {
        label: 'Việc làm',
        value: 'viec-lam',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424489/13000_svye7p.webp',
        subcategories: [
            { label: 'Bán hàng', value: 'ban-hang' },
            { label: 'Tài xế/Giao hàng', value: 'tai-xe-giao-hang' },
            { label: 'Dịch vụ/Phục vụ', value: 'dich-vu-phuc-vu' },
            { label: 'Nhân viên văn phòng/Kế toán', value: 'nhan-vien-van-phong' },
            { label: 'Lao động phổ thông/Công nhân', value: 'lao-dong-pho-thong' },
            { label: 'Thợ/Kỹ thuật viên', value: 'tho-ky-thuat' },
            { label: 'Giáo dục/Đào tạo', value: 'giao-duc-dao-tao' },
            { label: 'Công việc khác', value: 'viec-lam-khac' },
        ],
        // Các trường đặc thù cho Việc làm
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Tuyển gấp Tài xế B2 làm việc tại TP.HCM', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Mức lương (VNĐ)', type: 'price', placeholder: 'Nhập mức lương (ghi 0 nếu thỏa thuận)', validation: { required: true, min: 0, max: 500000000 } },
            { name: 'description', label: 'Mô tả công việc chi tiết', type: 'textarea', placeholder: 'Mô tả yêu cầu, quyền lợi, hồ sơ, địa điểm làm việc...', validation: { required: true, minLength: 50 } },
            { name: 'loaiHinh', label: 'Hình thức làm việc', type: 'select', options: ['Toàn thời gian', 'Bán thời gian', 'Remote', 'Thời vụ'], validation: { required: true } },
            { name: 'kinhNghiem', label: 'Kinh nghiệm', type: 'select', options: ['Không yêu cầu', 'Dưới 1 năm', '1-2 năm', 'Trên 2 năm'], validation: { required: true } },
            { name: 'mucLuong', label: 'Mức lương (Thỏa thuận/Khoảng)', type: 'text', placeholder: 'VD: 8-12 triệu, Thỏa thuận', validation: { required: false } },
            { name: 'capBac', label: 'Cấp bậc', type: 'select', options: ['Nhân viên', 'Trưởng nhóm', 'Quản lý', 'Giám đốc'], validation: { required: false } },
        ]
    },
    // 12. ĐỒ ĂN, THỰC PHẨM 
    {
        label: 'Đồ ăn, Thực phẩm',
        value: 'do-an-thuc-pham',
        iconUrl: 'https://res.cloudinary.com/diewxgrc6/image/upload/v1759424266/7000_a1asvj.webp',
        subcategories: [
            { label: 'Bánh, kẹo, đồ ăn vặt', value: 'banh-keo-do-an-vat' },
            { label: 'Bơ, sữa, trứng', value: 'bo-sua-trung' },
            { label: 'Đồ khô, mắm, gia vị', value: 'do-kho-gia-vi' },
            { label: 'Đồ uống - giải khát', value: 'do-uong-giai-khat' },
            { label: 'Rau, củ, trái cây', value: 'rau-cu-trai-cay' },
            { label: 'Thịt', value: 'thit' },
            { label: 'Hải sản', value: 'hai-san' },
            { label: 'Thực phẩm chế biến sẵn', value: 'thuc-pham-che-bien-san' },
            { label: 'Thực phẩm khác', value: 'thuc-pham-khac' },
        ],
        specificFields: [
            { name: 'name', label: 'Tiêu đề tin đăng', type: 'text', placeholder: 'VD: Bán sỉ/lẻ Xoài Cát Chu loại 1 tại Tiền Giang', validation: { required: true, minLength: 10, maxLength: 99 } },
            { name: 'price', label: 'Giá bán (VNĐ)', type: 'price', placeholder: 'Nhập giá (theo kg/hộp/sản phẩm)', validation: { required: true, min: 1000, max: 10000000 } },
            { name: 'description', label: 'Mô tả chi tiết', type: 'textarea', placeholder: 'Mô tả nguồn gốc, chất lượng, cách bảo quản, số lượng bán tối thiểu/tối đa...', validation: { required: true, minLength: 20 } },
            {
                name: 'loaiThucPham',
                label: 'Loại thực phẩm',
                type: 'select',
                options: [
                    'Bánh, kẹo, đồ ăn vặt',
                    'Bơ, sữa, trứng',
                    'Đồ khô, mắm, gia vị',
                    'Đồ uống - giải khát',
                    'Rau, củ, trái cây',
                    'Thịt',
                    'Hải sản',
                    'Thực phẩm chế biến sẵn',
                    'Thực phẩm khác'
                ], validation: { required: true }
            },
            {
                name: 'xuatXu',
                label: 'Xuất xứ',
                type: 'select',
                options: [
                    'Việt Nam',
                    'Ấn Độ',
                    'Hàn Quốc',
                    'Thái Lan',
                    'Nhật Bản',
                    'Trung Quốc',
                    'Mỹ',
                    'Đức',
                    'Đài Loan',
                    'Nước khác'
                ], validation: { required: false }
            },
            { name: 'hanSuDung', label: 'Hạn sử dụng', type: 'text', placeholder: 'VD: 6 tháng, 20/12/2025 (hoặc ghi Ngày thu hoạch/sản xuất)', validation: { required: true } },
        ]
    },
];
