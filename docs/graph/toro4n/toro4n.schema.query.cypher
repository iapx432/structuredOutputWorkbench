CALL db.schema.relTypeProperties() YIELD relType, propertyName, propertyTypes
WITH collect({type: relType, property: propertyName, types: propertyTypes}) AS relationshipProperties
CALL db.schema.nodeTypeProperties() YIELD nodeLabels, propertyName, propertyTypes
WITH collect({labels: nodeLabels, property: propertyName, types: propertyTypes}) AS nodes, coalesce(head(collect(relationshipProperties)), []) AS relationshipProperties
OPTIONAL MATCH (a)-[r]->(b)
WITH nodes, relationshipProperties, collect(DISTINCT {from: labels(a), type: type(r), to: labels(b)}) AS relationships
RETURN {toro4n: "neo4j-schema", nodes: nodes, relationshipProperties: relationshipProperties, relationships: relationships} AS schema