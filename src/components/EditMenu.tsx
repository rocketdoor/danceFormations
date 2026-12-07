import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { updateDancer } from "../dancerHelpers";
import type { EditMenuHeaderProps } from "./EditMenuHeader";
import EditMenuHeader from "./EditMenuHeader";
import { faX } from "@fortawesome/free-solid-svg-icons";
import type React from "react";
import { useRef, useState } from "react";
import Palette from "../Palette";
import { doubleClickTimeout, editMenuCellCircleSize, editMenuCellFontSize } from "../constants";


interface EditMenuProps extends Omit<EditMenuHeaderProps, 'searchQuery' | 'setSearchQuery'> {
    svgHeight: number;
}

export default function EditMenu({ frames, selectedIds, currentFrame, selectDancers, setFrames, setEditingDancerId, svgHeight, updateCurrentFrameDancers }: EditMenuProps) {
    const [searchQuery, setSearchQuery] = useState<string>('');
    const timeoutIds = useRef<Map<string, number>>(new Map());

    let mainContent: React.ReactElement;
    if (selectedIds.length === 0) {
        mainContent = <>
            <div style={{ flex: 1, overflowY: 'auto' }}>
                {currentFrame.dancers.filter((d) => d.label?.toLowerCase().includes(searchQuery.toLowerCase())).map((d) =>
                    <div key={d.id} style={{ height: 50, display: 'flex' }}>
                        <div className="content-cell" style={{ width: '15%' }}>
                            <div className="color-circle" style={{ height: editMenuCellCircleSize, width: editMenuCellCircleSize, backgroundColor: d.color }}></div>
                        </div>
                        <div className="content-cell" style={{ width: '50%', fontSize: editMenuCellFontSize }}
                            onClick={() => {
                                if (timeoutIds.current.has(d.id)) { }
                                else {
                                    timeoutIds.current.set(d.id, setTimeout(() => {
                                        selectDancers([d.id]);
                                        timeoutIds.current.delete(d.id)
                                    }, doubleClickTimeout))
                                }
                            }}
                            onDoubleClick={() => {
                                clearTimeout(timeoutIds.current.get(d.id));
                                timeoutIds.current.delete(d.id)
                                setEditingDancerId(d.id)
                            }}
                        >{d.label}</div>
                        <div className="content-cell" style={{ width: '25%' }}> Group </div>
                        <div className="content-cell" style={{ width: '10%' }}>
                            <FontAwesomeIcon style={{ color: 'var(--accent-2)' }} icon={faX} />
                        </div>
                    </div>
                )}
            </div>
        </>
    }
    else {
        mainContent =
            <>
                <Palette onSelectColor={(c) => updateCurrentFrameDancers(selectedIds.reduce((acc, id) => updateDancer(acc, id, { color: c }), currentFrame.dancers))} />
            </>
    }

    return (
        // overflow: hidden makes so that the border radius becomes a clipping mask for the children
        <div className='edit-menu' style={{ height: 0.60 * svgHeight }}>

            <EditMenuHeader frames={frames} selectedIds={selectedIds} currentFrame={currentFrame} selectDancers={selectDancers} setFrames={setFrames} setEditingDancerId={setEditingDancerId} updateCurrentFrameDancers={updateCurrentFrameDancers} searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

            {mainContent}
        </div>
    )
}