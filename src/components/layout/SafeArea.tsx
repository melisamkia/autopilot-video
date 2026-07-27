import React from "react";
import {AbsoluteFill} from "remotion";
import {getSafeZone, type PlatformTarget} from "../../presets/safeZones";

export interface SafeAreaProps {
  children: React.ReactNode;
  paddingHorizontal?: number;
  paddingVertical?: number;
  platform?: PlatformTarget;
  debug?: boolean;
  style?: React.CSSProperties;
}

export const SafeArea: React.FC<SafeAreaProps> = ({
  children,
  paddingHorizontal = 60,
  paddingVertical = 60,
  platform,
  debug = false,
  style,
}) => {
  const insets = platform
    ? getSafeZone(platform)
    : {
        top: paddingVertical,
        right: paddingHorizontal,
        bottom: paddingVertical,
        left: paddingHorizontal,
      };
  return (
    <AbsoluteFill
      style={{
        padding: `${insets.top}px ${insets.right}px ${insets.bottom}px ${insets.left}px`,
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          outline: debug ? "3px dashed rgba(255,209,102,.9)" : undefined,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
