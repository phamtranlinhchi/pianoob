# Pianoob

Phòng tập đọc khuông nhạc và tìm phím piano, với 12 bài từ tay phải, tay trái đến hai tay. Bắt đầu bằng việc nhìn hướng đi và khoảng cách giữa các nốt. Bạn có thể bật gợi ý vị trí phím, nghe mẫu theo nhịp hoặc tập từng đoạn theo tốc độ của mình.

Lộ trình gợi ý 10–15 phút mỗi buổi. Tiến độ được lưu trong trình duyệt.

- **Luyện chay** dùng chuột, màn hình cảm ứng hoặc các phím chữ hiển thị. Trên màn hình hẹp, bài hai tay tách bàn phím ảo thành hai hàng để phím rộng hơn.
- **Luyện với đàn** dùng mic để nhận nốt từ đàn thật. Bấm **Bật mic** rồi cấp quyền. Chơi một nốt mỗi lần. Với cột có cả hai tay, chơi lần lượt hai nốt và nhấc phím trước khi chuyển. Âm thanh được xử lý tại thiết bị, không lưu và không gửi lên máy chủ.

Mic cần HTTPS hoặc localhost. Khi truy cập từ điện thoại hoặc iPad qua mạng, dùng địa chỉ HTTPS có chứng chỉ được thiết bị tin cậy. Bài mẫu thể hiện độ dài nốt. Lượt tập chờ nốt đúng và tính điểm theo lần bấm đầu tiên, không chấm nhịp.

Nút **Hiện tên nốt** bật nhãn C, D, E, F, G, A, B trên khuông. Dùng nút **Hiện nhãn phím** cạnh bàn phím ảo để điều khiển nhãn trên phím. Điện thoại và iPad mặc định ẩn nhãn. **Tốc độ mẫu** mặc định 55 BPM, có thể hạ xuống 40 BPM. Các cài đặt được lưu trong trình duyệt.

Xoay ngang điện thoại hoặc iPad để khuông và bàn phím tự đổi bố cục. Nút **Xoay màn hình** mở chế độ ngang trên trình duyệt có hỗ trợ, hoặc hướng dẫn xoay thiết bị. Lượt tập đang chơi được giữ khi xoay.

Mục **Bản nhạc** có các bản chuyển soạn ngắn theo độ khó. Nguồn tác phẩm được dẫn từ từng bản.
Mỗi thẻ bản nhạc ghi phần tay có thể luyện. **Another Day of Sun** có đủ hai tay trong 16 ô nhịp từ ảnh gốc. Bạn có thể luyện riêng từng tay hoặc ghép hai tay, và bàn phím ảo sẽ theo quãng nốt của từng ô.

Trong **Bản nhạc → Thêm bài từ ảnh**, bạn có thể lưu ảnh sheet JPG, PNG hoặc WebP để xem lại và thử nốt. Nhập thêm chuỗi như `C4 D4 Ab4+C5` để tạo bài luyện chấm từng cột. Ảnh và nội dung nhập được lưu trên thiết bị bằng IndexedDB. Chuỗi nhập tay lưu thứ tự nốt theo từng phách.

## Dùng chung với app

Các mô-đun JavaScript trong `shared/` dùng chung được giữa web và app. Dữ liệu bài và bản nhạc, chấm nốt, bộ dò cao độ và giải mã tiến độ hoạt động độc lập với DOM và Web Audio. Web dùng `frontend/` để vẽ khuông, phát âm thanh, xin quyền mic và bắt sự kiện. App có thể đưa từng frame PCM vào `createPitchDetector` cùng tần số lấy mẫu, rồi chuyển MIDI note mà bộ dò nhận được vào `playPitch`. App tự cung cấp cách lấy PCM, vẽ khuông và lưu tiến độ.

Mỗi ô nhịp chứa các sự kiện `[số phách theo nốt đen, MIDI tay phải, MIDI tay trái, ký hiệu tùy chọn]`. Có thể dùng mảng MIDI cho các nốt cùng tay bấm đồng thời, hoặc `null` để biểu thị dấu lặng. Ký hiệu `tie` kéo dài cột trước khi nghe mẫu và bỏ qua lượt bấm ở cột nối. Bản nhạc có thể khai báo `meter` như `[3, 4]` và `spellings` để chọn tên nốt như A♭. ID bản nhạc dùng để lưu điểm, nên giữ ID khi chỉnh sửa nội dung.
Với hai tay có tiết tấu khác nhau, `mergeHandBars` ghép thời điểm xuất hiện của các nốt và giữ độ dài, dấu lặng, dấu nối riêng để bộ chấm chỉ đòi các nốt bắt đầu ở cột hiện tại.

