"use client";

// import dynamic from "next/dynamic";
import { Board } from "@/lib/models/models.types";
import KanbanBoardClient from "./kanban-board-client";

// const KanbanBoardClient = dynamic(() => import("./kanban-board-client"), { ssr: false });

export default function KanbanBoardWrapper({ board, userId }: { board: Board; userId: string }) {
  return <KanbanBoardClient board={board} userId={userId} />;
}