"use client";

import { Board, Column, JobApplication } from "@/lib/models/models.types";
import { Pencil, MoreVertical, Trash2, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import CreateJobApplicationDialog from "./create-job-dialog";
import CreateColumnDialog from "./create-column-dialog";
import ColumnFormDialog from "./column-form-dialog";
import JobApplicationCard from "./job-application-card";
import { updateColumn, deleteColumn } from "@/lib/actions/columns";
import { useBoard } from "@/lib/hooks/useBoards";
import { closestCorners, DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useMemo } from "react";
// import { revalidatePath } from "next/cache";

interface ColConfig {
  color: string;
  iconName: string;
}

interface KanbanBoardProps {
  board: Board;
  userId: string;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Calendar: <Calendar className="h-4 w-4" />,
};

function getIcon(iconName: string): React.ReactNode {
  return ICON_MAP[iconName] || <Calendar className="h-4 w-4" />;
}

function DroppableColumn({
  column,
  config,
  boardId,
  sortedColumns,
  setColumns,
}: {
  column: Column;
  config: ColConfig;
  boardId: string;
  sortedColumns: Column[];
  setColumns: React.Dispatch<React.SetStateAction<Column[]>>;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const { setNodeRef, isOver } = useDroppable({
    id: column._id,
    data: { type: "column", columnId: column._id },
  });

  const sortedJobs = column.jobApplications?.sort((a, b) => a.order - b.order) || [];
  console.log('sortedJobs',sortedJobs);
  
  return (
    <Card className="w-[300px] shrink-0 shadow-md p-0">
      <CardHeader className={`${config.color} text-white rounded-t-lg pb-3 pt-3`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getIcon(config.iconName)}
            <CardTitle className="text-white text-base font-semibold">{column.name}</CardTitle>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="h-6 w-6 flex items-center justify-center text-white hover:bg-white/20 rounded cursor-pointer">
                <MoreVertical className="h-4 w-4" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Column
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={async () => {
                  if (!confirm(`Delete column "${column.name}"?`)) return;
                  await deleteColumn(column._id);
                  setColumns((prev) => prev.filter((c) => c._id !== column._id));
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ColumnFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            mode="edit"
            defaultValues={{ name: column.name, color: column.color || "bg-cyan-500" }}
            onSubmit={async ({ name, color }) => {
              const result = await updateColumn(column._id, { name: name.trim(), color });
              if (result.error) throw new Error(result.error);
              setColumns((prev) =>
                prev.map((c) =>
                  c._id === column._id ? { ...c, name: name.trim(), color } : c
                )
              );
            }}
          />
        </div>
      </CardHeader>

      <CardContent
        ref={setNodeRef}
        className={`space-y-2 pt-4 bg-gray-50/50 min-h-[400px] rounded-b-lg ${isOver ? "ring-2 ring-blue-500" : ""}`}
      >
        <SortableContext items={sortedJobs.map((job) => job._id)} strategy={verticalListSortingStrategy}>
          {sortedJobs.map((job, key) => (
            <SortableJobCard key={key} job={{ ...job, columnId: job.columnId || column._id }} columns={sortedColumns} setColumns={setColumns} />
          ))}
        </SortableContext>
        <CreateJobApplicationDialog columnId={column._id} boardId={boardId} setColumns={setColumns} />
      </CardContent>
    </Card>
  );
}

function SortableJobCard({ job, columns, setColumns }: { job: JobApplication; columns: Column[]; setColumns: React.Dispatch<React.SetStateAction<Column[]>> }) {
  const { attributes, listeners, transform, transition, isDragging, setNodeRef } = useSortable({
    id: job._id,
    data: { type: "job", job },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <JobApplicationCard job={job} columns={columns} dragHandleProps={{ ...attributes, ...listeners }} setColumns={setColumns} />
    </div>
  );
}

export default function KanbanBoardClient({ board, userId }: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const { columns, moveJob, setColumns } = useBoard(board);

  const sortedColumns = columns?.sort((a, b) => a.order - b.order) || [];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  async function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over || !board._id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    let draggedJob: JobApplication | null = null;
    let sourceColumn: Column | null = null;
    let sourceIndex = -1;

    for (const column of sortedColumns) {
      const jobs = column.jobApplications.sort((a, b) => a.order - b.order) || [];
      const jobIndex = jobs.findIndex((j) => j._id === activeId);
      if (jobIndex !== -1) {
        draggedJob = jobs[jobIndex];
        sourceColumn = column;
        sourceIndex = jobIndex;
        break;
      }
    }

    if (!draggedJob || !sourceColumn) return;

    const targetColumn = sortedColumns.find((col) => col._id === overId);
    const targetJob = sortedColumns.flatMap((col) => col.jobApplications || []).find((job) => job._id === overId);

    let targetColumnId: string;
    let newOrder: number;

    if (targetColumn) {
      targetColumnId = targetColumn._id;
      const jobsInTarget = targetColumn.jobApplications.filter((j) => j._id !== activeId).sort((a, b) => a.order - b.order) || [];
      newOrder = jobsInTarget.length;
    } else if (targetJob) {
      const targetJobColumn = sortedColumns.find((col) => col.jobApplications.some((j) => j._id === targetJob._id));
      targetColumnId = targetJob.columnId || targetJobColumn?._id || "";
      if (!targetColumnId) return;

      const targetColumnObj = sortedColumns.find((col) => col._id === targetColumnId);
      if (!targetColumnObj) return;

      const allJobsInTargetOriginal = targetColumnObj.jobApplications.sort((a, b) => a.order - b.order) || [];
      const allJobsInTargetFiltered = allJobsInTargetOriginal.filter((j) => j._id !== activeId) || [];

      const targetIndexInOriginal = allJobsInTargetOriginal.findIndex((j) => j._id === overId);
      const targetIndexInFiltered = allJobsInTargetFiltered.findIndex((j) => j._id === overId);

      if (targetIndexInFiltered !== -1) {
        if (sourceColumn._id === targetColumnId) {
          newOrder = sourceIndex < targetIndexInOriginal ? targetIndexInFiltered + 1 : targetIndexInFiltered;
        } else {
          newOrder = targetIndexInFiltered;
        }
      } else {
        newOrder = allJobsInTargetFiltered.length;
      }
    } else {
      return;
    }

    if (!targetColumnId) return;
    await moveJob(activeId, targetColumnId, newOrder);
  }

  const activeJob = sortedColumns.flatMap((col) => col.jobApplications || []).find((job) => job._id === activeId);

  const columnConfigs: ColConfig[] = useMemo(() => [
    { color: "bg-cyan-500", iconName: "Calendar" },
    { color: "bg-purple-500", iconName: "CheckCircle2" },
    { color: "bg-green-500", iconName: "Mic" },
    { color: "bg-yellow-500", iconName: "Award" },
    { color: "bg-red-500", iconName: "XCircle" },
  ], []);

  function getColumnConfig(index: number, color?: string): ColConfig {
    return { color: color || columnConfigs[index % columnConfigs.length].color, iconName: "Calendar" };
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-4">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {sortedColumns.map((col, key) => {
            const config = getColumnConfig(key, col.color);
            return (
              <DroppableColumn key={key} column={col} config={config} boardId={board._id} sortedColumns={sortedColumns} setColumns={setColumns} />
            );
          })}
          {board && <CreateColumnDialog boardId={board._id} setColumns={setColumns} />}
        </div>
      </div>
      <DragOverlay>
        {activeJob ? (
          <div className="opacity-50">
            <JobApplicationCard job={activeJob} columns={sortedColumns} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
