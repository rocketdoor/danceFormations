
import './App.css'
import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircle as faCircleRegular } from '@fortawesome/free-regular-svg-icons';
import {
  faMinus, faU, faChevronDown, faPlus, faArrowRight, faArrowLeft, faPenToSquare, faRightLeft,
  faDownload, faPlusCircle,
  faMinusCircle,
  faUpload
} from '@fortawesome/free-solid-svg-icons';



import type { Dancer, FormationControl, Frame, Point } from './types'
import {
  updateDancer, swapDancers, cloneDancersToNewFrame,
  getSelectedDancers
} from './dancerHelpers'
import { updateFrame, addFrameAfter, shiftFrames, addDancer, deleteDancer, getCurrentFrame } from './frameHelpers'
import { interpolateFrames, getHandles, moveHandles, rotatePoint } from './pathHelpers'
import { saveToLocal, loadFromLocal, importFromFile, exportToFile } from './persistence'
import {
  svgHeight, svgWidth, spacingX, spacingY, centerX, centerY, radius, standardFrameGap, standardFrameLength, rotateHandleOffset,
  selectBoxColor, selectBoxOpacity, selectBoxStroke, selectBoxStrokeWidth, rectangleThreshold,
  arrowheadHeight,
  arrowheadWidth,
  handleRadius,
  dancerRadius,
  timelineHeight
} from './constants'
import { computeFormationDancers, getMidpointOffsetY, getRotateHandleReach, updateFormationFromDrag } from './formationHelpers';
// import { useClickOutside } from './hooks';
import EditMenu from './components/EditMenu';

function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(value, max))
}

function timeToX(time: number, totalDuration: number, timelineWidth: number): number {
  const pixelsPerSecond = timelineWidth / totalDuration;
  return time * pixelsPerSecond;
}

function xToTime(x: number, totalDuration: number, timelineWidth: number): number {
  const secondsPerPixel = totalDuration / timelineWidth;
  return x * secondsPerPixel;
}

