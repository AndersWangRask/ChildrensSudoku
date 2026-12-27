// registerRootComponent instead of expo/AppEntry.js: in this npm-workspaces
// monorepo expo is hoisted to the repo root (see apps/sudoku-mobile/index.js).
import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
