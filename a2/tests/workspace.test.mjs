import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
    calculateSecondaryPaneSize,
    installAnalysisConsoleSplitter,
    installAnalysisSplitter,
    installWorkspaceNavigation,
    setWorkspaceView
} from "../js/ui/workspace.js";


function createTab() {
    const attributes = new Map();
    const listeners = new Map();

    return {
        attributes,
        listeners,
        tabIndex: null,
        focused: false,
        setAttribute(name, value) {
            attributes.set(name, value);
        },
        addEventListener(type, listener) {
            const entries = listeners.get(type) ?? [];
            entries.push(listener);
            listeners.set(type, entries);
        },
        removeEventListener(type, listener) {
            const entries = listeners.get(type) ?? [];
            listeners.set(type, entries.filter(entry => entry !== listener));
        },
        dispatch(type, event = {}) {
            for (const listener of listeners.get(type) ?? []) {
                listener({ type, preventDefault() {}, ...event });
            }
        },
        focus() {
            this.focused = true;
        }
    };
}


function createWorkspaceElements() {
    return {
        executionTab: createTab(),
        analysisTab: createTab(),
        docsTab: createTab(),
        executionView: { hidden: false },
        analysisView: { hidden: false },
        docsView: { hidden: false }
    };
}



function testIssueSynthesisConsoleAndProgressControlsArePresent() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    const ui = readFileSync(new URL("../js/ui/ui.js", import.meta.url), "utf8");
    const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

    assert.match(html, /<div id="analysis-workspace-layout">[\s\S]*?<div id="analysis-split-layout">[\s\S]*?<div\s+id="analysis-console-splitter"/,
        "Analysis layout should contain the console sidebar splitter.");
    assert.match(html, /<aside id="analysis-console-panel"[\s\S]*?<details id="analysis-issue-console"/,
        "The analysis console should live inside the right-hand sidebar.");
    assert.match(html, /#analysis-console-panel #analysis-issue-console-output[\s\S]*?resize:\s*none/,
        "The sidebar log should fill available height without a native resize handle.");
    assert.ok(ui.includes('getElementById("analysis-workspace-layout")'));
    assert.ok(ui.includes('getElementById("analysis-console-splitter")'));
    assert.match(app, /installAnalysisConsoleSplitter\(/,
        "Application should install the right-hand console splitter.");

    assert.match(html, /#analysis-issue-progress\s*\{[^}]*height:\s*16px/s,
        "Issue–Intervention progress bar should use the increased 16 px height.");
    for (const elementId of [
        "analysis-issue-console",
        "analysis-issue-console-output",
        "analysis-issue-console-count",
        "analysis-issue-console-copy",
        "analysis-issue-console-clear"
    ]) {
        assert.ok(html.includes(`id="${elementId}"`), `Missing analysis console element ${elementId}.`);
        assert.ok(ui.includes(`getElementById("${elementId}")`), `UI lookup missing for ${elementId}.`);
    }
    assert.match(app, /issueSynthesisConsole:\s*analysisIssueConsole/);
    assert.match(app, /issueSynthesisConsoleOutput:\s*analysisIssueConsoleOutput/);
    assert.match(app, /issueSynthesisConsoleCopyButton:\s*analysisIssueConsoleCopyButton/);
    assert.match(app, /issueSynthesisConsoleClearButton:\s*analysisIssueConsoleClearButton/);
}

function testAnswerPanelShowsCompleteExecutionInstructions() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    const answerPanel = html.match(/<div id="answer" class="panel-content"[\s\S]*?<\/div>\s*<\/section>/)?.[0] ?? "";

    assert.match(answerPanel, /Ready\. To run an experiment:/);
    for (const instruction of [
        "EXPERIMENT",
        "Question Analysis Mode",
        "Question",
        "Corpus",
        "Repeat",
        "Save Execution Graph"
    ]) {
        assert.ok(answerPanel.includes(`<strong>${instruction}</strong>`),
            `Answer panel instructions should mention ${instruction}.`);
    }
    assert.match(answerPanel, /<ol>[\s\S]*?up-down arrows[\s\S]*?graph database[\s\S]*?<\/ol>/,
        "Answer panel should explain the repeat control and optional graph database save.");
}


