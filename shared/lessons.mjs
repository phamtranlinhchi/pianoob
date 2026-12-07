export const stages = [
  {
    name: 'Tay phải', weeks: 'Tuần 1–4', icon: '♪',
    goal: 'Tìm nốt mốc và theo hướng đi của giai điệu trên khóa Sol.',
  },
  {
    name: 'Tay trái', weeks: 'Tuần 5–8', icon: '♩',
    goal: 'Tập khóa Fa và dùng tay trái giữ nốt nền đều.',
  },
  {
    name: 'Hai tay', weeks: 'Tuần 9–12', icon: '♫',
    goal: 'Đọc hai khuông theo cùng trục thời gian và ghép từng ô nhịp.',
  },
];

// A measure is a list of [beats, right-hand MIDI note, left-hand MIDI note].
export const lessons = [
  { stage: 0, title: 'Ba phím đầu tiên', description: 'Đặt ba ngón đầu tay phải lên ba phím trắng bắt đầu từ Đô giữa.',
    tip: ['Lấy Đô giữa làm mốc', 'Đô giữa nằm ngay dưới khuông trên, có một vạch kẻ phụ. Tìm phím trắng bên trái cụm hai phím đen rồi đặt ngón cái vào đó.'],
    bars: [[[1,60],[1,62],[1,64],[1,62]], [[1,60],[1,64],[1,62],[1,60]]] },
  { stage: 0, title: 'Lên và xuống từng bậc', description: 'Giữ tay ở vị trí cũ. Dùng thêm ngón áp út và ngón út để mở rộng lên năm phím.',
    tip: ['Đọc hướng trước', 'Nốt đi từ dòng lên khe kế bên thì ngón chuyển sang phím trắng ngay bên phải. Nốt đi xuống thì chuyển sang trái.'],
    bars: [[[1,60],[1,62],[1,64],[1,65]], [[1,67],[1,65],[1,64],[1,62]], [[2,60],[2,60]]] },
  { stage: 0, title: 'Bước liền và bước cách', description: 'Quan sát khoảng cách giữa hai nốt trước khi chuyển ngón.',
    tip: ['Nhìn dòng và khe', 'Hai nốt trên hai dòng liền nhau cách một phím trắng trong bài này. Từ ngón cái, thử nhảy thẳng đến ngón giữa.'],
    bars: [[[1,60],[1,64],[1,67],[1,64]], [[1,62],[1,65],[1,64],[1,62]], [[2,60],[2,64]]] },
  { stage: 0, title: 'Giai điệu bốn ô nhịp', description: 'Nghe mẫu rồi đánh chậm. Nốt rỗng giữ hai phách, nốt đen giữ một phách.',
    tip: ['Nhìn trước một nốt', 'Khi ngón đang giữ nốt dài, hãy nhìn vị trí nốt kế tiếp.'],
    bars: [[[1,64],[1,62],[1,60],[1,62]], [[1,64],[1,64],[2,67]], [[1,65],[1,64],[1,62],[1,64]], [[2,62],[2,60]]] },
  { stage: 1, title: 'Mốc đầu tiên ở khóa Fa', description: 'Tìm Đô thấp hơn Đô giữa một quãng tám. Đặt ngón út tay trái lên phím đó.',
    tip: ['Đô thấp nằm trong khe', 'Đô của bài này nằm ở khe thứ hai từ dưới lên trên khuông khóa Fa. Đặt ngón áp út và ngón giữa lên hai phím trắng kế bên.'],
    bars: [[[1,null,48],[1,null,50],[1,null,52],[1,null,50]], [[1,null,48],[1,null,52],[1,null,50],[1,null,48]]] },
  { stage: 1, title: 'Năm phím tay trái', description: 'Mở rộng đến ngón cái. Giữ cổ tay thả lỏng khi đổi ngón.',
    tip: ['Tay trái đi lên về phía ngón cái', 'Khi nốt cao dần, tay trái đi từ ngón út qua các ngón còn lại đến ngón cái.'],
    bars: [[[1,null,48],[1,null,50],[1,null,52],[1,null,53]], [[1,null,55],[1,null,53],[1,null,52],[1,null,50]], [[2,null,48],[2,null,55]]] },
  { stage: 1, title: 'Nốt nền hai phách', description: 'Nghe mẫu để cảm nhận nốt nền đổi sau mỗi hai phách.',
    tip: ['Dùng hai mốc', 'Đặt ngón út ở Đô và ngón cái ở Sol. Cảm nhận khoảng cách giữa hai mốc dưới tay.'],
    bars: [[[2,null,48],[2,null,55]], [[2,null,48],[2,null,55]], [[2,null,53],[2,null,55]], [[2,null,48],[2,null,48]]] },
  { stage: 1, title: 'Đọc một câu khóa Fa', description: 'Nhìn hình đi lên, đi xuống và lặp lại của cả câu trước khi đánh.',
    tip: ['Tìm hình giống nhau', 'Nếu hai nốt cùng nằm trên một dòng, cứ giữ ngón ở vị trí cũ và bấm lại.'],
    bars: [[[1,null,48],[1,null,52],[1,null,53],[1,null,55]], [[2,null,53],[2,null,52]], [[1,null,50],[1,null,53],[1,null,52],[1,null,50]], [[2,null,48],[2,null,48]]] },
  { stage: 2, title: 'Hai khuông, cùng phách', description: 'Bấm cặp nốt cùng cột. Bạn có thể bấm cùng lúc hoặc lần lượt để tìm từng phím.',
    tip: ['Đọc dọc theo cột', 'So khuông trên với khuông dưới tại cùng một thời điểm. Khi tập trên đàn, thử để hai phím chạm xuống cùng lúc.'],
    bars: [[[2,60,48],[2,62,48]], [[2,64,48],[2,62,48]], [[2,60,48],[2,60,48]]] },
  { stage: 2, title: 'Tay trái đổi nốt nền', description: 'Tay phải chơi giai điệu ngắn. Tay trái đổi giữa hai phím mốc.',
    tip: ['Ghép từng cặp', 'Nhìn xem tay nào đổi vị trí và tay nào lặp lại. Luyện vài cặp liền nhau trước khi đi tiếp.'],
    bars: [[[2,60,48],[2,64,48]], [[2,62,55],[2,67,55]], [[2,64,48],[2,60,48]]] },
  { stage: 2, title: 'Đổi tay trong một ô nhịp', description: 'Mỗi tay chơi xen kẽ với khoảng nghỉ. Xem dấu lặng trên khuông của tay còn lại.',
    tip: ['Để tay chờ trên phím', 'Khi thấy dấu lặng, để tay đó thả lỏng trên vị trí sẵn sàng.'],
    bars: [[[1,60],[1,null,48],[1,62],[1,null,48]], [[1,64],[1,null,55],[1,62],[1,null,55]], [[2,60,48],[2,60,48]]] },
  { stage: 2, title: 'Bản nhạc đầu tiên', description: 'Chơi hết bốn ô nhịp rồi nghe mẫu lại để tự so nhịp và độ dài nốt.',
    tip: ['Giữ nhịp khi tập trên đàn', 'Đếm đều 1–2–3–4. Nếu hay dừng ở một ô nhịp, tập riêng ô đó rồi ghép thêm ô trước nó.'],
    bars: [[[1,60,48],[1,62,48],[1,64,48],[1,67,48]], [[2,65,53],[2,64,53]], [[1,62,55],[1,65,55],[1,64,55],[1,62,55]], [[2,60,48],[2,60,48]]] },
];

