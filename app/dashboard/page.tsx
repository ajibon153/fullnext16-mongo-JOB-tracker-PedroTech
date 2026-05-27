import { getSession } from "@/lib/auth/auth"
import connectDB from "@/lib/db"
import { Board } from "@/lib/models"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import KanbanBoard from "@/components/kanban-board-wrapper"
import { initializeUserBoard } from "@/lib/init-user-board"
import Loading from "@/components/ui/loading"

async function DashboardPage() {
    const session = await getSession()
    const board = await initializeUserBoard(session?.user.id ?? "")

    if (!session?.user) {
        redirect("/sign-in")
    }

    console.log("====== board", board)

    return (
        <div className="min-h-screen bg-white">
            <div className="container mx-auto p-6">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-black">Job Hunt</h1>
                    <p className="text-gray-600">Track your job applications</p>
                </div>
                <KanbanBoard board={board} userId={session.user.id} />
            </div>
        </div>
    )
}

export default async function Dashboard() {
    return (
        <Suspense fallback={<Loading />}>
            <DashboardPage />
        </Suspense>
    )
}
