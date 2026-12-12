import { setupServer } from 'msw/node';

/** Stands in for the backend. Each test declares the answers it needs. */
export const server = setupServer();
