function calculateCookPoints({ hasPhoto, isNewDish }, pointRules) {
  if (typeof hasPhoto !== 'boolean' || typeof isNewDish !== 'boolean') {
    throw new TypeError('hasPhoto and isNewDish must be true or false');
  }
  let points = pointRules.basePoints;
  if (hasPhoto) {
    points += pointRules.photoBonus;
  }
  if (isNewDish) {
    points += pointRules.newDishBonus;
  }
  return points;
}

function levelForPoints(totalPoints, levels) {
  if (!Number.isInteger(totalPoints) || totalPoints < 0) {
    throw new RangeError('Points must be a whole number of 0 or more');
  }
  const reachedIndex = levels.findLastIndex((level) => totalPoints >= level.minPoints);
  const next = levels[reachedIndex + 1];
  if (!next) {
    return { name: levels[reachedIndex].name, nextLevel: null, pointsToNext: 0 };
  }
  return { name: levels[reachedIndex].name, nextLevel: next.name, pointsToNext: next.minPoints - totalPoints };
}

module.exports = { calculateCookPoints, levelForPoints };
