"use client";

import { useRef, useState } from "react";

const hasFiles = ({ dataTransfer }: React.DragEvent) => dataTransfer.types.includes("Files");

const pictureIn = ({ files }: DataTransfer) => Array.from(files).find((file) => file.type.startsWith("image/"));

export function useFileDrop(onPicture: (file: File) => void) {
  const [dragging, setDragging] = useState(false);
  // Counts what's entered and left, because moving over a child also leaves its parent.
  const depth = useRef(0);
  const move = (event: React.DragEvent, by: 1 | -1) => {
    if (!hasFiles(event)) return;
    depth.current += by;
    setDragging(depth.current > 0);
  };

  return {
    dragging,
    handlers: {
      onDragEnter: (event: React.DragEvent) => move(event, 1),
      onDragLeave: (event: React.DragEvent) => move(event, -1),
      onDragOver: (event: React.DragEvent) => {
        if (hasFiles(event)) event.preventDefault();
      },
      onDrop: (event: React.DragEvent) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        const picture = pictureIn(event.dataTransfer);
        if (picture) onPicture(picture);
      },
      onPaste: (event: React.ClipboardEvent) => {
        const picture = pictureIn(event.clipboardData);
        if (!picture) return;
        event.preventDefault();
        onPicture(picture);
      },
    },
  };
}
