import { mergeHandBars } from './score.mjs';

const short = { staccato: true };
const tied = { tie: true };

function openingBar(first, pickup, tiedPitch, last) {
  return [
    [1, first, null, short], [1, first, null, short], [.75, pickup],
    [.25, tiedPitch], [.5, tiedPitch, null, tied], [.5, last],
  ];
}

function riffBar(pitches) {
  const beats = [.5, .5, .5, .25, .25, .25, .25, .5, .5, .5];
  return pitches.map((pitch, index) => [beats[index], pitch, null, [2, 8, 9].includes(index) ? short : undefined]);
}

const opening = [
  openingBar([68, 72], [68, 72], [70, 74], [72, 75]),
  openingBar([70, 74], [70, 74], [72, 75], [70, 74, 77]),
  openingBar([70, 75, 79], [70, 79], [70, 82], [70, 79]),
  openingBar([67, 75], [67, 75], [67, 79], 75),
];

function bassQuarterBar(pitches, detached) {
  return Array.from({ length: 4 }, (_, beat) => [1, pitches, null, beat < detached ? short : undefined]);
}

function bassEighthBar(pattern) {
  return [...pattern, ...pattern].map((pitch, beat) => [.5, pitch, null, beat < 4 ? short : undefined]);
}

function bassOctaves(pitches, endsWithNote = true) {
  return endsWithNote ? [[.5, pitches], [3, null], [.5, pitches]] : [[.5, pitches], [3.5, null]];
}

const anotherDayBass = [
  bassQuarterBar([56, 63], 2), bassQuarterBar([58, 65], 2),
  bassQuarterBar([51, 58], 2), bassQuarterBar([48, 55], 2),
  bassEighthBar([44, 51, 56, 51]), bassEighthBar([46, 53, 58, 53]),
  bassEighthBar([39, 46, 51, 46]), bassEighthBar([36, 43, 48, 43]),
  bassOctaves([32, 44]), bassOctaves([34, 46]),
  bassOctaves([36, 48]), bassOctaves([31, 43], false),
  bassQuarterBar([32, 44], 4), bassQuarterBar([34, 46], 4),
  bassQuarterBar([36, 48], 4), bassQuarterBar([31, 43], 4),
];

