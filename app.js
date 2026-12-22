// BookDepository: книги, которые я хочу прочитать.
// Каждая книга показана обложкой. Если добавить фото, оно станет обложкой.

const startBooks = [
  // название, дата начала, время, прочитана ли
  ['Война и мир', '2026-08-20', '20:00', true],
  ['Мёртвые души', '2026-10-01', '18:30', true],
  ['Алхимик', '2026-11-10', '21:00', false],
  ['Остров сокровищ', '2026-12-05', '17:00', true],
  ['Дубровский', '2026-12-28', '19:00', false],
  ['Двенадцать стульев', '2027-01-15', '20:00', false]
];

const lab = new BookLab('nynaev.bookdepository', startBooks);

// Пары цветов для нарисованных обложек
const COLORS = [['#0b6572', '#f7c843'], ['#c2432a', '#7b1e3a'], ['#2c3a8c', '#ef6a4c'], ['#7b1e3a', '#e08a9b'], ['#3a5a1f', '#b9cf5a']];

new BookScreen(lab, (books, open) => {
  const tiles = books.map(book => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';

    const art = document.createElement('div');
    art.className = 'art p' + book.id % 3;
    const [a, b] = COLORS[book.id % COLORS.length];
    art.style.setProperty('--a', a);
    art.style.setProperty('--b', b);
    const title = document.createElement('b');
    title.textContent = bookTitle(book);
    if (title.textContent.length > 28) title.className = 'long';   // длинное название мельче
    art.append(title);
    if (book.photo) {
      const photo = new Image();
      photo.src = book.photo;
      photo.alt = bookTitle(book);
      art.append(photo);
    }

    const date = document.createElement('span');
    date.textContent = dateText(book.date, { day: 'numeric', month: 'long' });
    tile.append(art, date);
    if (book.read) {
      const mark = document.createElement('span');
      mark.className = 'yes';
      mark.textContent = 'Прочитана';
      tile.append(mark);
    }
    tile.onclick = () => open(book.id);
    return tile;
  });
  document.getElementById('covers').replaceChildren(...tiles);
});
