# Pianoob

Phòng tập đọc khuông nhạc và tìm phím piano, với 12 bài từ tay phải, tay trái đến hai tay. Bắt đầu bằng việc nhìn hướng đi và khoảng cách giữa các nốt. Bạn có thể bật gợi ý vị trí phím, nghe mẫu theo nhịp hoặc tập từng đoạn theo tốc độ của mình.

Lộ trình gợi ý 10–15 phút mỗi buổi. Tiến độ được lưu trong trình duyệt.

- **Luyện chay** dùng chuột, màn hình cảm ứng hoặc các phím chữ hiển thị. Trên màn hình hẹp, bài hai tay tách bàn phím ảo thành hai hàng để phím rộng hơn.
- **Luyện với đàn** dùng mic để nhận nốt từ đàn thật. Bấm **Bật mic** rồi cấp quyền. Chơi một nốt mỗi lần. Với cột có cả hai tay, chơi lần lượt hai nốt và nhấc phím trước khi chuyển. Âm thanh được xử lý tại thiết bị, không lưu và không gửi lên máy chủ.

Mic cần HTTPS hoặc localhost. Khi truy cập từ điện thoại hoặc iPad qua mạng, dùng địa chỉ HTTPS có chứng chỉ được thiết bị tin cậy. Bài mẫu thể hiện độ dài nốt. Lượt tập chờ nốt đúng và tính điểm theo lần bấm đầu tiên, không chấm nhịp.

Xoay ngang điện thoại hoặc iPad để khuông và bàn phím tự đổi bố cục. Nút **Xoay màn hình** mở chế độ ngang trên trình duyệt có hỗ trợ, hoặc hướng dẫn xoay thiết bị. Lượt tập đang chơi được giữ khi xoay.

Mục **Bản nhạc** có các bản chuyển soạn ngắn theo độ khó. Nguồn tác phẩm được dẫn từ từng bản.

## Dùng chung với app

Các mô-đun JavaScript trong `shared/` dùng chung được giữa web và app. Dữ liệu bài và bản nhạc, chấm nốt, bộ dò cao độ và giải mã tiến độ hoạt động độc lập với DOM và Web Audio. Web dùng `frontend/` để vẽ khuông, phát âm thanh, xin quyền mic và bắt sự kiện. App có thể đưa từng frame PCM vào `createPitchDetector` cùng tần số lấy mẫu, rồi chuyển MIDI note mà bộ dò nhận được vào `playPitch`. App tự cung cấp cách lấy PCM, vẽ khuông và lưu tiến độ.

Mỗi ô nhịp chứa các sự kiện `[số phách theo nốt đen, MIDI tay phải, MIDI tay trái]`. Dùng `null` hoặc bỏ trường để biểu thị dấu lặng của một tay. Bản nhạc có thể khai báo `meter` như `[3, 4]`. ID bản nhạc dùng để lưu điểm, nên giữ ID khi chỉnh sửa nội dung.

## Chạy với Node.js

Dùng phiên bản Node.js trong `.nvmrc`. Máy chủ chạy bằng thư viện chuẩn và phục vụ frontend JavaScript.

```sh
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

Compose mặc định bind vào `127.0.0.1:8080`. Sửa `.env` để đổi cổng hoặc địa chỉ bind. Để chạy image đã phát hành, đặt `PIANOOB_IMAGE=ghcr.io/phamtranlinhchi/pianoob:<version>`, rồi chạy `docker compose pull` và `docker compose up --no-build`.

## Kubernetes và Helm

Manifest Kustomize và Helm mặc định dùng image tag `1.0.0`. Chuẩn bị namespace `pianoob` và secret registry `ghcr-pull-secret` trong namespace đó để kéo package GHCR private.

```sh
kubectl -n pianoob apply -k deploy/k8s
kubectl -n pianoob port-forward service/pianoob 8080:8080
```

Hoặc cài qua Helm:

```sh
helm upgrade --install pianoob deploy/helm/pianoob --namespace pianoob \
  --set 'imagePullSecrets[0].name=ghcr-pull-secret'
kubectl -n pianoob port-forward service/pianoob 8080:8080
```

## Phát hành

GitHub Actions chạy lint, kiểm tra cú pháp và unit test khi có push vào `main` hoặc `master`, hay pull request nhắm vào một trong hai nhánh đó. Sau khi kiểm tra thành công, chỉ push lên hai nhánh này mới chạy semantic-release. Dùng commit theo Conventional Commits, ví dụ `feat: thêm bài tập tay trái`, `fix: sửa nốt trên khóa Fa`, hoặc footer `BREAKING CHANGE:`. Một push không chứa commit yêu cầu tăng phiên bản sẽ bỏ qua phát hành.

Khi có phiên bản mới, workflow push image `ghcr.io/phamtranlinhchi/pianoob:<version>` trước rồi semantic-release tạo tag Git `v<version>` và GitHub Release. Workflow dùng `GITHUB_TOKEN` với quyền ghi contents và packages. Nếu package đã tồn tại, bảo đảm repository có quyền ghi package đó. Khi fork, workflow dùng tên image theo repository của fork, còn manifest và Helm cần được đổi sang repository tương ứng.