export default function App() {
  const [frames, setFrames] = useState<Frame[]>(() => loadFromLocal() ?? [
    {
      id: "frame-1",
      dancers: [
        { id: '1', x: 100, y: 100, label: "Dancer 1" },
        { id: '2', x: 150, y: 100, label: "Dancer 2" },
        { id: '3', x: 200, y: 100, label: "Dancer 3" },
        { id: '4', x: 250, y: 100, label: "Dancer 4" },
        { id: '5', x: 300, y: 100, label: "Dancer 5" },
        { id: '6', x: 350, y: 100, label: "Dancer 6" },
        { id: '7', x: 400, y: 100, label: "Dancer 7" }
      ],
      startTime: 0,
      endTime: 10,
    },
  ]);

  useEffect(() => { saveToLocal(frames) }, [frames])

  const [theme, setTheme] = useState<'afterhours' | 'spotlight'>('afterhours');

  const [currentTime, setCurrentTime] = useState<number>(0);

  const currentFrame = getCurrentFrame(frames, currentTime); // every time after updating currentFrameId, it finds which is the frame, then derives the dancers positions from it
  const currentFrameIndex = frames.findIndex((f) => f.id === currentFrame.id);
  const nextFrameIndex = currentFrameIndex + 1;
  const nextFrame = frames[nextFrameIndex];
  const prevFrame = frames[currentFrameIndex - 1]

  let t = 0;
  if (nextFrame) {
    const gap = nextFrame.startTime - currentFrame.endTime;
    t = gap <= 0 ? 1 : clamp(0, 1, (currentTime - currentFrame.endTime) / gap);
  }
  const displayedDancers = nextFrame ? interpolateFrames(currentFrame, nextFrame, t) : currentFrame.dancers;
  const [editingDancerId, setEditingDancerId] = useState<string | null>(null);

  // variables used to control which dancer is being dragged
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // used to control which dancer is currently selected
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // used to control if currently, the swap option is selected
  const [swapping, setSwapping] = useState<boolean>(false);

  const [draggedHandle, setDraggedHandle] = useState<{ dancerId: string, which: 'start' | 'end' } | null>(null);

  const [draggingFormationHandle, setDraggingFormationHandle] = useState<'move' | 'resize' | 'resizeX' | 'resizeY' | 'rotate' | 'scale' | 'scaleX' | 'scaleY' | null>(null);

  const [activeFormation, setActiveFormation] = useState<FormationControl | null>(null);

  const [rectangleStartCoordinates, setRectangleStartCoordinates] = useState<Point | null>(null)
  const [rectangleEndCoordinates, setRectangleEndCoordinates] = useState<Point | null>(null)

  const [timelineExpanded, setTimelineExpanded] = useState<boolean>(true);

  const svgRef = useRef<SVGSVGElement>(null); // useref gives a box that holds values between re-renders, unlike usestate

  const [timelineWidth, setTimelineWidth] = useState<number>(0);
  const timelineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (timelineRef.current) {
      setTimelineWidth(timelineRef.current.getBoundingClientRect().width);
    }
  }, ([]));
  const [draggingPlayhead, setDraggingPlayhead] = useState<boolean>(false);

  const centerIndex = activeFormation ? (activeFormation.dancerIds.length - 1) / 2 : (currentFrame.dancers.length - 1) / 2;

  const totalLength = frames[frames.length - 1].endTime;

  const selectedTarget = selectedIds.length === 1 ? nextFrame?.dancers.find((d) => d.id === selectedIds[0]) : undefined;
  const selectedDancers = getSelectedDancers(currentFrame, selectedIds);
  const selectedDancer = selectedDancers.length === 1 ? selectedDancers[0] : undefined// returns the dancer object
  const selectedHandles = selectedDancer && selectedTarget ? getHandles(selectedDancer, selectedTarget) : null;

  const rotateHandlePos = activeFormation ? rotatePoint(
    { x: activeFormation.centerX, y: activeFormation.centerY - (getRotateHandleReach(activeFormation, centerIndex) + rotateHandleOffset) },
    { x: activeFormation.centerX, y: activeFormation.centerY },
    activeFormation.baseAngle ?? 0
  ) : null;
  const midPointLocal = activeFormation ?
    {
      x: activeFormation?.centerX,
      y: activeFormation?.centerY - getMidpointOffsetY(activeFormation, centerIndex)
    }
    : null
  const movePos = activeFormation && midPointLocal
    ? rotatePoint(midPointLocal, { x: activeFormation.centerX, y: activeFormation.centerY }, activeFormation.baseAngle ?? 0) : null

  const spacingXHandlePos = activeFormation && (activeFormation.type === 'vee' || activeFormation.type === 'line') ? rotatePoint
    ({ x: activeFormation.centerX + activeFormation.spacingX! * centerIndex, y: activeFormation.centerY - getMidpointOffsetY(activeFormation, centerIndex) },
      { x: activeFormation.centerX, y: activeFormation.centerY },
      activeFormation.baseAngle ?? 0
    ) : null
  const spacingYHandlePos = activeFormation && activeFormation.type === 'vee' ? rotatePoint
    ({ x: activeFormation.centerX, y: activeFormation.centerY - activeFormation.spacingY! * centerIndex },
      { x: activeFormation.centerX, y: activeFormation.centerY },
      activeFormation.baseAngle ?? 0
    ) : null
  const scalingXHandlePos = activeFormation && activeFormation.type === 'selection' ? rotatePoint
    ({ x: Math.max(...activeFormation.offsets!.map((o) => o.dx)) * (activeFormation.scaleX ?? 1) * (activeFormation.scale ?? 1) + activeFormation.centerX + dancerRadius, y: activeFormation.centerY },
      { x: activeFormation.centerX, y: activeFormation.centerY },
      activeFormation.baseAngle ?? 0) : null
  const scalingYHandlePos = activeFormation && activeFormation.type === 'selection' ? rotatePoint
    ({ x: activeFormation.centerX, y: activeFormation.centerY + Math.min(...activeFormation.offsets!.map((o) => o.dy)) * (activeFormation.scaleY ?? 1) * (activeFormation.scale ?? 1) - dancerRadius },
      { x: activeFormation.centerX, y: activeFormation.centerY },
      activeFormation.baseAngle ?? 0) : null
  const scalingHandlePos = activeFormation && activeFormation.type === 'selection' ? rotatePoint
    ({ x: Math.max(...activeFormation.offsets!.map((o) => o.dx)) * (activeFormation.scaleX ?? 1) * (activeFormation.scale ?? 1) + activeFormation.centerX + dancerRadius + rotateHandleOffset, y: activeFormation.centerY },
      { x: activeFormation.centerX, y: activeFormation.centerY },
      activeFormation.baseAngle ?? 0) : null
  const selectionBounds = activeFormation && activeFormation.type === 'selection' ?
    {
      upmost: (Math.min(...activeFormation.offsets!.map((o) => o.dy))) * (activeFormation.scaleY ?? 1) * (activeFormation.scale ?? 1) - dancerRadius,
      downmost: (Math.max(...activeFormation.offsets!.map((o) => o.dy))) * (activeFormation.scaleY ?? 1) * (activeFormation.scale ?? 1) + dancerRadius,
      rightmost: (Math.max(...activeFormation.offsets!.map((o) => o.dx))) * (activeFormation.scaleX ?? 1) * (activeFormation.scale ?? 1) + dancerRadius,
      leftmost: (Math.min(...activeFormation.offsets!.map((o) => o.dx))) * (activeFormation.scaleX ?? 1) * (activeFormation.scale ?? 1) - dancerRadius
    } : null

  const rotatedSelectionPoints = selectionBounds && {
    point1: rotatePoint({ x: activeFormation!.centerX + selectionBounds.leftmost, y: activeFormation!.centerY + selectionBounds.upmost }, { x: activeFormation!.centerX, y: activeFormation!.centerY }, activeFormation!.baseAngle ?? 0),
    point2: rotatePoint({ x: activeFormation!.centerX + selectionBounds.rightmost, y: activeFormation!.centerY + selectionBounds.upmost }, { x: activeFormation!.centerX, y: activeFormation!.centerY }, activeFormation!.baseAngle ?? 0),
    point3: rotatePoint({ x: activeFormation!.centerX + selectionBounds.rightmost, y: activeFormation!.centerY + selectionBounds.downmost }, { x: activeFormation!.centerX, y: activeFormation!.centerY }, activeFormation!.baseAngle ?? 0),
    point4: rotatePoint({ x: activeFormation!.centerX + selectionBounds.leftmost, y: activeFormation!.centerY + selectionBounds.downmost }, { x: activeFormation!.centerX, y: activeFormation!.centerY }, activeFormation!.baseAngle ?? 0)
  }

  const uploadButtonRef = useRef<HTMLInputElement>(null);






  function getSvgCoords(e: React.PointerEvent<SVGSVGElement>): { x: number, y: number } {
    const rect = svgRef.current!.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const x = px * (svgWidth / rect.width);
    const y = py * (svgHeight / rect.height);
    return { x, y };
  }

  function getTimelineCoords(e: React.PointerEvent<HTMLDivElement>): number {
    const timeline = timelineRef.current!.getBoundingClientRect();
    const px = e.clientX - timeline.left;
    const x = px * (timelineWidth / timeline.width);
    return x;
  }

  function updateCurrentFrameDancers(newDancers: Dancer[]) {
    setFrames(updateFrame(frames, currentFrame.id, { dancers: newDancers }));
  }

  function renameDancer(dancer: Dancer, newLabel: string) {
    // passes through each dancer on the current frame, finds the one that has the new name (newLabel) 
    // and doesnt have the same id as the dancer im editing
    const collidingDancer = currentFrame.dancers.find((d) => d.label === newLabel && d.id !== dancer.id)

    if (collidingDancer) {
      updateCurrentFrameDancers(swapDancers([collidingDancer, dancer], collidingDancer.id, dancer.id))
    }
    else {
      updateCurrentFrameDancers(updateDancer(currentFrame.dancers, dancer.id, { label: newLabel }))
    }

    setEditingDancerId(null);
  }

  function selectDancers(ids: string[]) {
    setSelectedIds(ids)
    if (ids.length != 0) {
      const dancers = currentFrame.dancers.filter((d) => ids.includes(d.id))
      let sumX = 0
      dancers.forEach((d) => sumX = sumX + d.x)
      const averageX = sumX / dancers.length
      let sumY = 0
      dancers.forEach((d) => sumY = sumY + d.y)
      const averageY = sumY / dancers.length
      const offsets = dancers.map((d) => { return { id: d.id, dx: d.x - averageX, dy: d.y - averageY } })
      setActiveFormation({ type: 'selection', centerX: averageX, centerY: averageY, offsets: offsets, dancerIds: dancers.map((d) => { return d.id }) })
    }
    else (setActiveFormation(null));
  }


  return (
    <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center' }}>

      <div className='side-spacer' style={{ marginRight: 1 }}>
        <button
          style={{ display: 'none' }}
          onClick={() => {
            const next = theme === 'afterhours' ? 'spotlight' : 'afterhours';
            setTheme(next);
            document.documentElement.setAttribute('data-theme', next);
          }}>
          {theme}
        </button>

        <select
          style={{ display: 'none' }}
          onChange={(e) => {
            document.documentElement.style.setProperty('--sans', e.target.value)
          }}>
          <option value="'Space Grotesk'"> Space Grotesk</option>
          <option value="'Inter Tight'"> Inter Tight</option>
          <option value="'Bricolage Grotesque'"> Bricolage Grotesque</option>
          <option value="'Roboto Condensed'"> Roboto Condensed</option>
        </select>



        <div className='button-row'>
          <button className='tool-button' title='Add Dancer' onClick={() =>
            setFrames(addDancer(frames, { id: crypto.randomUUID(), x: centerX, y: centerY, label: `Dancer ${currentFrame.dancers.length + 1}` }))}>
            <FontAwesomeIcon icon={faPlusCircle} />
          </button>
          <button className='tool-button' title='Remove Dancer' disabled={selectedIds.length !== 1}
            onClick={() => setFrames(deleteDancer(frames, selectedIds[0]))}>
            <FontAwesomeIcon icon={faMinusCircle} />
          </button>
        </div>
        <div className='button-row'>
          <button className='tool-button' title="Edit Dancer" disabled={selectedIds.length !== 1}
            onClick={() => setEditingDancerId(selectedIds[0])}>
            <FontAwesomeIcon icon={faPenToSquare} />
          </button>

          <button className='tool-button' title="Swap Dancers" disabled={selectedIds.length > 2}
            onClick={() => {
              if (selectedIds.length == 1) {
                setSwapping(true)
              }
              else {
                updateCurrentFrameDancers(swapDancers(currentFrame.dancers, selectedIds[0], selectedIds[1]))
                selectDancers([]);
              }
            }
            }>
            <FontAwesomeIcon icon={faRightLeft} />
          </button>
        </div>

        <EditMenu
          svgHeight={svgHeight} updateCurrentFrameDancers={updateCurrentFrameDancers}
          frames={frames} selectedIds={selectedIds} currentFrame={currentFrame} selectDancers={selectDancers} setFrames={setFrames} setEditingDancerId={setEditingDancerId} />


      </div>

      <div className='stage-wrapper' style={{ position: 'relative' }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ height: '100vh', aspectRatio: '4/3', border: '1px solid #ccc' }}
          ref={svgRef}

          onPointerDown={(e) => {
            setRectangleStartCoordinates(getSvgCoords(e))
          }}

          onPointerMove={(e) => {
            const { x, y } = getSvgCoords(e);
            if (rectangleStartCoordinates != null) {
              setRectangleEndCoordinates(getSvgCoords(e));
            }
            if (draggedHandle != null) {
              const dancer = currentFrame.dancers.find((d) => d.id === draggedHandle.dancerId)!;
              const target = nextFrame.dancers.find((d) => d.id === draggedHandle.dancerId);

              if (target) {
                const handles = getHandles(dancer, target);
                updateCurrentFrameDancers(updateDancer(currentFrame.dancers, draggedHandle.dancerId,
                  {
                    pathToNext: moveHandles(handles, draggedHandle.which, { x, y })
                  }
                ))
              }

              return;
            }

            if (draggedId != null) {
              updateCurrentFrameDancers(updateDancer(currentFrame.dancers, draggedId, { x, y }));
            }

            if (draggingFormationHandle && activeFormation) {
              const updatedFormation = updateFormationFromDrag(activeFormation, draggingFormationHandle, { x, y }, centerIndex);
              setActiveFormation(updatedFormation);
              updateCurrentFrameDancers(computeFormationDancers(currentFrame.dancers, updatedFormation));
              return;
            }
          }
          }

          onPointerUp={(e) => {
            setDraggedId(null);
            setDraggedHandle(null);
            setDraggingFormationHandle(null);
            const endCoords = getSvgCoords(e); // using setRectangleEndCoordinates here wouldnt update, so passing the coords onto a local variable allows me to use them

            if (rectangleStartCoordinates && endCoords) {
              const startX = Math.min(rectangleStartCoordinates.x, endCoords.x)
              const startY = Math.min(rectangleStartCoordinates.y, endCoords.y)
              const endX = Math.max(rectangleStartCoordinates.x, endCoords.x)
              const endY = Math.max(rectangleStartCoordinates.y, endCoords.y)
              const width = Math.abs(rectangleStartCoordinates.x - endCoords.x)
              const height = Math.abs(rectangleStartCoordinates.y - endCoords.y)
              if ((width < rectangleThreshold) || (height < rectangleThreshold)) {
                setSwapping(false);
                selectDancers([]);
              }
              else {
                const selectedDancers = currentFrame.dancers.filter((d) => (d.x > startX && d.x < endX && d.y > startY && d.y < endY))
                selectDancers(selectedDancers.map((d) => d.id))
              }
            }
            setRectangleStartCoordinates(null);
            setRectangleEndCoordinates(null);
          }}
        >
          {/* defs is a container for things that arent drawn where they sit  */}
          {/* for example: marker sits here, on the beginning of the svg, but will be drawn with the radial lines for the scale */}
          <defs>
            <marker id='arrowheadMarker' viewBox={`0 0 ${arrowheadWidth} ${arrowheadHeight}`}
              refX={arrowheadWidth} refY={arrowheadHeight / 2} markerWidth={arrowheadWidth} markerHeight={arrowheadHeight}
              orient="auto">
              <polygon points="0,0 0,10 10,5" stroke='var(--text)' fill='var(--text)'></polygon>
            </marker>
          </defs>
          {/* a && b returns a if a is false, otherwise, returns b */}
          {/* render the dancers' future places */}

          {nextFrame && nextFrame.dancers.map((dancer) => (
            <circle
              className='dancer-ghost'
              key={dancer.id}
              cx={dancer.x}
              cy={dancer.y}
              r={dancerRadius}
            />
          ))}


          {nextFrame && currentFrame.dancers.map((dancer) => {
            const target = nextFrame.dancers.find((d) => d.id === dancer.id)!;
            const { startHandle, endHandle } = getHandles(dancer, target)
            return (
              // path is a generic SVG shape object
              // d is the attribute that defines a path to be drawn
              // M x y moves the cursor to said coordinates, C x1 y1, x2 y2, x y draws a bezier Curve to xy, with control points on x1y1 and x2y2
              // other commands are L x y for a line, H x for horizontal line, V y for vertical and Z to close the path with a straight line back to last M
              // S x2 y2 x y is a smooth bezier curve, Q x1 x2 x y is a quadratic bezier, T x y smooth quadratic, A for arcs 
              // uppercase commands give absolute coordinates, lowercase, relative   
              <path
                className='next-frame-path'
                key={dancer.id}
                d={`M ${dancer.x} ${dancer.y} C ${startHandle.x} ${startHandle.y}, ${endHandle.x} ${endHandle.y}, ${target.x} ${target.y}`}
              />
            )
          })}


          {draggingFormationHandle === 'scale' && activeFormation && activeFormation.type === 'selection' && (
            currentFrame.dancers
              .filter((d) => activeFormation.dancerIds.includes(d.id))
              .map((d) => {
                const dx = d.x - activeFormation.centerX;
                const dy = d.y - activeFormation.centerY;
                const distance = Math.hypot(dx, dy);
                const foreshortened = distance - dancerRadius;
                const ratio = foreshortened / distance;
                return (
                  <line key={d.id} x1={activeFormation.centerX} y1={activeFormation.centerY} x2={activeFormation.centerX + dx * ratio} y2={activeFormation.centerY + dy * ratio}
                    stroke="var(--text)" strokeDasharray="8 8" opacity={0.5} markerEnd="url(#arrowheadMarker)" />)
              })
          )}

          {displayedDancers.map((dancer) =>
          (
            <React.Fragment key={dancer.id} /* Fragment is a React element that groups multiple elements into a  single one */ >
              <circle
                style={dancer.color ? { fill: dancer.color } : undefined}
                className={selectedIds.includes(dancer.id) ? 'dancer-selected' : 'dancer'}
                cx={dancer.x} cy={dancer.y} r={dancerRadius}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (swapping && selectedIds != null && dancer.id != selectedIds[0]) {
                    updateCurrentFrameDancers(swapDancers(currentFrame.dancers, selectedIds[0], dancer.id));
                    setSwapping(false);
                    selectDancers([]);
                    return;
                  }
                  setDraggedId(dancer.id);
                  if (e.shiftKey) {
                    let updatedIds = selectedIds;

                    if (selectedIds.includes(dancer.id)) {
                      updatedIds = selectedIds.filter((id) => id !== dancer.id)
                    }
                    else {
                      const selectedId = dancer.id;
                      updatedIds = [...selectedIds, selectedId]
                    }

                    selectDancers(updatedIds)
                  }
                  else { selectDancers([dancer.id]) }
                }}
              />
              {/* HERE TO EDIT THE DANCER NAME */}
              {dancer.id === editingDancerId ? (
                <foreignObject x={dancer.x - 30} y={dancer.y - 30} width={60} height={20}>
                  <input
                    defaultValue={dancer.label}
                    onBlur={(e) => {
                      renameDancer(dancer, e.target.value)
                    }}
                  />
                </foreignObject>
              ) : (
                <text x={dancer.x} y={dancer.y - 15} /* offsets the text 15px up from the center of the dancer */
                  className='dancer-label'
                  onDoubleClick={() => setEditingDancerId(dancer.id)}>
                  {dancer.label}
                </text>)}
            </React.Fragment>
          ))}

          {selectionBounds && (
            <polygon
              points={`
              ${rotatedSelectionPoints!.point1.x} ${rotatedSelectionPoints!.point1.y},
              ${rotatedSelectionPoints!.point2.x} ${rotatedSelectionPoints!.point2.y},
              ${rotatedSelectionPoints!.point3.x} ${rotatedSelectionPoints!.point3.y},
              ${rotatedSelectionPoints!.point4.x} ${rotatedSelectionPoints!.point4.y}
            `}
              className='selection-box'
            ></polygon>
          )}

          {selectedDancer && selectedTarget && selectedHandles && (
            [{ handle: selectedHandles.startHandle, anchor: selectedDancer, which: 'start' as const },
            { handle: selectedHandles.endHandle, anchor: selectedTarget, which: 'end' as const }
            ].map(({ handle, anchor, which }, i) =>
              <React.Fragment key={i}>
                <line x1={handle.x} y1={handle.y} x2={anchor.x} y2={anchor.y} stroke="steelblue" opacity={0.8} />
                <circle cx={handle.x} cy={handle.y} r={draggedHandle?.which === which ? 6 : 3} fill="steelblue" opacity={0.8}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggedHandle({ dancerId: selectedDancer.id, which })
                  }
                  }
                />
              </React.Fragment>
            )

          )}

          {activeFormation && movePos && (
            <React.Fragment>
              <circle
                cx={movePos.x}
                cy={movePos.y}
                r={handleRadius}
                fill="red"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingFormationHandle('move')
                }}
              />

              {activeFormation && (activeFormation.type === 'circle' || activeFormation.type === 'halfCircle') &&
                <circle
                  cx={activeFormation.centerX + activeFormation.radius!}
                  cy={activeFormation.centerY}
                  r={handleRadius}
                  fill="orange"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('resize')
                  }}
                />}

              {rotateHandlePos &&
                <circle
                  cx={rotateHandlePos.x}
                  cy={rotateHandlePos.y}
                  r={handleRadius}
                  fill="orange"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('rotate')
                  }}
                />}

              {spacingXHandlePos && (
                <circle cx={spacingXHandlePos.x} cy={spacingXHandlePos.y} r={handleRadius} fill='orange'
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('resizeX')
                  }} />
              )}

              {spacingYHandlePos && (
                <circle cx={spacingYHandlePos.x} cy={spacingYHandlePos.y} r={handleRadius} fill='orange'
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('resizeY')
                  }} />

              )}

              {scalingHandlePos && (
                <circle cx={scalingHandlePos.x} cy={scalingHandlePos.y} r={handleRadius} className='handle-box'
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('scale')
                  }}
                />
              )}

              {scalingXHandlePos && (
                <rect className='handle-box'
                  x={scalingXHandlePos.x - handleRadius} y={scalingXHandlePos.y - handleRadius} width={2 * handleRadius} height={2 * handleRadius}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('scaleX')
                  }}
                />
              )}
              {/* QUADRADO VAZADO PRA X E Y E DECIDIR PRA ROTACAO E SCALE */}
              {scalingYHandlePos && (
                <rect className='handle-box'
                  x={scalingYHandlePos.x - handleRadius} y={scalingYHandlePos.y - handleRadius} width={2 * handleRadius} height={2 * handleRadius}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingFormationHandle('scaleY')
                  }}
                />
              )}
            </React.Fragment>
          )}

          {rectangleStartCoordinates && rectangleEndCoordinates && (
            <rect
              x={Math.min(rectangleStartCoordinates.x, rectangleEndCoordinates.x)}
              y={Math.min(rectangleStartCoordinates.y, rectangleEndCoordinates.y)}
              width={Math.abs(rectangleStartCoordinates.x - rectangleEndCoordinates.x)}
              height={Math.abs(rectangleStartCoordinates.y - rectangleEndCoordinates.y)}
              fill={selectBoxColor}
              opacity={selectBoxOpacity}
              stroke={selectBoxStroke}
              strokeWidth={selectBoxStrokeWidth}
            >
            </rect>
          )}
        </svg>

        <div style={{
          transform: `translateY(${timelineExpanded ? 0 : timelineHeight}px)`, transition: 'transform 0.3s ease',
          position: 'absolute', bottom: 0, left: 0, right: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center'
        }}>
          <button
            className='timeline-button'
            onClick={() =>
              setTimelineExpanded(!timelineExpanded)
            }
          >
            <FontAwesomeIcon icon={faChevronDown} />
          </button>

          <div className='button-row'>
            <button className='tool-button' title="Delete Frame">
              <FontAwesomeIcon icon={faMinus} />
            </button>

            <h2> Frame {currentFrameIndex} </h2>

            <button className='tool-button' title="Add Frame" onClick={() => {
              const newId = crypto.randomUUID();
              const newDancers = cloneDancersToNewFrame(currentFrame.dancers);
              let framesToInsertInto = updateFrame(frames, currentFrame.id, { dancers: newDancers });
              const nextFrame = frames[currentFrameIndex + 1];
              if (nextFrame) {
                const shortfall = nextFrame.startTime - (currentFrame.endTime + standardFrameLength + standardFrameGap);
                if (shortfall <= 0) {
                  framesToInsertInto = shiftFrames(framesToInsertInto, currentFrameIndex + 1, -shortfall)
                }
              }
              setFrames(addFrameAfter(framesToInsertInto, currentFrameIndex, { "id": newId, dancers: newDancers, startTime: currentFrame.endTime + standardFrameGap, endTime: currentFrame.endTime + standardFrameLength + standardFrameGap }));
              setCurrentTime(nextFrame.startTime);
            }}>
              <FontAwesomeIcon icon={faPlus} />

            </button>


          </div>

          <div ref={timelineRef} style={{ backgroundColor: 'blue', height: timelineHeight }} className='timeline'
            onPointerMove={(e) => {
              if (draggingPlayhead) {
                const newTime = clamp(0, totalLength, xToTime(getTimelineCoords(e), totalLength, timelineWidth));
                setCurrentTime(newTime);
              }
            }}
            onPointerUp={() => {
              if (draggingPlayhead) {
                setDraggingPlayhead(false);
              }
            }
            }
          >
            <button className='tool-button' title="Previous Frame" onClick={() => {

              if (prevFrame) {
                setCurrentTime(prevFrame.startTime);
              }
            }
            }>
              <FontAwesomeIcon icon={faArrowLeft} />
            </button>

            {frames.map((f, i) => (
              <React.Fragment key={f.id}>
                <div className='timeline-frame'
                  style={{
                    left: timeToX(f.startTime, totalLength, timelineWidth),
                    width: timeToX(f.endTime, totalLength, timelineWidth) - timeToX(f.startTime, totalLength, timelineWidth)
                  }}></div>
                {(frames[i + 1]) && (
                  <div className='timeline-frame'
                    style={{
                      left: timeToX(f.endTime, totalLength, timelineWidth),
                      width: timeToX(frames[i + 1].startTime, totalLength, timelineWidth) - timeToX(f.endTime, totalLength, timelineWidth),
                      backgroundColor: 'hsl(229, 16%, 23%)'
                    }}></div>
                )}
              </React.Fragment>
            )
            )}
            <div className='timeline-playhead' style={{ left: timeToX(currentTime, totalLength, timelineWidth), transform: 'translateX(-50%)' }}
              onPointerDown={() => {
                setDraggingPlayhead(true);
              }}
            ></div>
            <button className='tool-button' title="Next Frame" onClick={() => {
              if (nextFrame) {
                setCurrentTime(nextFrame.startTime);
              }
            }

            }>
              <FontAwesomeIcon icon={faArrowRight} />

            </button>
          </div>
        </div>
      </div>

      {/* BUTTONS */}
      {/* flexDirection: decides what the axis will be (row/column), justifyContent: will work ON that axis */}
      <div className='side-panel'>

        <div className='button-row'>
          <button className='tool-button' title="Download" onClick={() => exportToFile(frames)}>
            <FontAwesomeIcon icon={faDownload} />
          </button>

          <input
            ref={uploadButtonRef}
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                importFromFile(file, setFrames);
              }
            }}
            style={{ display: 'none' }}
          ></input>

          <button className='tool-button' title="Upload" onClick={() => uploadButtonRef.current?.click()}>
            <FontAwesomeIcon icon={faUpload} />
          </button>

        </div>

        {/* FORMATIONS */}
        <div className='button-row'>
          <button className='tool-button' title="Circle" onClick={() => {
            const formation: FormationControl = {
              type: 'circle',
              dancerIds: selectedIds.length > 0 ? selectedIds : currentFrame.dancers.map((d) => d.id),
              centerX, centerY, radius
            };
            setActiveFormation(formation);
            updateCurrentFrameDancers(computeFormationDancers(currentFrame.dancers, formation))
          }}>
            <FontAwesomeIcon icon={faCircleRegular} />
          </button>
          <button className='tool-button' title="Line" onClick={() => {
            const formation: FormationControl = {
              type: 'line',
              dancerIds: selectedIds.length > 0 ? selectedIds : currentFrame.dancers.map((d) => d.id),
              centerX, centerY, spacingX
            }
            setActiveFormation(formation);
            updateCurrentFrameDancers(computeFormationDancers(currentFrame.dancers, formation))
          }}>
            <FontAwesomeIcon icon={faMinus} />
          </button>
          <button className='tool-button' title="V" onClick={() => {
            const formation: FormationControl = {
              type: 'vee',
              dancerIds: selectedIds.length > 0 ? selectedIds : currentFrame.dancers.map((d) => d.id),
              centerX, centerY, spacingX, spacingY
            };
            setActiveFormation(formation);
            updateCurrentFrameDancers(computeFormationDancers(currentFrame.dancers, formation))
          }}>
            <FontAwesomeIcon icon={faChevronDown} />
          </button>
          <button className='tool-button' title="Half-Circle" onClick={() => {
            const formation: FormationControl = {
              type: 'halfCircle',
              dancerIds: selectedIds.length > 0 ? selectedIds : currentFrame.dancers.map((d) => d.id),
              centerX, centerY, radius
            };
            setActiveFormation(formation);
            updateCurrentFrameDancers(computeFormationDancers(currentFrame.dancers, formation))
          }}>
            <FontAwesomeIcon icon={faU} />
          </button>
        </div>


        <div className='button-row'>
          <h2>
            Frame {currentFrameIndex} <br />
          </h2>
        </div>

        <div className='button-row'>
          <input
            type="range"
            min={0}
            max={totalLength}
            step={0.01}
            value={currentTime}
            onChange={(e) => setCurrentTime(Number(e.target.value))}
          />
          <h3>{currentTime}</h3>
          <input type="number" value={currentFrame.startTime} onChange={(e) => {
            const clamped = clamp(prevFrame?.endTime ?? 0, currentFrame.endTime, Number(e.target.value))
            setFrames(updateFrame(frames, currentFrame.id, { startTime: clamped }))
          }}
          />
          <input type="number" value={currentFrame.endTime} onChange={(e) => {
            const clamped = clamp(currentFrame.startTime, nextFrame?.startTime ?? Infinity, Number(e.target.value))
            setFrames(updateFrame(frames, currentFrame.id, { endTime: clamped }))
          }} />

        </div>
      </div>
    </div>
  );
}