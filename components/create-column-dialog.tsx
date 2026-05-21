"use client";

import { useState } from "react";
import ColumnFormDialog from "./column-form-dialog";
import { createColumn } from "@/lib/actions/columns";

interface CreateColumnDialogProps {
  boardId: string;
  onColumnCreated?: () => void;
}

export default function CreateColumnDialog({
  boardId,
  onColumnCreated,
}: CreateColumnDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <ColumnFormDialog
      open={open}
      onOpenChange={setOpen}
      mode="create"
      onSubmit={async ({ name, color }) => {
        const result = await createColumn({ boardId, name: name.trim(), color });
        if (result.error) throw new Error(result.error);
        onColumnCreated?.();
      }}
      trigger={
        <button
          className="min-w-[200px] h-12 justify-start text-muted-foreground border-dashed border-2 hover:border-solid hover:bg-muted/50 flex items-center px-3 cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="mr-2 h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
          Add Column
        </button>
      }
    />
  );
}