"use server";

// import { revalidatePath } from "next/cache";
import { getSession } from "../auth/auth";
import connectDB from "../db";
import { Board, Column } from "../models";

interface CreateColumnData {
  boardId: string;
  name: string;
  color?: string;
}

export async function createColumn(data: CreateColumnData) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const { boardId, name, color } = data;

  if (!name || !boardId) {
    return { error: "Missing required fields" };
  }

  // Verify board ownership
  const board = await Board.findOne({
    _id: boardId,
    userId: session.user.id,
  });

  if (!board) {
    return { error: "Board not found" };
  }

  // Calculate next order based on max existing column order
  const maxOrderColumn = await Column.findOne({ boardId })
    .sort({ order: -1 })
    .select("order")
    .lean();

  const newOrder = maxOrderColumn ? (maxOrderColumn.order as number) + 1 : 0;

  const column = await Column.create({
    name,
    boardId,
    order: newOrder,
    jobApplications: [],
    color: color || "bg-cyan-500",
  });

  // Add column to board
  await Board.findByIdAndUpdate(boardId, {
    $push: { columns: column._id },
  });

  // revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(column)) };
}

export async function updateColumn(
  id: string,
  updates: {
    name?: string;
    order?: number;
    color?: string;
  }
) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  const column = await Column.findById(id);

  if (!column) {
    return { error: "Column not found" };
  }

  // Verify board ownership
  const board = await Board.findOne({
    _id: column.boardId,
    userId: session.user.id,
  });

  if (!board) {
    return { error: "Unauthorized" };
  }

  const updated = await Column.findByIdAndUpdate(id, updates, { new: true });

  // revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(updated)) };
}

export async function deleteColumn(id: string) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  const column = await Column.findById(id);

  if (!column) {
    return { error: "Column not found" };
  }

  // Verify board ownership
  const board = await Board.findOne({
    _id: column.boardId,
    userId: session.user.id,
  });

  if (!board) {
    return { error: "Unauthorized" };
  }

  // Remove column from board
  await Board.findByIdAndUpdate(column.boardId, {
    $pull: { columns: id },
  });

  // Delete column
  await Column.deleteOne({ _id: id });

  // revalidatePath("/dashboard");

  return { success: true };
}