## Chạy với Node.js

Dùng phiên bản Node.js trong `.nvmrc`. Máy chủ chạy bằng thư viện chuẩn và phục vụ frontend JavaScript. Danh sách tài khoản và phiên đăng nhập được lưu trong SQLite ở `data/accounts.sqlite` mặc định.

```sh
read -rsp 'Mật khẩu admin: ' pianoob_password
printf '\n'
export PIANOOB_ADMIN_PASSWORD_HASH="$(printf '%s\n' "$pianoob_password" | node scripts/hash-admin-password.mjs)"
unset pianoob_password
npm start
```

Mở [http://localhost:8080](http://localhost:8080). Có thể đặt `HOST=127.0.0.1` hoặc đổi cổng bằng `PORT`. Endpoint kiểm tra sức khỏe là `/healthz`.

```sh
npm ci
npm run lint
npm run check:syntax
npm test
```

## Docker Compose

```sh
cd docker-compose
cp .env.example .env
docker compose up --build
```

Đặt bản băm từ `scripts/hash-admin-password.mjs` vào `PIANOOB_ADMIN_PASSWORD_HASH` trong `.env` trước khi chạy lần đầu. Tài khoản lưu trong volume Compose `accounts`. Compose mặc định bind vào `127.0.0.1:8080`. Sửa `.env` để đổi cổng hoặc địa chỉ bind. Để chạy image đã phát hành, đặt `PIANOOB_IMAGE=ghcr.io/phamtranlinhchi/pianoob:<version>`, rồi chạy `docker compose pull` và `docker compose up --no-build`.

## Kubernetes và Helm

Chuẩn bị namespace `pianoob` cùng hai Secret. `ghcr-pull-secret` dùng pull image private. `pianoob-admin` chứa bản băm của mật khẩu quản trị.

```sh
kubectl create namespace pianoob
read -rsp 'Mật khẩu admin: ' pianoob_password
printf '\n'
printf '%s\n' "$pianoob_password" | node scripts/hash-admin-password.mjs |
  kubectl -n pianoob create secret generic pianoob-admin --from-file=password-hash=/dev/stdin
unset pianoob_password
```

Cài hoặc nâng cấp Helm và in URL HTTPS sau khi tunnel và ứng dụng trả lời:

```sh
deploy/helm/install.sh pianoob pianoob \
  --set 'imagePullSecrets[0].name=ghcr-pull-secret' \
  --set auth.adminAllowRemote=true
```

`cloudflared.enabled` mặc định là `true`. Đặt `--set cloudflared.enabled=false` khi chỉ dùng nội bộ. Helm in lệnh lấy URL từ log nếu chạy `helm install` trực tiếp. Quick Tunnel tạo URL mới khi tiến trình khởi động lại. Tiến độ và ảnh trong trình duyệt được lưu theo địa chỉ web và tài khoản.

Mở URL HTTPS mà script in ra, thêm `/admin` và đăng nhập bằng tài khoản `admin` để tạo học viên. Học viên đăng nhập ở trang chính của cùng URL HTTPS.

Chart lưu tài khoản trong PVC `pianoob-accounts` và mặc định dùng StorageClass `local-path`. Có thể đặt `persistence.existingClaim` để dùng volume đã có.

Khi dùng manifest Kustomize, triển khai bằng `kubectl -n pianoob apply -k deploy/k8s` và truy cập qua port-forward. Cloudflare được cấu hình trong Helm chart.

## Phát hành

GitHub Actions chạy lint, kiểm tra cú pháp và unit test khi có push vào `main` hoặc `master`, hay pull request nhắm vào một trong hai nhánh đó. Sau khi kiểm tra thành công, chỉ push lên hai nhánh này mới chạy semantic-release. Dùng commit theo Conventional Commits, ví dụ `feat: thêm bài tập tay trái`, `fix: sửa nốt trên khóa Fa`, hoặc footer `BREAKING CHANGE:`. Một push không chứa commit yêu cầu tăng phiên bản sẽ bỏ qua phát hành.

Khi có phiên bản mới, workflow push image `ghcr.io/phamtranlinhchi/pianoob:<version>` trước rồi semantic-release tạo tag Git `v<version>` và GitHub Release. Workflow dùng `GITHUB_TOKEN` với quyền ghi contents và packages. Nếu package đã tồn tại, bảo đảm repository có quyền ghi package đó. Khi fork, workflow dùng tên image theo repository của fork, còn manifest và Helm cần được đổi sang repository tương ứng.
