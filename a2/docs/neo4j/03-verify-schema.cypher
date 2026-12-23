// Run each query in database `neo4j` after bootstrap.

CALL db.info() YIELD name, id
RETURN name AS connectedDatabase, id AS databaseId,
       name = 'neo4j' AS isExpectedTarget;

SHOW DATABASES
YIELD name, currentStatus, access, role, writer
WHERE name = 'neo4j'
RETURN name, currentStatus, access, role, writer;

MATCH (n)
RETURN count(n) AS nodeCount;

MATCH ()-[r]->()
RETURN count(r) AS relationshipCount;

MATCH (v:GraphSchemaVersion)
RETURN v.schemaName AS schemaName,
       v.schemaVersion AS schemaVersion,
       v.installedAt AS installedAt,
       v.targetDatabase AS targetDatabase;

SHOW CONSTRAINTS
YIELD name, type, entityType, labelsOrTypes, properties, ownedIndex
WHERE name STARTS WITH 'app_'
RETURN name, type, entityType, labelsOrTypes, properties, ownedIndex
ORDER BY name;

SHOW INDEXES
YIELD name, state, type, entityType, labelsOrTypes, properties
WHERE name STARTS WITH 'app_'
RETURN name, state, type, entityType, labelsOrTypes, properties
ORDER BY name;
