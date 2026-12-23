/* =========================================
   A3 browser Neo4j driver binding

   Pinned to the same Neo4j JavaScript driver release used by A2.
   A3 has its own client, settings namespace and database selection.
========================================= */

import neo4j from "https://cdn.jsdelivr.net/npm/neo4j-driver@6.3.0/lib/browser/neo4j-web.esm.min.js";
import { createNeo4jClient } from "./neo4jClientCore.js";


export const neo4jClient = createNeo4jClient({
    driverFactory: ({ url, userName, password }) => neo4j.driver(
        url,
        neo4j.auth.basic(userName, password)
    )
});
