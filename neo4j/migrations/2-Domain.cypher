// Domain identity and name uniqueness.

// @apply
CREATE CONSTRAINT a3_domain_id_unique IF NOT EXISTS
FOR (domain:Domain)
REQUIRE domain.domainId IS UNIQUE;

// @apply
CREATE CONSTRAINT a3_domain_name_unique IF NOT EXISTS
FOR (domain:Domain)
REQUIRE domain.domainName IS UNIQUE;

// @verify
SHOW CONSTRAINTS YIELD name, entityType, type, labelsOrTypes, properties
WHERE entityType = "NODE"
  AND type IN ["UNIQUENESS", "NODE_PROPERTY_UNIQUENESS"]
  AND labelsOrTypes = ["Domain"]
  AND (
      (name = "a3_domain_id_unique" AND properties = ["domainId"])
      OR (name = "a3_domain_name_unique" AND properties = ["domainName"])
  )
RETURN count(*) = 2 AS verified;
