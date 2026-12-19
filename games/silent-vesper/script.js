// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv86';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv86';
export * from './src/contracts.js?v=sv86';
export * from './src/ballistics.js?v=sv86';
export * from './src/characters.js?v=sv86';
export * from './src/world-builders.js?v=sv86';
export * from './src/vcop-stage.js?v=sv86';
export * from './src/chase.js?v=sv86';
export * from './src/game.js?v=sv86';
export * from './src/vcop-nav.js?v=sv86';
