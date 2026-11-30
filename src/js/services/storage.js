const CHALLENGE_KEY = "ptp_reading_challenge";
const BOOKS_KEY = "ptp_books";

export function startReadingChallenge(durationDays = 365, bookGoal = 20) {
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
    const msPerDay = 1000 * 60 * 60 * 24;
    const diffMs = new Date(data.endDate).getTime() - Date.now();
    const daysLeft = Math.max(0, Math.ceil(diffMs / msPerDay));

    return {
      daysLeft,
      isCompleted: daysLeft === 0,
      bookGoal: Number(data.bookGoal) || 20
    };
  } catch {
    localStorage.removeItem(CHALLENGE_KEY);
    return null;
  }
}

