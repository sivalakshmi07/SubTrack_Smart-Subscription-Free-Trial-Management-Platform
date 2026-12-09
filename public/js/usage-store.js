// Shared storage for the answers to the dashboard questions
// "Have you used X in the last 7 days?".
// For now the answers live in the browser (localStorage). Later this file will
// call the backend instead (POST and GET /api/usage), and nothing else changes.

const UsageStore = (function () {
  const KEY = 'subtrack_usage_checks';

  function todayText() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  // Read the saved answers. Anything that looks wrong is ignored.
  function load() {
    try {
      const list = JSON.parse(localStorage.getItem(KEY));
      if (!Array.isArray(list)) return [];
      return list.filter((c) =>
        c && typeof c.subId === 'number' &&
        (c.answer === 'yes' || c.answer === 'no') &&
        /^\d{4}-\d{2}-\d{2}$/.test(c.date)
      );
    } catch (error) {
      return [];
    }
  }

  function save(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (error) {
      // storage is full or blocked: the app still works, answers are just not kept
    }
  }

  // answer is 'yes' or 'no'
  function add(subId, answer) {
    const list = load();
    const check = { id: String(Date.now()), subId: subId, answer: answer, date: todayText(), time: Date.now() };
    list.push(check);
    save(list);
    return check;
  }

  function remove(id) {
    save(load().filter((c) => c.id !== id));
  }

  // For testing: UsageStore.clear() in the browser console, then refresh
  function clear() {
    save([]);
  }

  return { load, add, remove, clear };
})();