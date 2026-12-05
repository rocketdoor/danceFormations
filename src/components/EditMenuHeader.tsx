import React, { useState, useRef, useEffect } from "react";
import { faPlus, faPenToSquare, faRightLeft } from "@fortawesome/free-solid-svg-icons";


import { addDancerSwatchSize, centerX, centerY, defaultDancerColor, editMenuHeaderHeight, gradientBlurAmount, gradientCircleRadius } from "../constants"
import type { Dancer, Frame } from "../types";
import { useClickOutside } from "../hooks";
import { getSelectedDancers, swapDancerIdentities, transposeDancers } from "../dancerHelpers";
import { addDancer } from "../frameHelpers";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Modal from "./Modal";
import Popover from "./Popover";
import Palette from "../Palette";


export interface EditMenuHeaderProps {
    frames: Frame[];
    selectedIds: string[];
    currentFrame: Frame;
    selectDancers: (ids: string[]) => void;
    setFrames: React.Dispatch<React.SetStateAction<Frame[]>>;
    setEditingDancerId: React.Dispatch<React.SetStateAction<string | null>>;
    updateCurrentFrameDancers: (newDancers: Dancer[]) => void;
    searchQuery: string;
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

export default function EditMenuHeader({ frames, selectedIds, currentFrame, selectDancers, setFrames, setEditingDancerId, updateCurrentFrameDancers, searchQuery, setSearchQuery }: EditMenuHeaderProps) {
    const selectedDancers = getSelectedDancers(currentFrame, selectedIds);
    const selectedDancer = selectedDancers.length === 1 ? selectedDancers[0] : undefined// returns the dancer object

    const [editMenuHeaderWidth, setEditMenuHeaderWidth] = useState<number>(0);
    const editMenuHeaderRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (editMenuHeaderRef.current) {
            setEditMenuHeaderWidth(editMenuHeaderRef.current.getBoundingClientRect().width);
        }
    }, []);

    const [openedDancerList, setOpenedDancerList] = useState<boolean>(false);
    const dancerListRef = useRef<HTMLDivElement>(null);
    useClickOutside(dancerListRef, () => setOpenedDancerList(false))

    const [addFormIsOpen, setAddFormIsOpen] = useState<boolean>(false);
    const [addedDancerName, setAddedDancerName] = useState<string>('');
    const [addedDancerColor, setAddedDancerColor] = useState<string>(defaultDancerColor);

    let headerContent: React.ReactElement;
    if (selectedIds.length === 0) {
        headerContent =
            <>
                <div className="content-cell" style={{ width: '25%', backgroundColor: 'var(--surface)', height: editMenuHeaderHeight }}></div>
                <div className="content-cell" style={{ width: '50%', flexDirection: 'row' }}>
                    <div className="content-cell" style={{ position: 'relative' }}
                        ref={dancerListRef}>
                        <input
                            className="header-input"
                            placeholder="Search..."
                            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                        >

                        </input>

                    </div>
                    <div className="content-cell" style={{ width: '25%' }}
                        onClick={() => {
                            //setFrames(addDancer(frames, { id: crypto.randomUUID(), x: centerX, y: centerY, label: `Dancer ${currentFrame.dancers.length + 1}` })) 
                            setAddFormIsOpen(true);

                        }}>

                        <FontAwesomeIcon icon={faPlus} />
                    </div>
                </div>
                <div className="content-cell" style={{ width: '25%' }}> GROUP </div>

                <Modal isOpen={addFormIsOpen} onClose={() => { setAddFormIsOpen(false); setAddedDancerName(''); setAddedDancerColor(defaultDancerColor) }}
                    children={
                        <>
                            <div className="add-dancer-form">
                                <div className="add-dancer-form-header">
                                    {/* header */}
                                    <div className="content-cell" style={{ width: '25%' }}>
                                        <Popover direction="left"
                                            anchor={
                                                <div className="color-circle" style={{ height: addDancerSwatchSize, width: addDancerSwatchSize, backgroundColor: addedDancerColor }}></div>
                                            }
                                            children={<Palette onSelectColor={setAddedDancerColor} topBottomPadding={5}></Palette>}
                                        ></Popover>

                                    </div>
                                    <div className="content-cell" style={{ width: '50%' }}>
                                        <input
                                            className="add-dancer-name-input"
                                            placeholder="Name..."
                                            value={addedDancerName} onChange={(e) => setAddedDancerName(e.target.value)}
                                        >
                                        </input>
                                    </div>
                                    <div className="content-cell" style={{ width: '25%' }}> GROUP </div>
                                </div>
                                <div className="add-dancer-form-footer">
                                    <div className="confirm-button" onClick={() => {
                                        setFrames(addDancer(frames, { id: crypto.randomUUID(), x: centerX, y: centerY, label: addedDancerName || `Dancer ${currentFrame.dancers.length + 1}`, color: addedDancerColor }));
                                        setAddFormIsOpen(false);
                                        setAddedDancerName('');
                                        setAddedDancerColor(defaultDancerColor)
                                    }
                                    }>
                                        CONFIRM
                                    </div>
                                </div>
                            </div>
                        </>
                    } />
            </>
    }
    else if (selectedIds.length === 1) {
        headerContent =
            <>
                <div className="content-cell" style={{ width: '25%', backgroundColor: selectedDancer?.color ?? 'var(--surface)' }}></div>
                <div className="content-cell" style={{ width: '50%', flexDirection: 'row' }}>
                    <div className="content-cell" style={{ position: 'relative' }}
                        ref={dancerListRef}>
                        <div
                            className="content-cell"
                            style={{ backgroundColor: 'var(--surface)', width: '100%', fontSize: 20, textTransform: 'uppercase' }}
                            onClick={() => setOpenedDancerList(!openedDancerList)}>
                            {selectedDancer ?
                                <span style={{ opacity: '100%' }}>{selectedDancer?.label}</span> : <span style={{ opacity: '50%', fontSize: 19 }}>Add Dancer</span>
                            }

                            {
                                openedDancerList &&

                                <div className="header-dropdown">
                                    {currentFrame.dancers.map((d) => (
                                        <div
                                            key={d.id} className='dropdown-option' onClick={(e) => {
                                                e.stopPropagation();
                                                selectDancers([d.id]);
                                                setOpenedDancerList(false)
                                            }}

                                        >{d.label}</div>
                                    ))
                                    }
                                </div>
                            }
                        </div>

                    </div>
                    <div className="content-cell" style={{ width: '25%' }}
                        onClick={() => { setEditingDancerId(selectedIds[0]) }}
                    >
                        <FontAwesomeIcon icon={faPenToSquare} />
                    </div>
                </div>
                <div className="content-cell" style={{ width: '25%' }}> GROUP </div>
            </>
    }

    else if (selectedIds.length === 2) {
        headerContent =
            <>
                <div className="content-cell" style={{ backgroundColor: selectedDancers[0].color, width: '15%' }}></div>
                <div className="content-cell" style={{ width: '30%' }}> {selectedDancers[0].label} </div>
                <div className="content-cell" style={{ width: '10%' }}
                    onClick={() => {
                        updateCurrentFrameDancers(swapDancerIdentities(currentFrame.dancers, selectedDancers[0].id, selectedDancers[1].id))
                    }}
                >
                    <FontAwesomeIcon icon={faRightLeft} />
                </div>
                <div className="content-cell" style={{ width: '30%' }}>{selectedDancers[1].label}</div>
                <div className="content-cell" style={{ backgroundColor: selectedDancers[1].color, width: '15%' }}></div>
            </>
    }

    else {
        headerContent =
            (
                (selectedDancers.every((d) => d.color === selectedDancers[1].color))
                    ? (<div className="content-cell" style={{ width: '100%', backgroundColor: selectedDancers[0].color }} />)
                    : (<div className="content-cell" style={{ width: '100%' }}>
                        <svg width={editMenuHeaderWidth} height={editMenuHeaderHeight}>
                            <defs>
                                <filter id='blur'>
                                    <feGaussianBlur stdDeviation={gradientBlurAmount} />
                                </filter>
                            </defs>
                            <g filter='url(#blur)'>
                                {transposeDancers(selectedDancers, editMenuHeaderWidth, editMenuHeaderHeight).map((d) =>
                                    <circle key={d.id} cx={d.x} cy={d.y} r={gradientCircleRadius} fill={d.color} ></circle>
                                )}
                            </g>
                        </svg>
                    </div>)

            )
    }


    return (<div
        ref={editMenuHeaderRef}
        style={{ backgroundColor: 'var(--surface)', height: editMenuHeaderHeight, display: 'flex', flexDirection: 'row', alignItems: 'center' }}>

        {headerContent}
    </div>
    )
}