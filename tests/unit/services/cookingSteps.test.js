const { splitSteps } = require('../../../src/services/cookingSteps');

describe('splitSteps', () => {
  test('returns no steps for missing or blank instructions', () => {
    expect(splitSteps(null)).toEqual([]);
    expect(splitSteps(undefined)).toEqual([]);
    expect(splitSteps('   ')).toEqual([]);
  });

  test('uses one step per line', () => {
    const steps = splitSteps('Chop the onion.\nFry it until soft.');
    expect(steps).toEqual([
      { number: 1, text: 'Chop the onion.' },
      { number: 2, text: 'Fry it until soft.' },
    ]);
  });

  test('splits a single paragraph into sentences', () => {
    const steps = splitSteps('Boil the dal. Add salt. Serve hot.');
    expect(steps.map((step) => step.text)).toEqual(['Boil the dal.', 'Add salt.', 'Serve hot.']);
  });

  test('removes numbers and bullets from the start of a line', () => {
    const steps = splitSteps('1. Boil water\n2) Add rice\n- Wait 10 minutes\n* Serve');
    expect(steps.map((step) => step.text)).toEqual(['Boil water', 'Add rice', 'Wait 10 minutes', 'Serve']);
  });

  test('skips blank lines and windows line endings', () => {
    const steps = splitSteps('Mix.\r\n\r\nBake.');
    expect(steps).toEqual([
      { number: 1, text: 'Mix.' },
      { number: 2, text: 'Bake.' },
    ]);
  });

  test('does not split a decimal number like 1.5 into two steps', () => {
    const steps = splitSteps('Add 1.5 cups of water and stir');
    expect(steps).toHaveLength(1);
  });
});
