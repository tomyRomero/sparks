type Keys = Pick<MouseEvent, "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

/** Whether a click on a link is the browser's to handle: a new tab, a new window, a download. */
export const isForNewTab = ({ metaKey, ctrlKey, shiftKey, altKey }: Keys) => metaKey || ctrlKey || shiftKey || altKey;
