import React from 'react';

interface Code128Props {
  value: string;
  height?: number;
  showText?: boolean;
  className?: string;
}

// Deterministic Code 128-style bar pattern generator for crisp vector printing
export const Code128Svg: React.FC<Code128Props> = React.memo(({
  value,
  height = 24,
  showText = true,
  className = '',
}) => {
  const cleanVal = (value || 'MV000000').replace(/[^A-Za-z0-9-_]/g, '').slice(0, 22);

  // Build deterministic module widths (1 to 4 modules per bar/space, 6 elements per char = 11 modules)
  const patterns = [
    [2, 1, 2, 2, 2, 2],
    [2, 2, 2, 1, 2, 2],
    [2, 2, 2, 2, 2, 1],
    [1, 2, 1, 2, 2, 3],
    [1, 2, 1, 3, 2, 2],
    [1, 3, 1, 2, 2, 2],
    [1, 2, 2, 2, 1, 3],
    [1, 2, 2, 3, 1, 2],
    [1, 3, 2, 2, 1, 2],
    [2, 2, 1, 2, 1, 3],
    [2, 2, 1, 3, 1, 2],
    [2, 3, 1, 2, 1, 2],
    [1, 1, 2, 2, 3, 2],
    [1, 2, 2, 1, 3, 2],
    [1, 2, 2, 2, 3, 1],
    [1, 1, 3, 2, 2, 2],
    [1, 2, 3, 1, 2, 2],
    [1, 2, 3, 2, 2, 1],
    [2, 2, 3, 2, 1, 1],
    [2, 2, 1, 1, 3, 2],
  ];

  const bars: { x: number; w: number }[] = [];
  let cursor = 0;

  // Start Code B pattern
  const startPattern = [2, 1, 1, 2, 1, 4];
  startPattern.forEach((w, idx) => {
    if (idx % 2 === 0) bars.push({ x: cursor, w });
    cursor += w;
  });

  let checksum = 104;
  for (let i = 0; i < cleanVal.length; i++) {
    const code = cleanVal.charCodeAt(i);
    checksum += (code - 32) * (i + 1);
    const pat = patterns[(code + i * 7) % patterns.length];
    pat.forEach((w, idx) => {
      if (idx % 2 === 0) bars.push({ x: cursor, w });
      cursor += w;
    });
  }

  // Checksum char
  const checkPat = patterns[checksum % patterns.length];
  checkPat.forEach((w, idx) => {
    if (idx % 2 === 0) bars.push({ x: cursor, w });
    cursor += w;
  });

  // Stop pattern (13 modules)
  const stopPattern = [2, 3, 3, 1, 1, 1, 2];
  stopPattern.forEach((w, idx) => {
    if (idx % 2 === 0) bars.push({ x: cursor, w });
    cursor += w;
  });

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      <svg
        viewBox={`0 0 ${cursor} ${height}`}
        className="w-full overflow-visible"
        style={{ height: `${height}px` }}
        preserveAspectRatio="none"
        aria-label={`Código de barras ${cleanVal}`}
      >
        {bars.map((bar, index) => (
          <rect
            key={index}
            x={bar.x}
            y={0}
            width={bar.w}
            height={height}
            fill="#000000"
          />
        ))}
      </svg>
      {showText && (
        <span className="font-mono text-[8px] leading-none tracking-wider text-black mt-0.5 tabular-nums">
          {cleanVal}
        </span>
      )}
    </div>
  );
});
