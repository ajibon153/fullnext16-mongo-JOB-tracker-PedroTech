import connectDB from "./db"
import { Board, Column } from "./models"
import mongoose from "mongoose"

interface AggregatedJob {
  _id: mongoose.Types.ObjectId
  boardId: mongoose.Types.ObjectId
  columnId: mongoose.Types.ObjectId
  userId: string
  [key: string]: unknown
}

interface AggregatedColumn {
  _id: mongoose.Types.ObjectId
  boardId: mongoose.Types.ObjectId
  jobApplications: AggregatedJob[]
  [key: string]: unknown
}

interface AggregatedBoard {
  _id: mongoose.Types.ObjectId
  userId: string
  name: string
  columns: AggregatedColumn[]
}

const DEFAULT_COLUMNS = [
    {
        name: "Wish List",
        order: 0
    },
    { name: "Applied", order: 1 },
    { name: "Interviewing", order: 2 },
    { name: "Offer", order: 3 },
    { name: "Rejected", order: 4 }
]

export async function initializeUserBoard(userId: string) {
    try {
        await connectDB()

        // Check if board already exists
        const existingBoard = await Board.findOne({ userId, name: "Job Hunt" })

        if (existingBoard) {
            const pipeline = [
                { $match: { _id: existingBoard._id } },
                {
                    $lookup: {
                        from: "columns",
                        localField: "columns",
                        foreignField: "_id",
                        as: "columns"
                    }
                },
                { $unwind: "$columns" },
                {
                    $lookup: {
                        from: "jobapplications",
                        localField: "columns.jobApplications",
                        foreignField: "_id",
                        as: "columns.jobApplications"
                    }
                },
                {
                    $group: {
                        _id: "$_id",
                        userId: { $first: "$userId" },
                        name: { $first: "$name" },
                        columns: { $push: "$columns" }
                    }
                }
            ]

            const [result] = await Board.aggregate(pipeline)

            const getAllData: AggregatedBoard = {
                ...result,
                _id: result._id.toString(),
                userId: result.userId,
                name: result.name,
                columns: result.columns.map((col: AggregatedColumn) => ({
                    ...col,
                    _id: col._id.toString(),
                    boardId: col.boardId.toString(),
                    jobApplications: col.jobApplications.map((job: AggregatedJob) => ({
                        ...job,
                        _id: job._id.toString(),
                        userId: String(job.userId),
                        boardId: String(job.boardId),
                        columnId: String(job.columnId)
                    }))
                }))
            }

            // console.log('getAllData',getAllData);
            

            return getAllData
        }

        // Create the board
        const board = await Board.create({
            name: "Job Hunt",
            userId,
            columns: []
        })

        // Create default columns
        const columns = await Promise.all(
            DEFAULT_COLUMNS.map((col) =>
                Column.create({
                    name: col.name,
                    order: col.order,
                    boardId: board._id,
                    jobApplication: []
                })
            )
        )

        // Update the board with the new column IDs
        board.columns = columns.map((col) => col._id.toString())
        await board.save()
        console.log("===== init board", board.toObject())

        return board.toObject()
    } catch (err) {
        throw err
    }
}
