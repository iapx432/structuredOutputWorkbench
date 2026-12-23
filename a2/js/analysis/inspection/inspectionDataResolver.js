/* =========================================
   Analysis inspection data resolver

   Resolves semantic Sankey selections against the already-loaded analysis
   models and their source execution/synthesis records. This module contains
   no DOM or presentation code.
========================================= */

function parseJsonValue(value, description) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "object") return value;
    if (typeof value !== "string") {
        throw new TypeError(`${description} must be a JSON string or object.`);
    }
    try {
        return JSON.parse(value);
    }
    catch (error) {
        throw new Error(`${description} is not valid JSON: ${error.message}`);
    }
}

function getPointerSegments(reference) {
    if (typeof reference !== "string" || !reference.startsWith("#/")) {
        throw new Error(`Unsupported schema reference: ${reference}`);
    }
    return reference.slice(2).split("/").map(segment =>
        segment.replace(/~1/g, "/").replace(/~0/g, "~")
    );
}

function getAtPath(root, path) {
    return path.reduce((value, segment) => {
        if (value === null || typeof value !== "object" || !Object.prototype.hasOwnProperty.call(value, segment)) {
            throw new Error(`Schema path could not be resolved: ${path.join(".")}`);
        }
        return value[segment];
    }, root);
}

function toJsonPointer(path) {
    return `#/${path.map(segment => String(segment).replace(/~/g, "~0").replace(/\//g, "~1")).join("/")}`;
}

/** Resolve local chained $refs while preserving the actual path in the source schema. */
export function resolveSchemaReferencePath(schema, reference) {
    let currentReference = reference;
    const referenceChain = [];
    const visited = new Set();

    while (typeof currentReference === "string") {
        if (visited.has(currentReference)) {
            throw new Error(`Circular schema reference detected: ${currentReference}`);
        }
        visited.add(currentReference);
        const path = getPointerSegments(currentReference);
        const value = getAtPath(schema, path);
        referenceChain.push({ reference: currentReference, path, value });
        currentReference = value?.$ref;
    }

    const last = referenceChain[referenceChain.length - 1];
    if (!last) throw new Error("A schema reference is required.");
    return {
        value: last.value,
        path: last.path,
        pointer: toJsonPointer(last.path),
        referenceChain
    };
}

function getSemanticDescription(descriptions, propertyName) {
    if (descriptions instanceof Map) return descriptions.get(propertyName) ?? "";
    return descriptions?.[propertyName] ?? "";
}

function getExecutionTime(row) {
    const value = row?.startedAt;
    if (value === null || value === undefined) return null;
    if (typeof value === "string") return value;
    if (typeof value?.toString === "function") return value.toString();
    return String(value);
}

function getPropertyObservation(row, propertyName, fieldName) {
    const result = parseJsonValue(
        row.normalisedResultJson,
        `Normalised result for execution ${row.executionId ?? "<unknown>"}`
    );
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        return { exists: false, value: undefined };
    }

    if (!Object.prototype.hasOwnProperty.call(result, propertyName)) {
        return { exists: false, value: undefined };
    }

    const propertyValue = result[propertyName];
    if (fieldName === null || fieldName === undefined) {
        return { exists: true, value: propertyValue };
    }
    if (!propertyValue || typeof propertyValue !== "object" || Array.isArray(propertyValue)) {
        return { exists: false, value: undefined };
    }
    return Object.prototype.hasOwnProperty.call(propertyValue, fieldName)
        ? { exists: true, value: propertyValue[fieldName] }
        : { exists: false, value: undefined };
}

