/* =========================================
   Schema Evidence Map Renderer

   Renders repeated LLM source-span annotations,
   taxonomy HIT/FINDS and their intersections.
   Presentation only: all offsets and counts are
   produced by the analysis module.
========================================= */

import { getSchemaEvidenceMapOpacity } from "../analysis/schemaEvidenceMap.js";

function element(tag, className = "", text = null) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== null && text !== undefined) node.textContent = String(text);
    return node;
}

function appendStat(container, label, value) {
    const item = element("div", "schema-evidence-stat");
    item.append(element("span", "schema-evidence-stat-label", label));
    item.append(element("strong", "schema-evidence-stat-value", value));
    container.append(item);
}

function renderSupportedText(question, property) {
    const output = element("div", "schema-evidence-question-text");
    output.setAttribute("aria-label", `Question text with support frequency for ${property.property}`);

    const support = property.characterSupport ?? [];
    let offset = 0;

    while (offset < question.length) {
        const count = support[offset] ?? 0;
        let end = offset + 1;
        while (end < question.length && (support[end] ?? 0) === count) end++;

        const text = question.slice(offset, end);
        if (count > 0 && property.denominator > 0) {
            const span = element("mark", "schema-evidence-supported-span", text);
            const frequency = getSchemaEvidenceMapOpacity(count, property.denominator);
            span.style.backgroundColor = `rgba(${property.colour}, ${0.12 + frequency * 0.48})`;
            span.style.borderBottomColor = `rgba(${property.colour}, ${0.35 + frequency * 0.65})`;
            span.title = `${count} of ${property.denominator} valid map responses include this character (${Math.round(frequency * 100)}%).`;
            output.append(span);
        }
        else {
            output.append(document.createTextNode(text));
        }
        offset = end;
    }

    return output;
}

function renderPropertyEvidence(question, property) {
    const card = element("section", "schema-evidence-property-card");
    const heading = element("div", "schema-evidence-property-heading");
    heading.append(element("strong", "schema-evidence-property-name", property.property));

    const exactRate = property.denominator > 0
        ? `${property.dominantSpanSetFrequency}/${property.denominator}`
        : "—";
    const evidenceRate = property.denominator > 0
        ? `${property.runsWithEvidence}/${property.denominator}`
        : "—";

    const stats = element("div", "schema-evidence-property-stats");
    stats.textContent = `Evidence ${evidenceRate} calls · Most common exact span set ${exactRate} · Ambiguous ${property.ambiguousSpanCount} · Rejected ${property.invalidSpanCount}`;
    heading.append(stats);
    card.append(heading);
    if (property.meaning) {
        card.append(element("p", "schema-evidence-property-meaning", property.meaning));
    }
    card.append(renderSupportedText(question, property));
    return card;
}

function renderTaxonomyHits(hitMap) {
    const section = element("section", "schema-evidence-section");
    const heading = element("h3", "schema-evidence-section-title", `Taxonomy HITs and FINDS · ${hitMap.strategy} v${hitMap.strategyVersion} · ${hitMap.hitCount} HITs · ${hitMap.findCount} FINDS`);
    section.append(heading);

    if (hitMap.hitCount === 0) {
        section.append(element("p", "schema-evidence-muted", "No taxonomy vocabulary occurrences were found in the Question."));
        return section;
    }

    section.append(element("p", "schema-evidence-muted", "A HIT is one occurrence in the Question. Each FIND is a taxonomy term that matched that occurrence through its canonicalName, synonyms or description. Canonical names and synonyms use whole-phrase matching; descriptions use exact whole-word matching of non-stopword tokens. Grammatical form is not searched. This display-only scan is independent of the LLM mapping request; taxonomy content is not sent to the mapping LLM."));

    const list = element("div", "schema-evidence-hit-list");
    for (const hit of hitMap.hits) {
        const row = element("div", "schema-evidence-hit-row");
        const hitLabel = element("div", "schema-evidence-hit-label");
        hitLabel.append(
            element("strong", "schema-evidence-hit-text", `HIT ${hit.id.replace("hit-", "")} · “${hit.text}”`),
            element("span", "schema-evidence-muted", `characters ${hit.start}–${hit.end}`)
        );
        const finds = element("div", "schema-evidence-find-list");
        for (const find of hit.finds) {
            const badge = element("span", "schema-evidence-find", `${find.canonicalName} · ${find.matchedFields.join(", ")}`);
            badge.title = `Taxonomy ${find.termId}; matched values: ${find.matchedValues.join(", ")}`;
            finds.append(badge);
        }
        row.append(hitLabel, finds);
        list.append(row);
    }
    section.append(list);
    return section;
}