function testPanelTitlesAndConsoleFooterFollowTheUpdatedUiContract() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

    assert.match(html, /<label id="current-experiment-label"[^>]*>EXPERIMENT<\/label>/,
        "The execution selector should be labelled Experiment, not Current Experiment.");
    assert.match(html, /#current-experiment-context\s*\{[^}]*width:\s*min\(690px,\s*63vw\)[^}]*max-width:\s*min\(690px,\s*63vw\)/s,
        "The Experiment selector should have 50% more available width than the previous 460 px / 42 vw limit.");
    assert.match(html, /#current-experiment-context\s*\{[^}]*gap:\s*14px/s,
        "The Experiment label and select should have a more comfortable separation.");
    assert.match(html, /#current-experiment-select\s*\{[^}]*flex:\s*1 1 0[^}]*max-width:\s*none[^}]*width:\s*0/s,
        "The experiment select should fill the available inner width rather than stop at a fixed maximum.");

    assert.match(html, /<section id="analysis-canvas-panel" class="panel" aria-label="Interpretation">\s*<div class="panel-heading">Interpretation<\/div>/,
        "The analysis canvas panel should be titled Interpretation.");
    assert.match(html, /<aside id="analysis-console-panel" class="panel" aria-label="Event Log">\s*<div class="panel-heading">Event Log<\/div>/,
        "The console panel should be titled Event Log.");

    assert.match(html, /<label for="analysis-schema-select">Schema<\/label>/);
    assert.match(html, /<label for="analysis-corpus-purpose">Population<\/label>/);
    assert.match(html, /<label for="analysis-findings-run-scope">Batches<\/label>/);

    assert.match(html, /#analysis-console-panel #analysis-issue-console summary\s*\{[^}]*position:\s*absolute[^}]*left:\s*13px[^}]*bottom:/s,
        "The Event Log event count should appear below the log text area, aligned left.");
    assert.match(html, /#analysis-console-panel #analysis-issue-console-output\s*\{[^}]*margin-top:\s*0/s,
        "The log text rectangle should use the released space above it.");
    assert.match(html, /id="analysis-issue-console-clear" class="utility-button"[^>]*>Clear<\/button>/);
    assert.match(html, /id="analysis-issue-console-copy" class="utility-button"[^>]*>Copy Log<\/button>/);
    assert.match(html, /#analysis-issue-console-actions button\.utility-button\s*\{[^}]*padding:\s*7px 11px[^}]*font-size:\s*11px/s,
        "Clear and Copy Log should use the same utility-button sizing as Copy Context.");
}


function testExecutionStatusUsesDedicatedFullWidthGridRow() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

    assert.match(
        html,
        /#execution-control-row\s*\{[^}]*display:\s*grid[^}]*grid-template-areas:\s*"experiment controls"\s*"status status"/s,
        "Execution controls should occupy the first row and status should span a dedicated second row."
    );
    assert.match(
        html,
        /#current-experiment-context\s*\{[^}]*grid-area:\s*experiment/s,
        "Current Experiment should occupy the experiment grid area."
    );
    assert.match(
        html,
        /#batch-controls\s*\{[^}]*grid-area:\s*controls/s,
        "Batch controls should occupy the controls grid area."
    );
    assert.match(
        html,
        /#status\s*\{[^}]*grid-area:\s*status[^}]*width:\s*100%[^}]*max-height:\s*3\.2em[^}]*overflow-y:\s*auto/s,
        "Status should have full row width and bounded vertical overflow."
    );
    assert.match(
        html,
        /@media\s*\(max-width:\s*520px\)\s*\{[^}]*grid-template-areas:\s*"experiment"\s*"controls"\s*"status"/s,
        "Narrow layouts should stack experiment, controls and status."
    );
}


