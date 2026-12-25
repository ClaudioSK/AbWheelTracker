// Zona horaria fija al oeste de UTC, para detectar errores de fechas locales
process.env.TZ = 'America/Santiago';

module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native(-.*)?|@react-native(-community)?|@react-navigation)/)',
  ],
};
