const VISIBLE_LETTERS = 2;
const MASK = '***';

// Other people's emails are private, so the board shows only the start of each one.
function maskEmail(email) {
  const [name, domain] = email.split('@');
  const visible = name.length > VISIBLE_LETTERS ? VISIBLE_LETTERS : 1;
  return `${name.slice(0, visible)}${MASK}@${domain}`;
}

function byPointsThenCooks(first, second) {
  return second.points - first.points || second.cooks - first.cooks || first.email.localeCompare(second.email);
}

// Entries must already be sorted by points, highest first. Equal points share a rank.
function rankEntries(entries) {
  const firstIndexWithPoints = new Map();
  return entries.map((entry, index) => {
    const points = Number(entry.points);
    if (!firstIndexWithPoints.has(points)) {
      firstIndexWithPoints.set(points, index);
    }
    return {
      rank: firstIndexWithPoints.get(points) + 1,
      name: maskEmail(entry.email),
      cooks: Number(entry.cooks),
      points,
    };
  });
}

module.exports = { maskEmail, rankEntries, byPointsThenCooks };
