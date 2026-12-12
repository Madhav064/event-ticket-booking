/** Tells the current time. Injected so rules about past events can be tested. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();
