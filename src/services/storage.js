const CHALLENGE_KEY = "ptp_reading_challenge";
const BOOKS_KEY = "ptp_books";
const LOG_KEY = "ptp_reading_log";
export function hasStartedChallenge(){return Boolean(getChallengeStatus());}
function localDay(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
function readingLog(){try{const data=JSON.parse(localStorage.getItem(LOG_KEY)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch{return {};}}
export function getActivityStats(){const logs=readingLog(), today=localDay();let weeklyPages=0,streak=0;const day=new Date();for(let i=0;i<7;i++){weeklyPages+=Math.max(0,Number(logs[localDay(day)])||0);day.setDate(day.getDate()-1);}const cursor=new Date();if(!Number(logs[today]))cursor.setDate(cursor.getDate()-1);while(Number(logs[localDay(cursor)])>0&&streak<366){streak++;cursor.setDate(cursor.getDate()-1);}return {todayPages:Math.max(0,Number(logs[today])||0),weeklyPages,streak};}

export function startReadingChallenge(durationDays = 365, bookGoal = 20) {
  if (hasStartedChallenge()) return getChallengeStatus();
  durationDays=Math.max(1, Math.min(730, Math.floor(Number(durationDays)||365)));
  bookGoal=Math.max(1, Math.min(200, Math.floor(Number(bookGoal)||20)));
  const now = new Date();
  const endDate = new Date(now);
  endDate.setDate(now.getDate() + durationDays);

  const payload = {
    startedAt: now.toISOString(),
    endDate: endDate.toISOString(),
    durationDays,
    bookGoal
  };

  localStorage.setItem(CHALLENGE_KEY, JSON.stringify(payload));
  window.dispatchEvent(new CustomEvent("ptp:books-updated"));
  return payload;
}

export function getChallengeStatus() {
  const raw = localStorage.getItem(CHALLENGE_KEY);
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);
    if (!data || !Number.isFinite(Date.parse(data.startedAt)) || !Number.isFinite(Date.parse(data.endDate))) return null;
    const msPerDay = 1000 * 60 * 60 * 24;
    const diffMs = new Date(data.endDate).getTime() - Date.now();
    const daysLeft = Math.max(0, Math.ceil(diffMs / msPerDay));

    return {
      startedAt:data.startedAt,
      endDate:data.endDate,
      durationDays: Number(data.durationDays)||365,
      daysLeft,
      isCompleted: daysLeft === 0,
      bookGoal: Number(data.bookGoal) || 20
    };
  } catch {
    localStorage.removeItem(CHALLENGE_KEY);
    return null;
  }
}

export function getBooks() {
  const raw = localStorage.getItem(BOOKS_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBooks(books) {
  if (!hasStartedChallenge()) return false;
  localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  window.dispatchEvent(new CustomEvent("ptp:books-updated", { detail: books }));
  return true;
}

export function evaluateBookCompletion(book) {
  const totalPages = Math.max(0, Number(book.totalPages) || 0);
  const rawCurrentPage = Math.max(0, Number(book.currentPage) || 0);
  const chapters = Array.isArray(book.chapters) ? book.chapters : [];

  const allChaptersDone =
    chapters.length > 0 && chapters.every((ch) => Boolean(ch.completed));

  // If all chapters are checked and totalPages is 0, adopt rawCurrentPage if positive.
  const effectiveTotalPages =
    allChaptersDone && totalPages === 0 ? rawCurrentPage : totalPages;

  const lastPageReached =
    effectiveTotalPages > 0 && rawCurrentPage >= effectiveTotalPages;

  const isCompleted = allChaptersDone || lastPageReached;
  const clampedPage =
    lastPageReached && effectiveTotalPages > 0
      ? effectiveTotalPages
      : rawCurrentPage;

  return {
    ...book,
    totalPages: effectiveTotalPages,
    currentPage: clampedPage,
    completed: isCompleted,
    completedAt: isCompleted
      ? book.completedAt || new Date().toISOString()
      : null
  };
}

export function logBookPage(bookId, nextPageInput) {
  if (!hasStartedChallenge()) return null;
  const book=getBooks().find(b=>b.id===bookId);
  if(!book)return null;
  const number=Number(nextPageInput);
  if(!Number.isFinite(number)||number<0)return null;
  const total=Math.max(0,Number(book.totalPages)||0);
  const nextPage=total>0?Math.min(total,Math.floor(number)):Math.floor(number);
  const delta=Math.max(0,nextPage-(Number(book.currentPage)||0));
  if(delta>0){const log=readingLog(),day=localDay();log[day]=(Number(log[day])||0)+delta;localStorage.setItem(LOG_KEY,JSON.stringify(log));}
  return updateBookEntry(bookId,{currentPage:nextPage,lastReadAt:new Date().toISOString()});
}

export function updateBookEntry(bookId, updaterFn) {
  if (!hasStartedChallenge()) return null;
  const books = getBooks();
  let updatedItem = null;

  const nextBooks = books.map((book) => {
    if (book.id !== bookId) return book;
    const patched =
      typeof updaterFn === "function"
        ? updaterFn({ ...book })
        : { ...book, ...updaterFn };
    updatedItem = evaluateBookCompletion(patched);
    return updatedItem;
  });

  saveBooks(nextBooks);
  return updatedItem;
}

export function removeBookEntry(bookId) {
  if (!hasStartedChallenge()) return false;
  const books = getBooks().filter((book) => book.id !== bookId);
  return saveBooks(books);
}

export function getActiveReadingBooks() {
  return getBooks().filter((book) => !book.completed);
}

export function getFinishedReadingBooks() {
  return getBooks().filter((book) => Boolean(book.completed));
}

export function getReadingStats(defaultBookGoal = 20) {
  const allBooks = getBooks();
  const challenge = getChallengeStatus();
  const bookGoal = challenge?.bookGoal ?? defaultBookGoal;

  const finishedCount = allBooks.filter((b) => Boolean(b.completed)).length;
  const totalPagesRead = allBooks.reduce(
    (sum, b) => sum + Math.max(0, Number(b.currentPage) || 0),
    0
  );
  const remainingSlots = Math.max(0, bookGoal - allBooks.length);
  const daysLeft = challenge ? challenge.daysLeft : 0;

  return {
    finishedCount,
    bookGoal,
    totalPagesRead,
    remainingSlots,
    daysLeft
  };
}

function normalizeBookKey(book) {
  if (book.editionKey) return `ed:${String(book.editionKey).trim().toLowerCase()}`;
  if (book.workKey) return `wk:${String(book.workKey).trim().toLowerCase()}`;
  const title = String(book.title || "").trim().toLowerCase();
  const author = String(book.author || "").trim().toLowerCase();
  return `ta:${title}::${author}`;
}

export function isBookInStorage(candidate) {
  const targetKey = normalizeBookKey(candidate);
  const title = String(candidate.title || "").trim().toLowerCase();
  const author = String(candidate.author || "").trim().toLowerCase();

  return getBooks().some((existing) => {
    if (normalizeBookKey(existing) === targetKey) return true;
    const exTitle = String(existing.title || "").trim().toLowerCase();
    const exAuthor = String(existing.author || "").trim().toLowerCase();
    return Boolean(title) && exTitle === title && exAuthor === author;
  });
}

export function createBookEntry({
  title,
  author = "Unknown Author",
  totalPages = 0,
  currentPage = 0,
  chapters = [],
  coverUrl = null,
  workKey = null,
  editionKey = null,
  chapterSource = null,
  isbn = null,
  publishYear = null
}) {
  if (!hasStartedChallenge()) return null;
  const books = getBooks();
  const candidate = { title, author, workKey, editionKey };

  const existing =
    books.find((b) => normalizeBookKey(b) === normalizeBookKey(candidate)) ||
    books.find(
      (b) =>
        String(b.title || "").trim().toLowerCase() ===
          String(title || "").trim().toLowerCase() &&
        String(b.author || "").trim().toLowerCase() ===
          String(author || "").trim().toLowerCase()
    );

  if (existing) {
    return existing;
  }

  if (books.length >= getChallengeStatus().bookGoal) return null;
  const normalizedChapters = (Array.isArray(chapters) ? chapters : []).map((ch, i) => ({
    id:
      ch.id ||
      `ch-${i + 1}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: String(ch.title || `Chapter ${i + 1}`).trim(),
    completed: Boolean(ch.completed),
    sourceUrl: typeof ch.sourceUrl==='string' && /^https:\/\//i.test(ch.sourceUrl) ? ch.sourceUrl : null
  }));

  const newBook = evaluateBookCompletion({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title: String(title || "Untitled Book").trim(),
    author: String(author || "Unknown Author").trim(),
    totalPages: Math.max(0, Number(totalPages) || 0),
    currentPage: Math.max(0, Number(currentPage) || 0),
    chapters: normalizedChapters,
    coverUrl: coverUrl || null,
    workKey: workKey || null,
    editionKey: editionKey || null,
    chapterSource,
    isbn,
    publishYear,
    createdAt: new Date().toISOString()
  });

  saveBooks([...books, newBook]);
  return newBook;
}

export function getCompletedBooks() {
  return getFinishedReadingBooks().sort((a, b) =>
    String(b.completedAt || "").localeCompare(String(a.completedAt || ""))
  );
}