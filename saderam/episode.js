export const start = 3000;
export const caps = [20, 30, 50];
export function limits(points, i) {
  const cap = caps[Math.floor(i / 5)];
  return { min: Math.ceil(points * 5 / 100), max: Math.floor(points * cap / 100), cap };
}
export function change(points, i, bet, correct) {
  if (bet === null) return 0;
  const [answer, amount] = bet;
  const {min, max} = limits(points, i);
  if (![1,2].includes(answer) || !Number.isInteger(amount) || amount < min || amount > max)
    throw Error('Nederīga likme. Jautājums Nr. ' + (i + 1));
  return answer === correct ? amount : -amount;
}

export function standings(data) {
  if (data.rounds.length !== 15 || data.names.length !== 3) throw Error('Nepilnīgi dati');
  const scores = data.names.map(() => start);
  return data.rounds.map(([correct,...bets],i) => {
    if (![1,2].includes(correct) || bets.length !== 3) throw Error('Nepilnīgi dati');
    return bets.map((bet,j) => {
      const delta = change(scores[j],i,bet,correct);
      scores[j] += delta;
      return {name:data.names[j], points:scores[j], delta};
    });
  });
}
