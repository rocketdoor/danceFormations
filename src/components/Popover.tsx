import { useRef, useState } from "react";
import { useClickOutside } from "../hooks";
import { defaultPopoverArrowSize, defaultPopoverBackgroundColor, defaultPopoverBorderRadius, defaultPopoverGap, defaultPopoverPadding } from "../constants";

type Direction = 'top' | 'bottom' | 'left' | 'right';

interface PopoverProps {
    anchor: React.ReactNode;
    children: React.ReactNode;
    direction: Direction;
    backgroundColor?: string;
    gap?: number;
    padding?: number;
    borderRadius?: number;
    arrowSize?: number
}


export default function Popover({ anchor, children, direction, backgroundColor, gap, padding, borderRadius, arrowSize }: PopoverProps) {
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const ref = useRef<HTMLDivElement>(null);
    useClickOutside(ref, () => setIsOpen(false));
    const directionCSS: Record<Direction, React.CSSProperties> = {
        top: { bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: `${gap ?? defaultPopoverGap}px` },
        bottom: { top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: `${gap ?? defaultPopoverGap}px` },
        left: { right: '100%', top: '50%', transform: 'translateY(-50%)', marginRight: `${gap ?? defaultPopoverGap}px` },
        right: { left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: `${gap ?? defaultPopoverGap}px` }
    }
    const arrowCSS: Record<Direction, React.CSSProperties> = {
        left: { 
            borderTop: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderBottom: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, 
            borderRight: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderLeft: `${arrowSize ?? defaultPopoverArrowSize}px solid ${backgroundColor ?? defaultPopoverBackgroundColor}`, 
            position: 'absolute', top: "50%", transform: "translateY(-50%)", right: `${-(2 * (arrowSize ?? defaultPopoverArrowSize))}px`, width: 0, height: 0 },
        right: { 
            borderTop: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderBottom: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, 
            borderLeft: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderRight: `${arrowSize ?? defaultPopoverArrowSize}px solid ${backgroundColor ?? defaultPopoverBackgroundColor}`, 
            position: 'absolute', top: "50%", transform: "translateY(-50%)", left: `${-(2 * (arrowSize ?? defaultPopoverArrowSize))}px`, width: 0, height: 0 },
        top: { 
            borderLeft: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderRight: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, 
            borderBottom: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderTop: `${arrowSize ?? defaultPopoverArrowSize}px solid ${backgroundColor ?? defaultPopoverBackgroundColor}`, 
            position: 'absolute', left: "50%", transform: "translateX(-50%)", bottom: `${-(2 * (arrowSize ?? defaultPopoverArrowSize))}px`, width: 0, height: 0 },
        bottom: { 
            borderLeft: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderRight: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, 
            borderTop: `${arrowSize ?? defaultPopoverArrowSize}px solid transparent`, borderBottom: `${arrowSize ?? defaultPopoverArrowSize}px solid ${backgroundColor ?? defaultPopoverBackgroundColor}`, 
            position: 'absolute', left: "50%", transform: "translateX(-50%)", top: `${-(2 * (arrowSize ?? defaultPopoverArrowSize))}px`, width: 0, height: 0 }
    }


    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <div onClick={() => setIsOpen(!isOpen)}>
                {anchor}
            </div>
            {isOpen &&
                <>
                    <div
                        style={{
                            position: 'absolute', ...directionCSS[direction],
                            backgroundColor: backgroundColor ?? defaultPopoverBackgroundColor, padding: `${padding ?? defaultPopoverPadding}px`,
                            borderRadius: `${borderRadius ?? defaultPopoverBorderRadius}px`
                        }}>
                        <div style={arrowCSS[direction]}></div> 
                        {children}
                    </div>
                </>
            }
        </div>
    )
}