function testExecutionViewIsSelectedByDefaultWhenApplied() {
    const elements = createWorkspaceElements();

    setWorkspaceView("execution", elements);

    assert.equal(elements.executionView.hidden, false);
    assert.equal(elements.analysisView.hidden, true);
    assert.equal(elements.executionTab.attributes.get("aria-selected"), "true");
    assert.equal(elements.analysisTab.attributes.get("aria-selected"), "false");
    assert.equal(elements.executionTab.tabIndex, 0);
    assert.equal(elements.analysisTab.tabIndex, -1);
}


function testAnalysisViewCanBeSelectedWithoutChangingExecutionState() {
    const elements = createWorkspaceElements();

    setWorkspaceView("analysis", elements);

    assert.equal(elements.executionView.hidden, true);
    assert.equal(elements.analysisView.hidden, false);
    assert.equal(elements.executionTab.attributes.get("aria-selected"), "false");
    assert.equal(elements.analysisTab.attributes.get("aria-selected"), "true");
    assert.equal(elements.executionTab.tabIndex, -1);
    assert.equal(elements.analysisTab.tabIndex, 0);
}


function testWorkspaceTabClicksSwitchViews() {
    const elements = createWorkspaceElements();
    const cleanup = installWorkspaceNavigation(elements);

    elements.analysisTab.dispatch("click");
    assert.equal(elements.analysisView.hidden, false);
    assert.equal(elements.executionView.hidden, true);

    elements.executionTab.dispatch("click");
    assert.equal(elements.executionView.hidden, false);
    assert.equal(elements.analysisView.hidden, true);

    elements.executionTab.dispatch("keydown", { key: "ArrowRight" });
    assert.equal(elements.analysisView.hidden, false);
    assert.equal(elements.analysisTab.focused, true);

    elements.analysisTab.dispatch("keydown", { key: "ArrowLeft" });
    assert.equal(elements.executionView.hidden, false);
    assert.equal(elements.executionTab.focused, true);

    cleanup();
    assert.equal(elements.executionTab.listeners.get("click").length, 0);
    assert.equal(elements.analysisTab.listeners.get("click").length, 0);
    assert.equal(elements.executionTab.listeners.get("keydown").length, 0);
    assert.equal(elements.analysisTab.listeners.get("keydown").length, 0);
}


function testDocsWorkspaceCanBeSelectedAndHidesOtherViews() {
    const elements = createWorkspaceElements();
    assert.equal(setWorkspaceView("docs", elements), "docs");
    assert.equal(elements.docsView.hidden, false);
    assert.equal(elements.executionView.hidden, true);
    assert.equal(elements.analysisView.hidden, true);
    assert.equal(elements.docsTab.attributes.get("aria-selected"), "true");
    assert.equal(elements.docsTab.tabIndex, 0);
    assert.equal(elements.executionTab.tabIndex, -1);
    assert.equal(elements.analysisTab.tabIndex, -1);
}


function testDocsManifestIsCuratedAndLibrariesAreLocal() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    const manifest = JSON.parse(readFileSync(new URL("../docs/manifest.json", import.meta.url), "utf8"));
    const viewer = readFileSync(new URL("../js/ui/docsViewer.js", import.meta.url), "utf8");
    assert.ok(manifest.documents.some(item => item.id === "workflow" && item.file === "docs/Workflow.md"));
    assert.ok(manifest.documents.some(item => item.id === "workstreams" && item.file === "docs/Workstreams.md"));
    assert.match(html, /id="docs-view-tab"/);
    assert.match(html, /id="docs-navigation"/);
    assert.match(html, /id="docs-article"/);
    assert.match(html, /src="\.\/lib\/marked\/marked\.umd\.js"/);
    assert.match(html, /src="\.\/lib\/dompurify\/purify\.min\.js"/);
    assert.match(viewer, /DOMPurify\.sanitize/);
    assert.match(viewer, /isSafeDocumentPath/);
}


