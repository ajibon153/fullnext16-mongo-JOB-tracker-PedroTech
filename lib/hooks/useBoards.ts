"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Board, Column, JobApplication } from "../models/models.types";
import { updateJobApplication } from "../actions/job-applications";
import { createColumn as createColumnAction } from "../actions/columns";

export function useBoard(initialBoard?: Board | null) {
  const [columns, setColumns] = useState<Column[]>(initialBoard?.columns || []);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function refreshBoard() {
    router.refresh();
  }

  async function addColumn(name: string) {
    if (!board?._id) return { error: "No board selected" };

    const maxOrder = columns.reduce((max, col) => Math.max(max, col.order), -1);
    const newColumn: Column = {
      _id: `temp-${Date.now()}`,
      name,
      boardId: board._id,
      order: maxOrder + 1,
      jobApplications: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setColumns((prev) => [...prev, newColumn]);

    try {
      const result = await createColumnAction({
        boardId: board._id,
        name,
      });

      if (result.error) {
        setColumns((prev) => prev.filter((col) => col._id !== newColumn._id));
        return result;
      }

      return result;
    } catch (err) {
      setColumns((prev) => prev.filter((col) => col._id !== newColumn._id));
      console.error("Error adding column:", err);
      return { error: "Failed to add column" };
    }
  }

  async function moveJob(
    jobApplicationId: string,
    newColumnId: string,
    newOrder: number
  ) {
    setColumns((prev) => {
      const newColumns = prev.map((col) => ({
        ...col,
        jobApplications: [...col.jobApplications],
      }));

      let jobToMove: JobApplication | null = null;
      let oldColumnId: string | null = null;

      for (const col of newColumns) {
        const jobIndex = col.jobApplications.findIndex(
          (j) => j._id === jobApplicationId
        );
        if (jobIndex !== -1 && jobIndex !== undefined) {
          jobToMove = col.jobApplications[jobIndex];
          oldColumnId = col._id;
          col.jobApplications = col.jobApplications.filter(
            (job) => job._id !== jobApplicationId
          );
          break;
        }
      }

      if (jobToMove && oldColumnId) {
        const targetColumnIndex = newColumns.findIndex(
          (col) => col._id === newColumnId
        );
        if (targetColumnIndex !== -1) {
          const targetColumn = newColumns[targetColumnIndex];
          const currentJobs = targetColumn.jobApplications || [];

          const updatedJobs = [...currentJobs];
          updatedJobs.splice(newOrder, 0, {
            ...jobToMove,
            columnId: newColumnId,
            order: newOrder * 100,
          });

          const jobsWithUpdatedOrders = updatedJobs.map((job, idx) => ({
            ...job,
            order: idx * 100,
          }));

          newColumns[targetColumnIndex] = {
            ...targetColumn,
            jobApplications: jobsWithUpdatedOrders,
          };
        }
      }

      return newColumns;
    });

    try {
      await updateJobApplication(jobApplicationId, {
        columnId: newColumnId,
        order: newOrder,
      });
    } catch (err) {
      console.error("Error", err);
    }
  }

  return { columns, error, moveJob, addColumn, refreshBoard };
}