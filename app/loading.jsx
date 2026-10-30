import React from "react";
import { GiCircleClaws } from "react-icons/gi";

export default function RootLoading() {
    return (
        <div className="fixed inset-0 z-99999 bg-[#05080e]/40 backdrop-blur-sm flex flex-col items-center justify-center gap-8 px-4 pointer-events-auto select-none">
            <div className="flex items-center justify-center relative">
                <GiCircleClaws className="text-[150px] font-light animate-spin text-white" />
                <img src="/bb2.png" alt="BattleByte Logo" className="absolute z-50 w-20 h-20 object-contain drop-shadow-[0_0_15px_rgba(0,162,166,0.6)]" />
            </div>
        </div>
    );
}