function testUnknownWorkspaceViewIsRejected() {
    const elements = createWorkspaceElements();

    assert.throws(
        () => setWorkspaceView("unknown", elements),
        /Unknown workspace view/
    );
}


function testSplitterKeepsBothPanesWithinAvailableHeight() {
    assert.equal(calculateSecondaryPaneSize(170, 700), 170);
    assert.equal(calculateSecondaryPaneSize(20, 700), 40,
        "The inspection pane should collapse to its title bar, not retain content height.");
    assert.equal(calculateSecondaryPaneSize(900, 700), 550);
    assert.equal(calculateSecondaryPaneSize(Number.POSITIVE_INFINITY, 700), 550);
}


function testSplitterRelaxesMinimumOnShortViewports() {
    assert.equal(calculateSecondaryPaneSize(170, 180), 30);
    assert.equal(calculateSecondaryPaneSize(170, 0), 0);
}




class FakeEventTarget {
    constructor() {
        this.listeners = new Map();
        this.attributes = new Map();
        this.focused = false;
        this.classNames = new Set();
        this.classList = {
            add: name => this.classNames.add(name),
            remove: name => this.classNames.delete(name)
        };
        this.styleValues = new Map();
        this.style = {
            setProperty: (name, value) => this.styleValues.set(name, value)
        };
    }

    addEventListener(type, listener) {
        const entries = this.listeners.get(type) ?? [];
        entries.push(listener);
        this.listeners.set(type, entries);
    }

    removeEventListener(type, listener) {
        const entries = this.listeners.get(type) ?? [];
        this.listeners.set(type, entries.filter(entry => entry !== listener));
    }

    setAttribute(name, value) {
        this.attributes.set(name, value);
    }

    dispatch(type, event = {}) {
        for (const listener of this.listeners.get(type) ?? []) {
            listener({ preventDefault() {}, ...event });
        }
    }

    getAttribute(name) {
        return this.attributes.get(name);
    }

    focus() {
        this.focused = true;
    }
}


function testInspectionSplitterCanCollapseToTitleBarOnly() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    const workspace = readFileSync(new URL("../js/ui/workspace.js", import.meta.url), "utf8");

    assert.match(
        html,
        /--analysis-inspection-min-height:\s*40px/,
        "The CSS grid minimum should match the inspection title bar outer height."
    );
    assert.match(
        html,
        /id="analysis-splitter"[\s\S]*?aria-valuemin="40"/,
        "The splitter accessibility minimum should expose the title-bar-only position."
    );
    assert.match(
        workspace,
        /minSecondarySize:\s*40/,
        "The drag and keyboard clamp should allow the inspection panel to collapse to 40 px."
    );
    assert.equal(calculateSecondaryPaneSize(0, 700), 40);
}


