import { randomUUID } from 'node:crypto';

/** Injected so tests can make ids and timestamps deterministic. */
export type IdGenerator = () => string;
export type Clock = () => Date;

export const uuid: IdGenerator = () => randomUUID();
export const systemClock: Clock = () => new Date();
