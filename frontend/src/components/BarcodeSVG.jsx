import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

/**
 * Renders a REAL, scannable barcode (Code128 by default) as an SVG.
 * Used on printed price labels and on receipts (bill number).
 */
const BarcodeSVG = ({
  value,
  format = 'CODE128',
  height = 40,
  width = 1.6,
  fontSize = 12,
  displayValue = true,
  margin = 2,
  className = '',
}) => {
  const svgRef = useRef(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, String(value), {
          format,
          height,
          width,
          fontSize,
          displayValue,
          margin,
          lineColor: '#000000',
          background: 'transparent',
        });
      } catch (e) {
        // Invalid value for the chosen symbology — fail quietly.
        console.error('Barcode render error:', e);
      }
    }
  }, [value, format, height, width, fontSize, displayValue, margin]);

  return <svg ref={svgRef} className={className}></svg>;
};

export default BarcodeSVG;
