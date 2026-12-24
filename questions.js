// Produce three short, untimed questions. Math always reads left to right.
const Questions = (() => {
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function choices(answer) {
    const start = Math.min(8, Math.max(0, answer - pick([0, 1, 2])));
    const options = [start, start + 1, start + 2];
    return [options.splice(Math.floor(Math.random() * 3), 1)[0],
      ...(Math.random() < 0.5 ? options : options.reverse())];
  }

  function fact(kind, a, b) {
    return {kind, a, b, answer: kind === 'add' ? a + b : a - b};
  }

  function lesson(number, level) {
    if (level === 1) {
      return [
        {kind: 'match', answer: number},
        {kind: number ? 'touch' : 'zero', answer: number},
        {kind: 'count', answer: number}
      ];
    }

    // Start with the selected number, then vary the answer so the child
    // has to count. The first few tiles stay within five.
    const kind = level === 2 ? 'add' : 'take';
    const limit = Math.min(10, Math.max(5, number + 2));
    const first = level === 2
      ? fact(kind, number, number === 10 ? 0 : 1)
      : fact(kind, number, number === 0 ? 0 : 1);
    const round = [first];
    const pool = [];
    for (let a = 1; a <= limit; a++) {
      for (let b = 1; b <= 3; b++) {
        const item = fact(kind, a, b);
        if (item.answer >= 0 && item.answer <= limit) pool.push(item);
      }
    }
    while (round.length < 3) {
      const unused = pool.filter(q => !round.some(prev => prev.answer === q.answer));
      const near = unused.filter(q => q.a === number || q.answer === number);
      round.push(pick(near.length ? near : unused));
    }
    return round;
  }

  function practice() {
    const a = pick([1, 2, 3, 4, 5]);
    return [
      {kind: 'count', answer: pick([0, 1, 2, 3, 4, 5])},
      fact('add', pick([1, 2, 3]), pick([1, 2])),
      fact('take', a, pick([1, Math.min(2, a)]))
    ];
  }
  return {lesson, practice, choices};
})();
