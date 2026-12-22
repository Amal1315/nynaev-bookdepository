// Логика BookDepository по методичке: книги, их хранение, отчёт и фото обложки.
// Как выглядит список, решают style.css и app.js.

/* Все книги. В методичке это класс BookLab с базой SQLite, здесь память браузера */
class BookLab {
  constructor(storageName, startBooks) {
    this.storageName = storageName;
    const saved = localStorage.getItem(storageName);
    this.books = saved ? JSON.parse(saved) : startBooks.map(([title, date, time, read], i) =>
      ({ id: i + 1, title, date, time, read, photo: '' }));
  }

  save() {
    localStorage.setItem(this.storageName, JSON.stringify(this.books));
  }

  get(id) {
    return this.books.find(book => book.id === id);
  }

  add() {
    const id = Math.max(0, ...this.books.map(book => book.id)) + 1;
    const today = new Date().toLocaleDateString('sv');   // вид 2026-12-22
    this.books.push({ id, title: '', date: today, time: '18:00', read: false, photo: '' });
    this.save();
    return id;
  }

  update(id, changes) {
    const book = this.get(id);
    const before = { ...book };
    Object.assign(book, changes);
    try {
      this.save();
    } catch {
      Object.assign(book, before);   // память браузера кончилась, возвращаем как было
      alert('Не хватает памяти для фото. Удалите фото у другой книги.');
    }
  }

  remove(id) {
    this.books = this.books.filter(book => book.id !== id);
    this.save();
  }

  // Соседняя книга: step = 1 следующая, step = -1 предыдущая
  near(id, step) {
    const place = this.books.findIndex(book => book.id === id);
    return this.books[place + step];
  }
}

/* ---------- Тексты ---------- */
const bookTitle = book => book.title.trim() || 'Без названия';

function countText(n) {
  const tail = n % 100 > 10 && n % 100 < 20 ? 0 : n % 10;
  return `${n} ${tail === 1 ? 'книга' : tail > 1 && tail < 5 ? 'книги' : 'книг'}`;
}

function dateText(date, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return date ? new Date(date + 'T12:00').toLocaleDateString('ru-RU', options) : 'без даты';
}

function reportText(book) {
  const day = dateText(book.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const when = [day, book.time].filter(Boolean).join(', ').replace(/\.$/, '');   // без двух точек подряд
  return `«${bookTitle(book)}». Книга была запланирована к прочтению: ${when}. `
    + (book.read ? 'Книга прочитана.' : 'Книга не прочитана.');
}

/* Открывает список программ телефона, через которые можно отправить отчёт */
async function sendReport(book) {
  const title = 'BookDepository: отчёт о прочтении';
  const text = reportText(book);
  if (navigator.share) {
    try { await navigator.share({ title, text }); } catch { /* отправку отменили */ }
  } else {
    location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
  }
}

/* Уменьшает фото, чтобы оно поместилось в память браузера */
async function shrinkPhoto(file) {
  const picture = new Image();
  picture.src = URL.createObjectURL(file);
  await picture.decode();
  const scale = Math.min(1, 640 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(picture.src);
  return canvas.toDataURL('image/jpeg', 0.75);
}

/* ---------- Два экрана: список книг и одна книга ---------- */
// Открытая книга записана в конце адреса: #book-3
class BookScreen {
  constructor(lab, drawList) {
    this.lab = lab;
    this.drawList = drawList;   // рисует список, у каждого приложения своя
    this.book = null;
    const $ = id => document.getElementById(id);
    this.$ = $;
    const form = $('book');

    $('new').onclick = () => this.open(lab.add());
    $('back').onclick = () => { location.hash = ''; };
    $('prev').onclick = () => this.turn(-1);
    $('next').onclick = () => this.turn(1);
    $('report').onclick = () => sendReport(this.book);
    $('toggleCount').onclick = () => {
      $('count').hidden = !$('count').hidden;
      this.drawToggle();
    };
    $('delete').onclick = () => {
      if (!confirm(`Удалить книгу «${bookTitle(this.book)}»?`)) return;
      lab.remove(this.book.id);
      location.hash = '';
    };

    // Каждое изменение сохраняется сразу, отдельной кнопки нет
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', event => {
      const { name, type, checked, value } = event.target;
      if (name) lab.update(this.book.id, { [name]: type === 'checkbox' ? checked : value });
    });

    // Фото с камеры и фото из галереи
    for (const id of ['camera', 'gallery']) {
      $(id).addEventListener('change', async event => {
        const [file] = event.target.files;
        event.target.value = '';
        if (!file) return;
        try {
          lab.update(this.book.id, { photo: await shrinkPhoto(file) });
        } catch {
          alert('Не удалось открыть это фото. Выберите другое.');
        }
        this.drawPhoto();
      });
    }
    $('photoButton').onclick = () => $('zoom').showModal();
    $('zoom').onclick = () => $('zoom').close();

    // Листание книг пальцем
    let startX = 0, startY = 0;
    form.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    form.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)) this.turn(dx < 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('hashchange', () => this.route());
    this.route();
  }

  open(id) { location.hash = 'book-' + id; }

  turn(step) {
    const book = this.lab.near(this.book.id, step);
    if (book) location.replace('#book-' + book.id);   // «Назад» после листания ведёт сразу в список
  }

  route() {
    const { $, lab } = this;
    this.book = lab.get(Number(location.hash.replace('#book-', '')));
    $('listScreen').hidden = Boolean(this.book);
    $('bookScreen').hidden = !this.book;
    if ($('zoom').open) $('zoom').close();
    scrollTo(0, 0);
    if (this.book) this.drawBook();
    else this.drawBooks();
  }

  drawBooks() {
    const { $, lab } = this;
    $('count').textContent = countText(lab.books.length);
    $('empty').hidden = lab.books.length > 0;
    this.drawToggle();
    this.drawList(lab.books, id => this.open(id));
  }

  drawToggle() {
    this.$('toggleCount').textContent = this.$('count').hidden ? 'Показать подзаголовок' : 'Скрыть подзаголовок';
  }

  drawBook() {
    const { $, lab, book } = this;
    const { title, date, time, read } = $('book').elements;
    title.value = book.title;
    date.value = book.date;
    time.value = book.time;
    read.checked = book.read;
    $('position').textContent = `${lab.books.indexOf(book) + 1} из ${lab.books.length}`;
    $('prev').disabled = !lab.near(book.id, -1);
    $('next').disabled = !lab.near(book.id, 1);
    this.drawPhoto();
    if (!book.title) title.focus();
  }

  drawPhoto() {
    const { $, book } = this;
    $('photoButton').hidden = !book.photo;
    $('noPhoto').hidden = Boolean(book.photo);
    if (book.photo) $('photo').src = $('bigPhoto').src = book.photo;
  }
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
