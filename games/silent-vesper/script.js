// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv46';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv46';
export * from './src/contracts.js?v=sv46';
export * from './src/ballistics.js?v=sv46';
export * from './src/characters.js?v=sv46';
export * from './src/world-builders.js?v=sv46';
export * from './src/game.js?v=sv46';
