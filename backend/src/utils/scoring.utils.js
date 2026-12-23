export const calculateOvers = (legalBalls) => {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;

  return `${overs}.${balls}`;
};

export const calculateRunRate = (runs, legalBalls) => {
  if (legalBalls === 0) return "0.00";

  return ((runs * 6) / legalBalls).toFixed(2);
};