export const naturalPitches = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
const shortcuts = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'];
const extendedShortcuts = 'ASDFGHJKLQWERTYUIOPZXCVBNM';
const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const diatonicOffsets = [0, 2, 4, 5, 7, 9, 11];
export const pitchClassName = (pitch, spellings) => spellings?.[pitch] ?? noteNames[pitch % 12];
export const pitchName = (pitch, spellings) => `${pitchClassName(pitch, spellings)}${Math.floor(pitch / 12) - 1}`;
export const diatonicIndex = (pitch) => Math.floor(pitch / 12) * 7 + diatonicOffsets.indexOf(pitch % 12);

export function keyboardFor(stage, range, firstShortcut = 0) {
  const whiteNotes = range
    ? Array.from({ length: range[1] - range[0] + 3 }, (_, index) => range[0] - 1 + index)
        .filter((pitch) => diatonicOffsets.includes(pitch % 12))
    : naturalPitches.filter((pitch) => stage === 2 || (stage === 0 ? pitch >= 60 : pitch <= 60));
  return whiteNotes.flatMap((pitch, index) => {
    const white = { pitch, shortcut: range ? extendedShortcuts[firstShortcut + index] : shortcuts[naturalPitches.indexOf(pitch)] };
    return whiteNotes[index + 1] === pitch + 2 ? [white, { pitch: pitch + 1, black: true }] : [white];
  });
}
