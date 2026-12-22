// silent vesper - thin entry point. All game code lives in ./src/.
import './src/game.js?v=sv148';

// Re-export the public API so any existing importer of script.js keeps working.
export * from './src/config.js?v=sv107';
export * from './src/contracts.js?v=sv131';
export * from './src/ballistics.js?v=sv107';
export * from './src/characters.js?v=sv120';
export * from './src/world-builders.js?v=sv137';
export * from './src/vcop-stage.js?v=sv148';
export * from './src/chase.js?v=sv120';
export * from './src/game.js?v=sv148';
export * from './src/vcop-nav.js?v=sv121';
