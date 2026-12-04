import { defaultPaletteBottomRadius, defaultPaletteColumns, defaultPaletteGap, defaultPaletteMarginLeft, defaultPaletteMarginRight, defaultPaletteSwatchSize, defaultPaletteTopBottomPadding, palette } from "./constants";

interface PaletteProps {
    onSelectColor: (color: string) => void;
    topBottomPadding?: number;
    marginRight?: number;
    marginLeft?: number;
    swatchSize?: number;
    gapSize?: number;
    columns?: number;
    bottomRadius?: number;
}

export default function Palette({ onSelectColor, topBottomPadding, marginRight, marginLeft, swatchSize, gapSize, columns, bottomRadius }: PaletteProps) {
    return (
        <div className='color-swatches'
            style={{
                display: 'grid', gridTemplateColumns: `repeat(${columns ?? defaultPaletteColumns}, ${swatchSize ?? defaultPaletteSwatchSize}px)`, gap: `${gapSize ?? defaultPaletteGap}px`,
                paddingTop: `${topBottomPadding ?? defaultPaletteTopBottomPadding}px`, paddingBottom: `${topBottomPadding ?? defaultPaletteTopBottomPadding}px`,
                marginRight: `${marginRight ?? defaultPaletteMarginRight}px`, marginLeft: `${marginLeft ?? defaultPaletteMarginLeft}px`,
                borderBottomLeftRadius: `${ bottomRadius ?? defaultPaletteBottomRadius }px`, borderBottomRightRadius: `${ bottomRadius ?? defaultPaletteBottomRadius }px`,
                justifyContent: 'center', flex: 1, overflowY: 'auto'
            }}>
            {palette.map((c, i) => (
                <div key={i} className='swatch' style={{ height: `${swatchSize ?? defaultPaletteSwatchSize}px`, width: `${swatchSize ?? defaultPaletteSwatchSize}px`, borderRadius: '50%', backgroundColor: c }}
                    onClick={() => onSelectColor(c)}
                ></div>
            ))}
        </div>
    )
}