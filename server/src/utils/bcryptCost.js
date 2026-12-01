// Low cost in tests keeps the suite fast; production uses a proper cost.
export const COST = process.env.NODE_ENV === "test" ? 4 : 12;
