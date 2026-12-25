import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  calculateStreak,
  checkAchievements,
  getDefaultAchievements,
} from '../src/utils/achievements';

const exercise = (date: string, sets = 3, reps = 10) => ({
  id: date,
  date,
  sets,
  reps,
});

const setNow = (iso: string) =>
  jest.useFakeTimers({now: new Date(iso), doNotFake: ['nextTick']});

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.useRealTimers());

describe('calculateStreak', () => {
  const threeDays = ['2026-12-22', '2026-12-23', '2026-12-24'].map(date =>
    exercise(date),
  );

  test.each(['00:30', '12:00', '20:30', '21:30', '23:59'])(
    'mantiene la racha hasta ayer a las %s',
    time => {
      setNow(`2026-12-25T${time}:00-03:00`);
      expect(calculateStreak(threeDays)).toBe(3);
    },
  );

  test('se pierde al saltarse un día completo', () => {
    setNow('2026-12-26T00:30:00-03:00');
    expect(calculateStreak(threeDays)).toBe(0);
  });

  test('se corta en un día sin ejercicio', () => {
    setNow('2026-12-25T12:00:00-03:00');
    expect(
      calculateStreak([exercise('2026-12-22'), exercise('2026-12-24')]),
    ).toBe(1);
  });

  test('cuenta bien los días con cambio de hora en Chile', () => {
    setNow('2026-09-07T12:00:00-03:00');
    const days = ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-07'];
    expect(calculateStreak(days.map(date => exercise(date)))).toBe(4);
  });
});

describe('checkAchievements', () => {
  test('repara listas guardadas sin los logros de repeticiones', async () => {
    const oldList = getDefaultAchievements()
      .filter(a => !a.id.startsWith('reps_'))
      .map(a => (a.id === 'first_exercise' ? {...a, unlocked: true} : a));
    await AsyncStorage.setItem('abwheelAchievements', JSON.stringify(oldList));

    const {newAchievements} = await checkAchievements([
      exercise('2026-12-24', 10, 60),
    ]);

    expect(newAchievements.map(a => a.id)).toEqual(['reps_100', 'reps_500']);
    const saved = JSON.parse(
      (await AsyncStorage.getItem('abwheelAchievements')) as string,
    );
    expect(saved).toHaveLength(getDefaultAchievements().length);
  });
});
