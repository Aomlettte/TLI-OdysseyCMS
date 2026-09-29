// Same throwaway database the contract tests and `fixtures:generate` use, so
// the back office is tested against exactly the shipped schema and seed.
export { startSeededPostgres } from "../../../scripts/lib/pg-container";
