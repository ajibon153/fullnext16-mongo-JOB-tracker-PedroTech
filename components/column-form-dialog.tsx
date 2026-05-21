"use client";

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
import { Pencil, Plus } from "lucide-react";
import React, { useState } from "react";

export const COLOR_PRESETS = [
  { name: "Cyan", value: "bg-cyan-500", hex: "#06b6d4" },
  { name: "Purple", value: "bg-purple-500", hex: "#a855f7" },
  { name: "Green", value: "bg-green-500", hex: "#22c55e" },
  { name: "Yellow", value: "bg-yellow-500", hex: "#eab308" },
  { name: "Red", value: "bg-red-500", hex: "#ef4444" },
];

export interface ColumnFormValues {
  name: string;
  color: string;
}

interface ColumnFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  defaultValues?: ColumnFormValues;
  onSubmit: (values: ColumnFormValues) => Promise<void>;
  trigger?: React.ReactNode;
}

export default function ColumnFormDialog({
  open,
  onOpenChange,
  mode,
  defaultValues,
  onSubmit,
  trigger,
}: ColumnFormDialogProps) {
  const [formData, setFormData] = useState<ColumnFormValues>(
    defaultValues ?? { name: "", color: "bg-cyan-500" }
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (open && defaultValues) {
      setFormData(defaultValues);
    }
    if (open && mode === "create") {
      setFormData({ name: "", color: "bg-cyan-500" });
    }
  }, [open, defaultValues, mode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      if (mode === "create") {
        setFormData({ name: "", color: "bg-cyan-500" });
      }
      onOpenChange(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Add New Column" : "Edit Column"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new column for your Kanban board"
              : "Update the column name and color"}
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
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.name.trim()}>
              {isSubmitting
                ? mode === "create"
                  ? "Creating..."
                  : "Saving..."
                : mode === "create"
                ? "Create Column"
                : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CreateColumnTrigger({
  onClick,
  className,
}: {
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      className={className}
      onClick={onClick}
    >
      <Plus className="mr-2 h-4 w-4" />
      Add Column
    </Button>
  );
}

export function EditColumnTrigger({
  onClick,
  className,
}: {
  onClick?: () => void;
  className?: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      className={`flex items-center gap-2 cursor-pointer ${className ?? ""}`}
    >
      <Pencil className="h-4 w-4" />
      Edit Column
    </div>
  );
}