function resolveSchemaProperty(selection, context) {
    const schema = parseJsonValue(context.schemaDefinition, "Schema definition");
    if (!schema || typeof schema !== "object") throw new Error("The selected schema definition is unavailable.");

    const observedModel = context.observedModel ?? {};
    const groups = Array.isArray(observedModel.groups) ? observedModel.groups : [];
    const leaves = Array.isArray(observedModel.leaves) ? observedModel.leaves : [];
    const isGroup = selection.entityType === "schemaPropertyGroup";
    const selectedItem = isGroup
        ? groups.find(item => item.id === selection.entityId)
        : leaves.find(item => item.id === selection.entityId);
    if (!selectedItem) throw new Error(`Schema property '${selection.entityId}' could not be found in the current analysis model.`);

    const propertyName = selectedItem.propertyName;
    const fieldName = isGroup ? null : selectedItem.fieldName ?? null;
    const rootObjectName = schema.rootObject;
    const rootObject = schema.objects?.[rootObjectName];
    const propertyDefinition = rootObject?.members?.[propertyName];
    if (!propertyDefinition) throw new Error(`Schema property '${propertyName}' is not present in the schema definition.`);

    const propertyPath = ["objects", rootObjectName, "members", propertyName];
    let resolvedDefinition = propertyDefinition;
    let resolvedPath = propertyPath;
    let referenceChain = [];

    if (propertyDefinition.$ref) {
        const resolved = resolveSchemaReferencePath(schema, propertyDefinition.$ref);
        resolvedDefinition = resolved.value;
        resolvedPath = resolved.path;
        referenceChain = resolved.referenceChain;
    }

    let selectedDefinition = isGroup ? propertyDefinition : propertyDefinition;
    let highlightedPath = propertyPath;
    if (!isGroup && fieldName) {
        if (resolvedDefinition?.members && Object.prototype.hasOwnProperty.call(resolvedDefinition.members, fieldName)) {
            selectedDefinition = resolvedDefinition.members[fieldName];
            highlightedPath = [...resolvedPath, "members", fieldName];
        }
        else if (propertyDefinition.members && Object.prototype.hasOwnProperty.call(propertyDefinition.members, fieldName)) {
            selectedDefinition = propertyDefinition.members[fieldName];
            highlightedPath = [...propertyPath, "members", fieldName];
        }
        else {
            throw new Error(`Schema member '${propertyName}.${fieldName}' could not be found in the schema definition.`);
        }
    }

    const requiredMembers = Array.isArray(resolvedDefinition?.requiredMembers)
        ? resolvedDefinition.requiredMembers
        : [];
    const observations = (Array.isArray(context.executionRows) ? context.executionRows : []).map(row => {
        const observed = getPropertyObservation(row, propertyName, fieldName);
        return {
            executionId: row.executionId ?? null,
            startedAt: getExecutionTime(row),
            question: row.question ?? null,
            exists: observed.exists,
            value: observed.value
        };
    });

    const targetPropertyIds = isGroup
        ? [selectedItem.id, ...(selectedItem.children ?? [])]
        : [selectedItem.id];
    const targetIdSet = new Set(targetPropertyIds);
    const observedNodeIds = new Set(
        (observedModel.links ?? [])
            .filter(link => targetIdSet.has(link.sourceId))
            .map(link => link.targetId)
    );
    const observedOutcomes = (observedModel.middleNodes ?? [])
        .filter(item => observedNodeIds.has(item.id))
        .map(item => ({ ...item }));

    return {
        entityType: selection.entityType,
        entityId: selection.entityId,
        entity: {
            id: selectedItem.id,
            label: selectedItem.label ?? selectedItem.propertyPath ?? propertyName,
            propertyName,
            fieldName,
            propertyPath: selectedItem.propertyPath ?? propertyName,
            description: fieldName
                ? selectedDefinition?.description ?? selectedItem.description ?? ""
                : propertyDefinition.description ?? selectedItem.description ?? "",
            semanticDescription: getSemanticDescription(context.semanticDescriptions, propertyName),
            typeLabel: selectedItem.typeLabel ?? "",
            required: fieldName
                ? requiredMembers.includes(fieldName)
                : (rootObject.requiredMembers ?? []).includes(propertyName)
        },
        schema: {
            definition: schema,
            name: schema.name ?? schema.id ?? "Schema",
            version: schema.version ?? null,
            rootObjectName,
            selectedDefinition,
            propertyDefinition,
            resolvedDefinition,
            propertyPointer: toJsonPointer(propertyPath),
            resolvedDefinitionPointer: toJsonPointer(resolvedPath),
            highlightedPointer: toJsonPointer(highlightedPath),
            highlightedPath,
            referenceChain: referenceChain.map(item => ({
                reference: item.reference,
                pointer: toJsonPointer(item.path)
            }))
        },
        relationships: {
            observedOutcomes
        },
        groupSummary: isGroup ? (selection.groupSummary ?? "") : "",
        metrics: {
            executionCount: observations.length,
            valueCount: observations.filter(item => item.exists).length,
            missingValueCount: observations.filter(item => !item.exists).length,
            observedOutcomeCount: observedOutcomes.reduce((sum, item) => sum + (Number(item.count) || 0), 0)
        },
        observations
    };
}