export const songs = [
  {
    id: 'another-day-of-sun',
    scoreId: 'another-day-of-sun-both-hands',
    title: 'Another Day of Sun',
    composer: 'Justin Hurwitz',
    level: 'Trung cấp',
    stage: 2,
    keyboardPerMeasure: true,
    keySignature: ['B♭', 'E♭', 'A♭'],
    spellings: {
      32: 'A♭', 34: 'B♭', 39: 'E♭', 44: 'A♭', 46: 'B♭', 51: 'E♭',
      56: 'A♭', 58: 'B♭', 63: 'E♭', 68: 'A♭', 70: 'B♭', 75: 'E♭', 80: 'A♭', 82: 'B♭',
    },
    description: 'Luyện 16 ô nhịp đủ hai tay từ ảnh sheet. Chọn từng tay để tập riêng trước khi ghép.',
    tip: ['Bắt đầu từ ô đầu', 'Tay phải đánh A♭4 và C5, tay trái đánh A♭3 và E♭4. Giữ nốt có dấu nối và đợi đến lần bấm tiếp theo.'],
    source: { name: 'Ảnh sheet do bạn cung cấp' },
    bars: mergeHandBars([
      ...opening, ...opening,
      riffBar([56, 60, 63, 63, 56, null, 56, 60, 63, 63]),
      riffBar([58, 62, 65, 65, 58, null, 62, 65, 70, 68]),
      riffBar([67, 63, 60, 60, 67, null, 67, 63, 60, 60]),
      riffBar([62, 58, 55, 55, 62, null, 62, 58, 55, 55]),
      riffBar([[56,68], [60,72], [63,75], [63,75], [56,68], null, [56,68], [60,72], [63,75], [63,75]]),
      riffBar([[58,70], [62,74], [65,77], [65,77], [58,70], null, [62,74], [65,77], [70,82], [68,80]]),
      riffBar([[67,79], [63,75], [60,72], [60,72], [67,79], null, [67,79], [63,75], [60,72], [60,72]]),
      riffBar([[62,74], [58,70], [55,67], [55,67], [62,74], null, [62,74], [58,70], [55,67], [55,67]]),
    ], anotherDayBass),
  },
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    composer: 'Giai điệu dân gian Pháp',
    level: 'Cơ bản',
    stage: 0,
    description: 'Chơi giai điệu tay phải. Tìm quãng nhảy đầu tiên rồi theo các nốt đi xuống từng bậc.',
    tip: ['Dùng phím mốc khi nhảy', 'Nhìn nốt đầu và nốt thứ ba trong ô đầu tiên. Đặt ngón út ở phím đích trước khi bắt đầu câu.'],
    source: { name: 'Giai điệu Ah ! vous dirai-je, Maman · IMSLP', url: 'https://imslp.org/wiki/16_Variations_on_%27Ah%21_vous_dirai-je%2C_Maman%27_for_Keyboard_%28Vogler%2C_Georg_Joseph%29' },
    bars: [
      [[1,60],[1,60],[1,67],[1,67]], [[1,69],[1,69],[2,67]],
      [[1,65],[1,65],[1,64],[1,64]], [[1,62],[1,62],[2,60]],
      [[1,67],[1,67],[1,65],[1,65]], [[1,64],[1,64],[2,62]],
      [[1,67],[1,67],[1,65],[1,65]], [[1,64],[1,64],[2,62]],
      [[1,60],[1,60],[1,67],[1,67]], [[1,69],[1,69],[2,67]],
      [[1,65],[1,65],[1,64],[1,64]], [[1,62],[1,62],[2,60]],
    ],
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    composer: 'Ludwig van Beethoven',
    level: 'Cơ bản',
    stage: 0,
    description: 'Đoạn chủ đề chuyển sang Đô trưởng cho tay phải, có nốt chấm dôi và móc đơn.',
    tip: ['Nghe mẫu ở cuối câu', 'Nốt đen có chấm kéo dài một phách rưỡi. Nghe nốt ngắn ngay sau nó rồi thử gõ nhịp trước khi đánh.'],
    source: { name: 'Giao hưởng số 9, Op. 125 · IMSLP', url: 'https://imslp.org/wiki/Symphony_No.9_%28Beethoven%2C_Ludwig_van%29' },
    bars: [
      [[1,64],[1,64],[1,65],[1,67]], [[1,67],[1,65],[1,64],[1,62]],
      [[1,60],[1,60],[1,62],[1,64]], [[1.5,64],[.5,62],[2,62]],
      [[1,64],[1,64],[1,65],[1,67]], [[1,67],[1,65],[1,64],[1,62]],
      [[1,60],[1,60],[1,62],[1,64]], [[1.5,62],[.5,60],[2,60]],
    ],
  },
  {
    id: 'petzold-minuet',
    title: 'Minuet in G, BWV Anh. 114',
    composer: 'Christian Petzold',
    level: 'Trung cấp',
    stage: 0,
    meter: [3, 4],
    description: 'Bốn ô nhịp đầu của giai điệu, chuyển từ Sol trưởng sang Đô trưởng và bỏ nốt trang trí.',
    tip: ['Cảm nhận phách đầu của nhịp 3/4', 'Đếm 1–2–3 theo mẫu. Ở ô có nốt móc đơn, chia đều mỗi phách thành hai phần.'],
    source: { name: 'Minuet in G major, BWV Anh. 114 · IMSLP', url: 'https://imslp.org/wiki/Bach-bwv-anh-114_%28Bach%2C_Johann_Sebastian%29' },
    bars: [
      [[1,67],[.5,60],[.5,62],[.5,64],[.5,65]], [[1,67],[1,60],[1,60]],
      [[1,69],[.5,65],[.5,67],[.5,69],[.5,71]], [[1,72],[1,60],[1,60]],
    ],
  },
  {
    id: 'bach-prelude',
    title: 'Prelude in C, BWV 846',
    composer: 'Johann Sebastian Bach',
    level: 'Trung cấp',
    stage: 2,
    description: 'Bài tập hai tay chuyển soạn từ bốn ô nhịp hòa âm mở đầu, với hình rải đơn giản hơn bản gốc.',
    tip: ['Nhìn mẫu rải trong cả ô', 'Tay trái chơi nốt nền ở đầu mỗi ô. Nhìn hình đi lên và đi xuống của tay phải trước khi đổi hòa âm.'],
    source: { name: 'Prelude 1, BWV 846 · Mutopia Project', url: 'https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1-a4.pdf' },
    bars: [
      [[.5,64,48],[.5,67],[.5,72],[.5,67],[.5,64],[.5,67],[.5,72],[.5,67]],
      [[.5,62,48],[.5,65],[.5,69],[.5,65],[.5,62],[.5,65],[.5,69],[.5,65]],
      [[.5,62,59],[.5,67],[.5,71],[.5,65],[.5,62],[.5,67],[.5,71],[.5,65]],
      [[.5,64,48],[.5,67],[.5,72],[.5,67],[.5,64],[.5,67],[.5,72],[.5,67]],
    ],
  },
];