function renderIntersectionTable(mapModel) {
    const section = element("section", "schema-evidence-section");
    section.append(element("h3", "schema-evidence-section-title", "Taxonomy × Schema Property intersection"));
    section.append(element("p", "schema-evidence-muted", "Each cell counts valid map responses where the HIT overlaps a property's evidence span. The second value counts responses where the entire HIT is contained within a span."));

    if (mapModel.intersections.length === 0) {
        section.append(element("p", "schema-evidence-muted", "No taxonomy HITs are available for intersection."));
        return section;
    }

    const wrapper = element("div", "schema-evidence-table-scroll");
    const table = element("table", "schema-evidence-intersection-table");
    const thead = element("thead");
    const header = element("tr");
    header.append(element("th", "", "HIT"), element("th", "", "TAXONOMY FINDS"));
    for (const property of mapModel.properties) header.append(element("th", "", property.property));
    thead.append(header);
    table.append(thead);

    const tbody = element("tbody");
    for (const hit of mapModel.intersections) {
        const row = element("tr");
        row.append(element("td", "schema-evidence-table-hit", `“${hit.text}”`));
        row.append(element("td", "schema-evidence-table-finds", hit.finds.map(find => find.canonicalName).join("; ")));
        for (const intersection of hit.propertyIntersections) {
            const cell = element("td", "schema-evidence-intersection-cell");
            cell.textContent = intersection.denominator === 0
                ? "—"
                : `${intersection.overlapRuns}/${intersection.denominator} overlap · ${intersection.containedRuns}/${intersection.denominator} contained`;
            if (intersection.overlapRuns > 0) cell.dataset.hasOverlap = "true";
            row.append(cell);
        }
        tbody.append(row);
    }
    table.append(tbody);
    wrapper.append(table);
    section.append(wrapper);
    return section;
}

function renderRunDiagnostics(mapModel) {
    const details = element("details", "schema-evidence-run-diagnostics");
    details.append(element("summary", "", `Individual mapping responses (${mapModel.mapRuns.length})`));
    const list = element("div", "schema-evidence-run-list");

    for (const run of mapModel.mapRuns) {
        const row = element("details", "schema-evidence-run-detail");
        row.append(element("summary", "", `Run ${run.runNumber} · ${run.status}`));
        if (run.errors?.length) {
            const errors = element("ul", "schema-evidence-errors");
            for (const message of run.errors) errors.append(element("li", "", message));
            row.append(errors);
        }
        const output = element("pre", "schema-evidence-raw-output", run.rawContent ?? "(no response content)");
        row.append(output);
        list.append(row);
    }

    details.append(list);
    return details;
}

export function renderSchemaEvidenceMap(container, mapModel) {
    if (!container) throw new Error("Schema Evidence Map render target was not supplied.");
    container.replaceChildren();

    const header = element("div", "schema-evidence-map-header");
    header.append(
        element("h2", "schema-evidence-map-title", "Schema Evidence Map"),
        element("div", "schema-evidence-map-subtitle", [
            `${mapModel.experiment?.id ?? "Experiment"} v${mapModel.experiment?.version ?? "?"}`,
            `${mapModel.schema.name ?? mapModel.schema.id} v${mapModel.schema.version}`,
            `Source batch ${mapModel.batchId ?? "unknown"}`,
            `${mapModel.usableRunCount}/${mapModel.requestCount} usable LLM responses`
        ].join(" · "))
    );
    container.append(header);

    const questionBlock = element("div", "schema-evidence-source-question");
    questionBlock.append(element("div", "schema-evidence-section-title", "SOURCE QUESTION"));
    questionBlock.append(element("div", "schema-evidence-question-source", mapModel.question));
    container.append(questionBlock);

    const summary = element("div", "schema-evidence-summary");
    appendStat(summary, "Source executions", mapModel.sourceExecutionCount ?? "—");
    appendStat(summary, "LLM requests", mapModel.requestCount);
    appendStat(summary, "Usable responses", mapModel.usableRunCount);
    appendStat(summary, "Partial responses", mapModel.partialRunCount);
    appendStat(summary, "Failed / invalid", mapModel.failedRunCount);
    appendStat(summary, "Taxonomy HITs", mapModel.taxonomyHitMap.hitCount);
    appendStat(summary, "Taxonomy FINDS", mapModel.taxonomyHitMap.findCount);
    container.append(summary);

    container.append(element("p", "schema-evidence-legend", "Highlight opacity represents the proportion of usable mapping responses that included each character in an evidence span. It is a support-frequency display, not a formal inter-annotator reliability coefficient."));

    const propertySection = element("section", "schema-evidence-section");
    propertySection.append(element("h3", "schema-evidence-section-title", "Schema Property evidence spans"));
    for (const property of mapModel.properties) {
        propertySection.append(renderPropertyEvidence(mapModel.question, property));
    }
    container.append(propertySection);

    container.append(renderTaxonomyHits(mapModel.taxonomyHitMap));
    container.append(renderIntersectionTable(mapModel));
    container.append(renderRunDiagnostics(mapModel));
}
