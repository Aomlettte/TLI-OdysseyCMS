// The container helper lives with the other scripts so `fixtures:generate`
// and the contract tests spin up the same database.
export { startSeededPostgres } from "../../../scripts/lib/pg-container.js";