function testValidationFailureComparisonRemainsInInspectionAfterSplitterChanges() {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

    assert.match(
        html,
        /<details id="analysis-validation-failure-comparison" class="analysis-validation-failure-comparison">/,
        "The Experiment comparison disclosure must remain present in the Inspection panel."
    );
    assert.match(
        html,
        /id="analysis-validation-failure-comparison-content"/,
        "The comparison controller's content mount must remain present."
    );
    assert.match(
        html,
        /\.analysis-validation-failure-comparison\s*\{/,
        "The comparison panel styling must remain present."
    );
    const inspectionPanelIndex = html.indexOf('<section id="analysis-inspection-panel"');
    const comparisonPanelIndex = html.indexOf('<details id="analysis-validation-failure-comparison"');
    const inspectionContentIndex = html.indexOf('<div id="analysis-inspection"');
    assert.ok(inspectionPanelIndex >= 0, "The Inspection panel must remain present.");
    assert.ok(
        comparisonPanelIndex > inspectionPanelIndex && comparisonPanelIndex < inspectionContentIndex,
        "The comparison disclosure must remain inside Inspection and before the selected-element detail content."
    );
}


function testSplitterKeyboardAndPointerInteractions() {
    const view = new FakeEventTarget();
    view.requestAnimationFrame = callback => callback();
    const container = new FakeEventTarget();
    const splitter = new FakeEventTarget();

    container.ownerDocument = { defaultView: view };
    let containerHeight = 600;
    container.getBoundingClientRect = () => ({
        height: containerHeight,
        bottom: containerHeight
    });
    splitter.setPointerCapture = () => {};
    const revealTrigger = new FakeEventTarget();

    const cleanup = installAnalysisSplitter({
        container,
        splitter,
        revealTrigger
    });

    assert.equal(container.styleValues.get("--analysis-inspection-height"), "170px");

    splitter.dispatch("keydown", { key: "ArrowUp" });
    assert.equal(container.styleValues.get("--analysis-inspection-height"), "186px");

    splitter.dispatch("pointerdown", { button: 0, pointerId: 1 });
    splitter.dispatch("pointermove", { clientY: 300 });
    assert.equal(container.styleValues.get("--analysis-inspection-height"), "295px");
    splitter.dispatch("pointerup");
    assert.equal(splitter.classNames.has("dragging"), false);

    splitter.dispatch("dblclick");
    assert.equal(container.styleValues.get("--analysis-inspection-height"), "170px");

    cleanup();
    assert.equal(splitter.listeners.get("keydown").length, 0);
    assert.equal(revealTrigger.listeners.get("click").length, 0);
}


function testSplitterInitialisesWhenHiddenWorkspaceBecomesVisible() {
    const view = new FakeEventTarget();
    view.requestAnimationFrame = callback => callback();
    const container = new FakeEventTarget();
    const splitter = new FakeEventTarget();
    const revealTrigger = new FakeEventTarget();

    let visible = false;
    container.ownerDocument = { defaultView: view };
    container.getBoundingClientRect = () => ({
        height: visible ? 600 : 0,
        bottom: visible ? 600 : 0
    });

    const cleanup = installAnalysisSplitter({
        container,
        splitter,
        revealTrigger
    });

    assert.equal(container.styleValues.has("--analysis-inspection-height"), false);

    visible = true;
    revealTrigger.dispatch("click");
    assert.equal(container.styleValues.get("--analysis-inspection-height"), "170px");

    cleanup();
}


function testSplitterAcceptsCustomConstraints() {
    assert.equal(
        calculateSecondaryPaneSize(300, 800, {
            minPrimarySize: 200,
            minSecondarySize: 120,
            splitterSize: 12
        }),
        300
    );

    assert.equal(
        calculateSecondaryPaneSize(900, 800, {
            minPrimarySize: 200,
            minSecondarySize: 120,
            splitterSize: 12
        }),
        588
    );
}


function testAnalysisConsoleSplitterSupportsPointerKeyboardAndReset() {
    const view = new FakeEventTarget();
    view.requestAnimationFrame = callback => callback();
    const container = new FakeEventTarget();
    const splitter = new FakeEventTarget();
    const revealTrigger = new FakeEventTarget();

    container.ownerDocument = { defaultView: view };
    const width = 1200;
    container.getBoundingClientRect = () => ({ width, right: width, left: 0 });
    splitter.setPointerCapture = () => {};

    const cleanup = installAnalysisConsoleSplitter({
        container,
        splitter,
        revealTrigger
    });

    assert.equal(container.styleValues.get("--analysis-console-width"), "320px");
    assert.equal(container.styleValues.get("--analysis-console-min-width"), "180px");
    assert.equal(splitter.attributes.get("aria-valuenow"), "320");

    splitter.dispatch("keydown", { key: "ArrowLeft" });
    assert.equal(container.styleValues.get("--analysis-console-width"), "336px");

    splitter.dispatch("keydown", { key: "ArrowLeft", shiftKey: true });
    assert.equal(container.styleValues.get("--analysis-console-width"), "384px");

    splitter.dispatch("keydown", { key: "Home" });
    assert.equal(container.styleValues.get("--analysis-console-width"), "180px");

    splitter.dispatch("keydown", { key: "End" });
    assert.equal(container.styleValues.get("--analysis-console-width"), "870px");

    splitter.dispatch("dblclick");
    assert.equal(container.styleValues.get("--analysis-console-width"), "320px");

    splitter.dispatch("pointerdown", { button: 0, pointerId: 4 });
    splitter.dispatch("pointermove", { clientX: 800 });
    assert.equal(container.styleValues.get("--analysis-console-width"), "395px");
    splitter.dispatch("pointerup");
    assert.equal(splitter.classNames.has("dragging"), false);

    cleanup();
    assert.equal(splitter.listeners.get("keydown").length, 0);
    assert.equal(revealTrigger.listeners.get("click").length, 0);
}


function testAnalysisConsoleSplitterInitialisesWhenHiddenViewIsRevealed() {
    const view = new FakeEventTarget();
    view.requestAnimationFrame = callback => callback();
    const container = new FakeEventTarget();
    const splitter = new FakeEventTarget();
    const revealTrigger = new FakeEventTarget();

    let visible = false;
    container.ownerDocument = { defaultView: view };
    container.getBoundingClientRect = () => ({
        width: visible ? 1000 : 0,
        right: visible ? 1000 : 0,
        left: 0
    });

    const cleanup = installAnalysisConsoleSplitter({
        container,
        splitter,
        revealTrigger
    });

    assert.equal(container.styleValues.has("--analysis-console-width"), false);
    visible = true;
    revealTrigger.dispatch("click");
    assert.equal(container.styleValues.get("--analysis-console-width"), "320px");

    cleanup();
}


testIssueSynthesisConsoleAndProgressControlsArePresent();
testAnswerPanelShowsCompleteExecutionInstructions();
testPanelTitlesAndConsoleFooterFollowTheUpdatedUiContract();
testExecutionStatusUsesDedicatedFullWidthGridRow();
testExecutionViewIsSelectedByDefaultWhenApplied();
testAnalysisViewCanBeSelectedWithoutChangingExecutionState();
testWorkspaceTabClicksSwitchViews();
testDocsWorkspaceCanBeSelectedAndHidesOtherViews();
testDocsManifestIsCuratedAndLibrariesAreLocal();
testUnknownWorkspaceViewIsRejected();
testSplitterKeepsBothPanesWithinAvailableHeight();
testSplitterRelaxesMinimumOnShortViewports();
testInspectionSplitterCanCollapseToTitleBarOnly();
testValidationFailureComparisonRemainsInInspectionAfterSplitterChanges();
testSplitterKeyboardAndPointerInteractions();
testSplitterInitialisesWhenHiddenWorkspaceBecomesVisible();
testSplitterAcceptsCustomConstraints();
testAnalysisConsoleSplitterSupportsPointerKeyboardAndReset();
testAnalysisConsoleSplitterInitialisesWhenHiddenViewIsRevealed();

console.log("PASS: execution status uses a dedicated full-width row and cannot collapse the workspace.");
console.log("PASS: Execution and Analysis workspace selection updates visibility and tab state.");
console.log("PASS: workspace tabs support pointer and arrow-key navigation.");
console.log("PASS: unknown workspace views are rejected.");
console.log("PASS: analysis splitter sizing respects pane and viewport constraints.");
console.log("PASS: splitter pointer, keyboard, reset and cleanup interactions work.");
console.log("PASS: splitter initialises correctly when its hidden workspace is opened.");
console.log("PASS: splitter sizing supports custom constraints and short viewports.");
console.log("PASS: right-hand analysis console splitter supports pointer, keyboard, reset and cleanup.");
console.log("PASS: right-hand analysis console splitter initialises when the hidden analysis view is revealed.");
console.log("PASS: issue-synthesis console controls are wired and progress bar uses 16 px height.");
