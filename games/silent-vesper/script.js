// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv83';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv83';
export * from './src/contracts.js?v=sv83';
export * from './src/ballistics.js?v=sv83';
export * from './src/characters.js?v=sv83';
export * from './src/world-builders.js?v=sv83';
export * from './src/vcop-stage.js?v=sv83';
export * from './src/chase.js?v=sv83';
export * from './src/game.js?v=sv83';
export * from './src/vcop-nav.js?v=sv83';
