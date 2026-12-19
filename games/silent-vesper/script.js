// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv72';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv72';
export * from './src/contracts.js?v=sv72';
export * from './src/ballistics.js?v=sv72';
export * from './src/characters.js?v=sv72';
export * from './src/world-builders.js?v=sv72';
export * from './src/vcop-stage.js?v=sv72';
export * from './src/chase.js?v=sv72';
export * from './src/game.js?v=sv72';
export * from './src/vcop-nav.js?v=sv72';
