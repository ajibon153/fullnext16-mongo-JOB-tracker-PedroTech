import React from "react"
import "./loading.css"

const Loading = () => {
    return (
        <div className="fixed w-screen h-screen top-0 left-0 flex items-center justify-center ">
            <div className="absolute w-full h-full bg-black/20 z-[1000] pr-12" />
            <span className="loader z-[1100]"></span>
        </div>
    )
}

export default Loading
