"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NewMessageDialog } from "./new-message-dialog";

export function NewMessageButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} className="bg-say-on-room">
        New message
      </Button>
      <NewMessageDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
