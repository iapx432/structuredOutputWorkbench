// Match typed apostrophes, typographic titles and unpunctuated names alike.
export function searchKey(text) {
    return text.toLowerCase().replace(/['‘’]/g, "");
}
