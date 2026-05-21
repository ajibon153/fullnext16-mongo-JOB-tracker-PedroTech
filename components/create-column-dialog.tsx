"use client";

import { Plus } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import React, { useState } from "react";
import { createColumn } from "@/lib/actions/columns";

interface CreateColumnDialogProps {
  boardId: string;
  onColumnCreated?: () => void;
}

const COLOR_PRESETS = [
  { name: "Cyan", value: "bg-cyan-500", hex: "#06b6d4" },
  { name: "Purple", value: "bg-purple-500", hex: "#a855f7" },
  { name: "Green", value: "bg-green-500", hex: "#22c55e" },
  { name: "Yellow", value: "bg-yellow-500", hex: "#eab308" },
  { name: "Red", value: "bg-red-500", hex: "#ef4444" },
];

const INITIAL_FORM_DATA = {
  name: "",
  color: "bg-cyan-500",
};

export default function CreateColumnDialog({
  boardId,
  onColumnCreated,
}: CreateColumnDialogProps) {
  const [open, setOpen] = useState<boolean>(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.name.trim()) return;

    setIsSubmitting(true);

    try {
      const result = await createColumn({
        boardId,
        name: formData.name.trim(),
        color: formData.color,
      });

      if (!result.error) {
        setFormData(INITIAL_FORM_DATA);
        setOpen(false);
        onColumnCreated?.();
      } else {
        console.error("Failed to create column:", result.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="min-w-[200px] h-12 justify-start text-muted-foreground border-dashed border-2 hover:border-solid hover:bg-muted/50"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Column
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Column</DialogTitle>
          <DialogDescription>
            Create a new column for your Kanban board
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="columnName">Column Name *</Label>
            <Input
              id="columnName"
              required
              placeholder="e.g., Phone Interview"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-3">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  title={preset.name}
                  onClick={() => setFormData({ ...formData, color: preset.value })}
                  className={`w-8 h-8 rounded-full ${preset.value} transition-all ${
                    formData.color === preset.value
                      ? "ring-2 ring-offset-2 ring-primary scale-110"
                      : "hover:scale-110 opacity-80 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.name.trim()}>
              {isSubmitting ? "Creating..." : "Create Column"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}