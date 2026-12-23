// DESTRUCTIVE: clears every node and relationship in the dedicated `neo4j`
// application database. It does NOT drop the database, constraints, or indexes.
// It does NOT affect the `system` database or any other database.
//
// Neo4j Browser: execute this as an implicit/auto-commit query. Browser's
// `:auto` command is required for CALL { ... } IN TRANSACTIONS.
// The db.info() guard makes this query a no-op outside database `neo4j`.

:auto
CALL db.info() YIELD name
WITH name
WHERE name = 'neo4j'
MATCH (n)
CALL (n) {
    DETACH DELETE n
} IN TRANSACTIONS OF 5000 ROWS;
