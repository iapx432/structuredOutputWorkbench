// One active decision. The caller owns persistence and decides whether to proceed.
export function createUnsavedChanges({ document }) {
    const get = id => document.getElementById(id);
    const dialog = get("unsaved-changes");
    const save = get("unsaved-save");
    const cancel = get("unsaved-cancel");
    let resolve;

    function choose(choice) {
        if (!resolve || (choice === "save" && save.hidden)) return;
        const finish = resolve;
        resolve = null;
        dialog.close();
        finish(choice);
    }
    save.addEventListener("click", () => choose("save"));
    cancel.addEventListener("click", () => choose("cancel"));
    get("unsaved-discard").addEventListener("click", () => choose("discard"));
    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        choose("cancel");
    });

    return function ask(message, { canSave = false } = {}) {
        if (resolve) return Promise.resolve("cancel");
        get("unsaved-message").textContent = message;
        save.hidden = !canSave;
        return new Promise(done => {
            resolve = done;
            dialog.showModal();
            cancel.focus();
        });
    };
}
