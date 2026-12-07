import { photoScoreFromNotes } from '../shared/photo-score.mjs';

const storeName = 'songs';

async function photoRequest(databaseName, mode, action) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

async function validatePhoto(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error('Mỗi ảnh có thể nặng tối đa 12 MB.');
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
  } catch {
    throw new Error('Ảnh này không mở được. Hãy chọn tệp ảnh khác.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function mountPhotoLibrary({ username, play, playNote }) {
  const databaseName = `pianoob-personal-sheets-${username ?? 'local'}`;
  const request = (mode, action) => photoRequest(databaseName, mode, action);
  const byId = (id) => document.getElementById(id);
  const list = byId('photo-list');
  const editor = byId('photo-editor');
  const form = byId('photo-form');
  const status = byId('photo-status');
  const dialog = byId('photo-dialog');
  const image = byId('photo-preview');
  let openUrl;
  let edited;
  let saving = false;

  function noteButton(name, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = name;
    button.addEventListener('click', onClick);
    return button;
  }

  function preview(entry) {
    if (openUrl) URL.revokeObjectURL(openUrl);
    openUrl = URL.createObjectURL(entry.photo);
    image.src = openUrl;
    image.alt = `Sheet nhạc ${entry.title}`;
    byId('photo-preview-title').textContent = entry.title;
    dialog.showModal();
  }

  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    if (openUrl) URL.revokeObjectURL(openUrl);
    openUrl = undefined;
  });
  byId('photo-preview-close').addEventListener('click', () => dialog.close());
  const octaves = byId('photo-octave');
  const keyboard = byId('photo-note-pad');
  const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  for (const [offset, note] of notes.entries()) {
    keyboard.append(noteButton(note, 'quiet', () => playNote((Number(octaves.value) + 1) * 12 + offset)));
  }

  function edit(entry) {
    edited = entry;
    form.reset();
    byId('photo-title').value = entry?.title ?? '';
    byId('photo-notes').value = entry?.notes ?? '';
    byId('photo-file').required = !entry;
    byId('photo-save').textContent = entry ? 'Lưu thay đổi' : 'Lưu bài';
    byId('photo-cancel').hidden = !entry;
    status.textContent = '';
    if (entry) {
      editor.open = true;
      byId('photo-title').focus();
    }
  }

  async function refresh() {
    try {
      const entries = await request('readonly', (store) => store.getAll());
      list.replaceChildren();
      for (const entry of entries) {
        const card = document.createElement('article');
        card.className = 'card song-card';
        const title = document.createElement('h3');
        title.textContent = entry.title;
        const actions = document.createElement('div');
        actions.className = 'song-actions';
        if (entry.score) {
          actions.append(noteButton('Luyện bản này', 'primary', () => play({
            ...entry.score, id: entry.id, title: entry.title, photo: entry.photo, revision: entry.updatedAt,
            composer: 'Thư viện của bạn', level: 'Tay phải',
            description: 'Luyện theo chuỗi nốt bạn đã nhập. Mở ảnh để đối chiếu sheet gốc.',
            tip: ['Tập từng cột', 'Đọc nốt trên khuông và tìm phím tương ứng. Có thể bật tên nốt hoặc mở ảnh để đối chiếu.'],
          })));
        }
        actions.append(
          noteButton('Mở ảnh', 'quiet', () => preview(entry)),
          noteButton('Sửa', 'quiet', () => edit(entry)),
          noteButton('Xóa', 'quiet', async () => {
            if (!window.confirm(`Xóa “${entry.title}” khỏi thư viện trên thiết bị này?`)) return;
            try {
              await request('readwrite', (store) => store.delete(entry.id));
              if (edited?.id === entry.id) edit(null);
              await refresh();
            } catch {
              status.textContent = 'Chưa xóa được bài. Hãy thử lại.';
            }
          }),
        );
        card.append(title, actions);
        list.append(card);
      }
    } catch {
      status.textContent = 'Trình duyệt chưa cho phép lưu ảnh trên thiết bị này.';
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving) return;
    saving = true;
    byId('photo-save').disabled = true;
    status.textContent = '';
    try {
      const title = byId('photo-title').value.trim();
      const file = byId('photo-file').files[0];
      const photo = file || edited?.photo;
      const notes = byId('photo-notes').value;
      if (!title || !photo) throw new Error('Nhập tên bài và chọn ảnh sheet.');
      if (file) await validatePhoto(file);
      const score = photoScoreFromNotes(notes);
      const id = edited?.id ?? `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      try {
        await request('readwrite', (store) => store.put({ id, title, photo, notes, score, updatedAt: Date.now() }));
      } catch {
        throw new Error('Chưa lưu được bài. Kiểm tra dung lượng và quyền lưu dữ liệu của trình duyệt.');
      }
      edit(null);
      status.textContent = 'Đã lưu bài trên thiết bị này.';
      await refresh();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      saving = false;
      byId('photo-save').disabled = false;
    }
  });
  byId('photo-cancel').addEventListener('click', () => edit(null));
  return { refresh, preview };
}
