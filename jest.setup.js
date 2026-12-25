/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-sound', () => {
  const Sound = jest.fn(() => ({
    setVolume: jest.fn(),
    play: jest.fn(),
    release: jest.fn(),
  }));
  Sound.setCategory = jest.fn();
  return Sound;
});
