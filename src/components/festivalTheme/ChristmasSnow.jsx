'use client';

import Snowfall from "react-snowfall";

export default function ChristmasSnow() {

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999 }}>

      <Snowfall
        color="#bcbaba"
        snowflakeCount={65}
        radius={[1.5, 4]}
        speed={[0.5, 1.8]}
      />
    </div>
  );
}
