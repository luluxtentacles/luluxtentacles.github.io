// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv20';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv20';
export * from './src/contracts.js?v=sv20';
export * from './src/ballistics.js?v=sv20';
export * from './src/characters.js?v=sv20';
export * from './src/world-builders.js?v=sv20';
export * from './src/game.js?v=sv20';
