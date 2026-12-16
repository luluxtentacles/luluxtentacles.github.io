// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv26';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv26';
export * from './src/contracts.js?v=sv26';
export * from './src/ballistics.js?v=sv26';
export * from './src/characters.js?v=sv26';
export * from './src/world-builders.js?v=sv26';
export * from './src/game.js?v=sv26';
