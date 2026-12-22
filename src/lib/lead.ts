/** Most big letters start a little inside their box. This moves them out (in em), so that they line up with the text below. */
export const lead = (word: string) => (/^[AVY]/.test(word) ? 0 : -0.031)
