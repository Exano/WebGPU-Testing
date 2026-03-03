// Simulation
export const SIM_TICK_RATE = 60;
export const SIM_TICK_MS = 1000 / SIM_TICK_RATE;
export const NET_SEND_RATE = 20;
export const NET_SEND_MS = 1000 / NET_SEND_RATE;
export const ECONOMY_TICK_RATE = 1;

// World
export const WORLD_SIZE = 200;
export const STORE_WIDTH = 40;
export const STORE_DEPTH = 30;
export const WALL_HEIGHT = 4;

// Entities
export const MAX_ENTITIES = 131072; // 128K
export const MAX_NPCS = 2000;
export const MAX_PRODUCTS_VISUAL = 2000;

// Network
export const WS_GAME_PATH = '/ws/game';
export const WS_PORT = 3000;
export const INTERPOLATION_DELAY_MS = 100;
export const AOI_CELL_SIZE = 20;
export const AOI_RANGE = 2; // cells in each direction

// Player
export const PLAYER_SPEED = 5;
export const PLAYER_HEIGHT = 1.8;
export const CAMERA_FOV = 60;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 500;