function resolveGroup(selection, label, children, metrics = {}) {
    return {
        entityType: selection.entityType,
        entityId: selection.entityId,
        entity: {
            id: selection.entityId,
            label,
            description: selection.description ?? "",
            children
        },
        groupSummary: selection.groupSummary ?? "",
        relationships: { children },
        provenance: {},
        metrics
    };
}

function getRelationshipArrays(context) {
    return [
        { type: "propertyOutcome", label: "Property → observed outcome", rows: context.observedModel?.links ?? [] },
        { type: "outcomeFinding", label: "Observed outcome → finding", rows: context.findingsModel?.findingLinks ?? [] },
        { type: "findingUnderlyingIssue", label: "Finding → underlying issue", rows: (context.issueInterventionModel?.issueLinks ?? []).filter(link => link.relationshipType !== "findingIssueGroup") },
        { type: "findingIssueGroup", label: "Finding → persisted IssueGroup", rows: context.issueInterventionModel?.issueLinks ?? [] },
        { type: "findingPatternOutcome", label: "Finding → accounting outcome", rows: context.issueInterventionModel?.patternOutcomeLinks ?? [] }
    ];
}

/** Resolve a semantic Sankey entity selection into presentation-neutral data. */
export function resolveInspectionEntity(selection, context = {}) {
    if (!selection || typeof selection !== "object") throw new TypeError("An inspection selection is required.");
    if (typeof selection.entityType !== "string" || !selection.entityType.trim()) throw new TypeError("Inspection selection requires entityType.");
    if (typeof selection.entityId !== "string" || !selection.entityId.trim()) throw new TypeError("Inspection selection requires entityId.");

    if (["schemaProperty", "schemaPropertyGroup"].includes(selection.entityType)) {
        return resolveSchemaProperty(selection, context);
    }

    const findings = context.findingsModel?.findings ?? [];
    const issueModel = context.issueInterventionModel ?? {};
    const outcomes = context.observedModel?.middleNodes ?? [];
    const selectionId = selection.entityId;

    if (selection.entityType === "observedOutcome") {
        const outcome = outcomes.find(item => item.id === selectionId);
        if (!outcome) throw new Error(`Observed outcome '${selectionId}' could not be found.`);
        const sources = (context.observedModel?.links ?? []).filter(link => link.targetId === selectionId);
        return {
            entityType: selection.entityType, entityId: selectionId,
            entity: { ...outcome },
            relationships: { sourceProperties: sources.map(link => ({ ...link })) },
            metrics: { occurrenceCount: Number(outcome.count) || 0, sourcePropertyCount: sources.length }
        };
    }

    if (selection.entityType === "observedOutcomeGroup") {
        const groupName = selection.groupName ?? decodeURIComponent(selectionId.replace(/^outcome-group:/, ""));
        const children = outcomes.filter(item => item.group === groupName);
        return resolveGroup(selection, groupName, children, {
            outcomeCount: children.length,
            occurrenceCount: children.reduce((sum, item) => sum + (Number(item.count) || 0), 0)
        });
    }

    if (selection.entityType === "finding") {
        const finding = findings.find(item => item.id === selectionId);
        if (!finding) throw new Error(`Finding '${selectionId}' could not be found.`);
        return {
            entityType: selection.entityType, entityId: selectionId,
            entity: { ...finding },
            relationships: {
                observedOutcomes: (context.findingsModel?.findingLinks ?? []).filter(link => link.targetId === selectionId),
                issues: (issueModel.issueLinks ?? []).filter(link => link.sourceId === selectionId),
                issueGroups: (issueModel.issueLinks ?? []).filter(link => link.sourceId === selectionId),
                patternOutcomes: (issueModel.patternOutcomeLinks ?? []).filter(link => link.sourceId === selectionId)
            },
            provenance: { instances: finding.instances ?? [] },
            metrics: {
                occurrenceCount: Number(finding.count) || (finding.instances ?? []).length,
                executionCount: new Set((finding.instances ?? []).map(item => item.executionId).filter(Boolean)).size,
                confidenceCount: (finding.instances ?? []).filter(item => typeof item.confidence === "number").length
            }
        };
    }

    if (selection.entityType === "findingCategoryGroup") {
        const groupName = selection.groupName ?? decodeURIComponent(selectionId.replace(/^finding-category:/, ""));
        const children = findings.filter(item => item.group === groupName);
        return resolveGroup(selection, groupName, children, {
            findingCount: children.length,
            occurrenceCount: children.reduce((sum, item) => sum + (Number(item.count) || 0), 0),
            executionCount: new Set(children.flatMap(item => (item.instances ?? []).map(instance => instance.executionId).filter(Boolean))).size
        });
    }

    if (selection.entityType === "findingAccountingGroup") {
        const children = issueModel.patternOutcomeGroups ?? [];
        return resolveGroup(selection, "Finding accounting", children, {
            outcomeCount: children.length,
            patternCount: children.reduce((sum, item) => sum + (Number(item.patternCount) || 0), 0),
            findingCount: children.reduce((sum, item) => sum + (Number(item.findingCount) || 0), 0)
        });
    }

    if (selection.entityType === "patternOutcome") {
        const outcome = (issueModel.patternOutcomeGroups ?? []).find(item => item.id === selectionId);
        if (!outcome) throw new Error(`Pattern outcome '${selectionId}' could not be found.`);
        return {
            entityType: selection.entityType, entityId: selectionId,
            entity: { ...outcome },
            relationships: {
                findings: (issueModel.patternOutcomeLinks ?? []).filter(link => link.targetId === selectionId)
            },
            provenance: { records: outcome.records ?? [], sourceFindingIds: outcome.sourceFindingIds ?? [] },
            metrics: {
                patternCount: Number(outcome.patternCount) || 0,
                findingCount: Number(outcome.findingCount) || 0,
                executionCount: Number(outcome.executionCount) || 0
            }
        };
    }

    if (selection.entityType === "validationFailureEvent") {
        const event = (issueModel.validationFailureEvents ?? []).find(item =>
            item.id === selectionId || item.validationFailureEventId === selectionId
        );
        if (!event) throw new Error(`Validation failure event '${selectionId}' could not be found in the selected AnalysisRun.`);
        const candidateIdSet = new Set(event.candidateIds ?? []);
        const candidateRefSet = new Set(event.candidateRefs ?? []);
        const relatedCandidates = [];
        const relatedAssociations = [];
        const relatedIssueGroups = [];
        for (const issueGroup of issueModel.issueGroups ?? []) {
            const matchingMembers = (issueGroup.members ?? []).filter(member =>
                candidateIdSet.has(member.candidate?.candidateId) || candidateRefSet.has(member.candidate?.candidateRef)
            );
            if (matchingMembers.length) {
                relatedIssueGroups.push({
                    issueGroupId: issueGroup.id,
                    label: issueGroup.label,
                    members: matchingMembers
                });
                for (const member of matchingMembers) {
                    relatedCandidates.push(member.candidate);
                    for (const association of member.patternAssociations ?? []) {
                        if ((event.patternSnapshotIds ?? []).length === 0 || event.patternSnapshotIds.includes(association.findingPatternSnapshotId)) {
                            relatedAssociations.push({
                                ...association,
                                candidateId: member.candidate.candidateId,
                                candidateTitle: member.candidate.title
                            });
                        }
                    }
                }
            }
        }
        return {
            entityType: selection.entityType,
            entityId: selectionId,
            entity: { ...event },
            relationships: {
                affectedCandidates: event.candidates?.length ? event.candidates : relatedCandidates,
                relatedIssueGroups,
                relatedPatternAssociations: relatedAssociations,
                sourcePatternSnapshots: event.patternSnapshots ?? [],
                requestAttempts: event.requestAttempts ?? []
            },
            comparisonSide: context.comparisonSide ?? null,
            provenance: {
                analysisRun: issueModel.analysisRun ?? null,
                findingBatch: event.batch ?? null,
                findingBatchRequest: event.request ?? null,
                validationFailureDetails: event.validationFailureDetails ?? {},
                requestJson: event.requestJson ?? null,
                responseText: event.responseText ?? null,
                responseJson: event.responseJson ?? null
            },
            metrics: {
                affectedCandidateCount: (event.candidateIds ?? []).length || (event.candidateRefs ?? []).length,
                affectedPatternCount: (event.patternSnapshotIds ?? []).length || (event.patternRefs ?? []).length,
                affectedEvidenceReferenceCount: (event.evidenceRefs ?? []).length,
                requestAttemptCount: (event.requestAttempts ?? []).length,
                recovered: Boolean(event.successfulRecoveryAttempt)
            }
        };
    }

    if (selection.entityType === "issueGroup") {
        const issueGroup = (issueModel.issueGroups ?? []).find(item => item.id === selectionId);
        if (!issueGroup) throw new Error(`IssueGroup '${selectionId}' could not be found.`);
        const issueLinks = (issueModel.issueLinks ?? []).filter(link => link.targetId === selectionId);
        const supportingFindings = issueLinks.map(link => findings.find(item => item.id === link.sourceId)).filter(Boolean);
        const memberCandidates = issueGroup.members ?? [];
        const interventions = issueGroup.interventions ?? [];
        const relatedValidationFailureEvents = (issueModel.validationFailureEvents ?? []).filter(event =>
            memberCandidates.some(member =>
                (event.candidateIds ?? []).includes(member.candidate?.candidateId) ||
                (event.candidateRefs ?? []).includes(member.candidate?.candidateRef)
            )
        );
        return {
            entityType: selection.entityType,
            entityId: selectionId,
            entity: { ...issueGroup },
            groupSummary: selection.groupSummary ?? "",
            relationships: {
                memberCandidates: memberCandidates.map(item => {
                    const candidateEvents = relatedValidationFailureEvents.filter(event =>
                        (event.candidateIds ?? []).includes(item.candidate?.candidateId) ||
                        (event.candidateRefs ?? []).includes(item.candidate?.candidateRef)
                    );
                    return {
                        ...item.candidate,
                        membershipRole: item.membership?.membershipRole ?? null,
                        categoryAssignments: item.categoryAssignments ?? [],
                        patternAssociations: (item.patternAssociations ?? []).map(association => ({
                            ...association,
                            validationFailureEvents: candidateEvents.filter(event =>
                                (event.patternSnapshotIds ?? []).length === 0 ||
                                event.patternSnapshotIds.includes(association.findingPatternSnapshotId)
                            )
                        })),
                        validationFailureEvents: candidateEvents
                    };
                }),
                supportingFindings,
                interventionProposals: interventions,
                validationFailureEvents: relatedValidationFailureEvents
            },
            provenance: {
                analysisRun: issueModel.analysisRun ?? null,
                groupingRun: issueModel.groupingRun ?? null,
                groupingResult: issueModel.groupingResult ?? null,
                groupMemberships: memberCandidates.map(item => item.membership),
                sourceFindingIds: issueGroup.sourceFindingIds ?? [],
                sourceExecutionIds: issueGroup.sourceExecutionIds ?? [],
                sourceOccurrences: memberCandidates.flatMap(item => item.sourceOccurrences ?? []),
                patternAssociations: memberCandidates.flatMap(item => item.patternAssociations ?? []),
                validationFailureEvents: relatedValidationFailureEvents
            },
            metrics: {
                candidateCount: issueGroup.candidateCount ?? memberCandidates.length,
                supportingFindingCount: issueGroup.findingCount ?? 0,
                supportingExecutionCount: issueGroup.executionCount ?? 0,
                categoryCount: (issueGroup.categories ?? []).length,
                interventionProposalCount: interventions.length,
                validationFailureEventCount: relatedValidationFailureEvents.length
            }
        };
    }

    if (selection.entityType === "interventionProposal") {
        for (const issueGroup of issueModel.issueGroups ?? []) {
            const intervention = (issueGroup.interventions ?? []).find(item => item.id === selectionId);
            if (!intervention) continue;
            const member = (issueGroup.members ?? []).find(item => item.candidate.candidateId === intervention.candidateId);
            return {
                entityType: selection.entityType,
                entityId: selectionId,
                entity: { ...intervention },
                relationships: {
                    parentIssueGroup: issueGroup,
                    proposingCandidate: member?.candidate ?? null,
                    supportingFindings: (issueModel.issueLinks ?? [])
                        .filter(link => link.targetId === issueGroup.id)
                        .map(link => findings.find(item => item.id === link.sourceId))
                        .filter(Boolean)
                },
                provenance: {
                    analysisRun: issueModel.analysisRun ?? null,
                    groupingRun: issueModel.groupingRun ?? null,
                    candidateId: intervention.candidateId,
                    sourceOccurrences: member?.sourceOccurrences ?? []
                },
                metrics: {
                    priority: intervention.priority ?? null,
                    confidence: intervention.confidence ?? null,
                    supportingFindingCount: issueGroup.findingCount ?? 0
                }
            };
        }
        throw new Error(`InterventionProposal '${selectionId}' could not be found.`);
    }

    if (selection.entityType === "underlyingIssue") {
        const issue = (issueModel.issueGroups ?? []).find(item => item.id === selectionId);
        if (!issue) throw new Error(`Underlying issue '${selectionId}' could not be found.`);
        const issueLinks = (issueModel.issueLinks ?? []).filter(link => link.targetId === selectionId);
        const supportingFindings = issueLinks.map(link => findings.find(item => item.id === link.sourceId)).filter(Boolean);
        const instances = supportingFindings.flatMap(item => item.instances ?? []);
        return {
            entityType: selection.entityType, entityId: selectionId,
            entity: { ...issue },
            groupSummary: selection.groupSummary ?? "",
            relationships: {
                supportingFindings,
                interventions: issue.interventions ?? []
            },
            provenance: {
                sourceFindingIds: [...new Set(instances.map(item => item.findingId).filter(Boolean))],
                executionIds: [...new Set(instances.map(item => item.executionId).filter(Boolean))],
                instances
            },
            metrics: {
                findingCount: Number(issue.findingCount) || 0,
                executionCount: Number(issue.executionCount) || 0,
                interventionCount: (issue.interventions ?? []).length
            }
        };
    }

    if (selection.entityType === "intervention") {
        for (const issue of issueModel.issueGroups ?? []) {
            const intervention = (issue.interventions ?? []).find(item => item.id === selectionId);
            if (!intervention) continue;
            const issueInspection = resolveInspectionEntity({ entityType: "underlyingIssue", entityId: issue.id }, context);
            return {
                entityType: selection.entityType, entityId: selectionId,
                entity: { ...intervention },
                relationships: {
                    parentIssue: issueInspection.entity,
                    supportingFindings: issueInspection.relationships.supportingFindings
                },
                provenance: issueInspection.provenance,
                metrics: {
                    supportingFindingCount: issueInspection.metrics.findingCount,
                    supportingExecutionCount: issueInspection.metrics.executionCount
                }
            };
        }
        throw new Error(`Intervention '${selectionId}' could not be found.`);
    }

    if (selection.entityType === "relationship") {
        const relationType = selection.relationshipType;
        const relationship = getRelationshipArrays(context)
            .find(item => item.type === relationType)?.rows
            ?.find(item => (item.id ?? `${item.sourceId}->${item.targetId}`) === selectionId) ?? selection.relationship;
        if (!relationship) throw new Error(`Relationship '${selectionId}' could not be found.`);
        return {
            entityType: selection.entityType, entityId: selectionId,
            entity: { ...relationship, relationshipType: relationType, label: selection.label ?? relationType },
            relationships: {
                source: { entityType: selection.sourceEntityType, entityId: relationship.sourceId },
                target: { entityType: selection.targetEntityType, entityId: relationship.targetId }
            },
            metrics: { occurrenceCount: Number(relationship.count) || 0 }
        };
    }

    if (selection.entityType === "validationEvidenceGroup") {
        const group = (context.observedModel?.groups ?? []).find(item => item.id === selectionId);
        if (!group) throw new Error(`Validation evidence group '${selectionId}' could not be found.`);
        return { entityType: selection.entityType, entityId: selectionId, entity: { ...group }, relationships: {}, metrics: {} };
    }

    throw new Error(`No inspection data resolver is registered for '${selection.entityType}'.`);
}
