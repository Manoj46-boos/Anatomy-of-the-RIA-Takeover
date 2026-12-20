/**
 * THE FINE PRINT — the scene module loader.
 * Importing this module registers every scene in the registry.
 * (The registry itself lives in registry.ts to keep the import graph
 * cycle-free — scene modules never import this file.)
 */

import '../scenes/documents-scenes.ts';
import '../scenes/data-scenes-1.ts';
import '../scenes/data-scenes-2.ts';
import '../scenes/stage-scenes.ts';

export { getScene, hasScene, registerScene, sceneTypes } from './registry.ts';
export type { SceneCtx, SceneDrawer } from './registry.ts';
