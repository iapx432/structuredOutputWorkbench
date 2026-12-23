// Run with the Neo4j Browser database selector set to `neo4j`.
// No data is changed by this query.

CALL db.info() YIELD name, id
RETURN
    name AS connectedDatabase,
    id AS databaseId,
    name = 'neo4j' AS isExpectedTarget;

// Database status/role/access are reported by SHOW DATABASES (not db.info()).
SHOW DATABASES
YIELD name, currentStatus, access, role, writer
WHERE name = 'neo4j'
RETURN name, currentStatus, access, role, writer;

// APOC is optional for this design. This reports availability only.
SHOW PROCEDURES
YIELD name
WHERE name STARTS WITH 'apoc.'
RETURN count(*) AS apocProcedureCount;

// Existing schema objects. The current instance initially showed no constraints
// and only Neo4j's built-in node/relationship lookup indexes.
SHOW CONSTRAINTS;
SHOW INDEXES;
