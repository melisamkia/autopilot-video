import React from "react";
import {AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {GradientBackground} from "../../components/backgrounds/GradientBackground";
import {ParticleField} from "../../components/backgrounds/ParticleField";
import {ProgressBar} from "../../components/overlays/ProgressBar";
import {SafeArea} from "../../components/layout/SafeArea";
import {loadDefaultFonts} from "../../presets/fonts";
import {getSafeZone, type PlatformTarget} from "../../presets/safeZones";

export interface AutonomousScene {
  eyebrow: string;
  title: string;
  body: string;
  durationSeconds: number;
  kind: "hook" | "statement" | "metric" | "list" | "quote" | "cta";
  metric: string;
  items: string[];
}

export interface AutonomousVideoProps {
  title?: string;
  summary?: string;
  cta?: string;
  accentColor?: string;
  backgroundColors?: [string, string, string];
  mood?: "bold" | "clean" | "warm" | "cinematic";
  scenes?: AutonomousScene[];
  platform?: PlatformTarget;
  showSafeZone?: boolean;
}

const DEFAULT_SCENES: AutonomousScene[] = [
  {eyebrow: "CAMBIÁ EL RITMO", title: "Una idea puede sentirse.", body: "Dirección, movimiento y contraste en cada segundo.", durationSeconds: 5, kind: "hook", metric: "", items: []},
  {eyebrow: "ESTRUCTURA", title: "Cada escena cumple una función.", body: "Nada se repite. Nada está porque sí.", durationSeconds: 5, kind: "list", metric: "", items: ["Hook", "Desarrollo", "Acción"]},
  {eyebrow: "DECISIÓN", title: "El sistema elige por vos.", body: "Formato, ritmo y motor trabajan como una sola pieza.", durationSeconds: 5, kind: "metric", metric: "1 director", items: []},
  {eyebrow: "PUBLICÁ", title: "Tu mejor versión, lista.", body: "Sin aprender una timeline.", durationSeconds: 5, kind: "cta", metric: "", items: []},
];

const typeStyle = (width: number): React.CSSProperties => ({
  fontFamily: "Poppins, Inter, sans-serif",
  fontWeight: 900,
  fontSize: width < 1200 ? 78 : 96,
  lineHeight: 0.96,
  letterSpacing: -4,
  color: "#fff",
  maxWidth: width < 1200 ? 900 : 1400,
});

const Eyebrow: React.FC<{text: string; accentColor: string; index: number}> = ({text, accentColor, index}) => (
  <div style={{display: "flex", alignItems: "center", gap: 18, marginBottom: 34}}>
    <span style={{display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: 23, border: `2px solid ${accentColor}`, color: accentColor, fontFamily: "Inter, sans-serif", fontSize: 15, fontWeight: 900}}>
      {String(index + 1).padStart(2, "0")}
    </span>
    <span style={{fontFamily: "Inter, sans-serif", fontWeight: 850, fontSize: 20, letterSpacing: 7, color: accentColor}}>{text}</span>
  </div>
);

const SceneVisual: React.FC<{
  scene: AutonomousScene;
  accentColor: string;
  index: number;
  platform: PlatformTarget;
  showSafeZone: boolean;
}> = ({scene, accentColor, index, platform, showSafeZone}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 16, stiffness: 105, mass: 0.8}});
  const end = scene.durationSeconds * fps;
  const opacity = interpolate(frame, [0, 10, end - 15, end], [0, 1, 1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const bodyStyle: React.CSSProperties = {fontFamily: "Inter, sans-serif", fontSize: width < 1200 ? 32 : 36, lineHeight: 1.38, color: "rgba(255,255,255,.68)", maxWidth: width < 1200 ? 850 : 1200};

  if (scene.kind === "metric") {
    return (
      <AbsoluteFill style={{opacity}}>
        <SafeArea platform={platform} debug={showSafeZone}>
          <AbsoluteFill style={{justifyContent: "center", alignItems: "center", textAlign: "center"}}>
            <Eyebrow text={scene.eyebrow} accentColor={accentColor} index={index} />
            <div style={{fontFamily: "Poppins, sans-serif", fontSize: width < 1200 ? 148 : 190, fontWeight: 950, letterSpacing: -10, lineHeight: 0.85, color: accentColor, transform: `scale(${0.72 + enter * 0.28})`, textShadow: `0 0 80px ${accentColor}55`}}>
              {scene.metric || String(index + 1)}
            </div>
            <div style={{...typeStyle(width), fontSize: width < 1200 ? 60 : 76, marginTop: 42}}>{scene.title}</div>
            <div style={{...bodyStyle, marginTop: 26}}>{scene.body}</div>
          </AbsoluteFill>
        </SafeArea>
      </AbsoluteFill>
    );
  }

  if (scene.kind === "list") {
    const items = scene.items.length ? scene.items : ["Una idea", "Un ritmo", "Una acción"];
    return (
      <AbsoluteFill style={{opacity}}>
        <SafeArea platform={platform} debug={showSafeZone}>
          <AbsoluteFill style={{justifyContent: "center"}}>
            <Eyebrow text={scene.eyebrow} accentColor={accentColor} index={index} />
            <div style={{...typeStyle(width), fontSize: width < 1200 ? 66 : 80}}>{scene.title}</div>
            <div style={{display: "flex", flexDirection: width < 1200 ? "column" : "row", gap: 16, marginTop: 46}}>
              {items.slice(0, 3).map((item, itemIndex) => {
                const itemEnter = spring({frame: Math.max(0, frame - itemIndex * 8), fps, config: {damping: 17, stiffness: 120}});
                return (
                  <div key={item} style={{flex: 1, display: "flex", alignItems: "center", gap: 24, padding: width < 1200 ? "27px 28px" : "34px", borderRadius: 24, border: `1px solid ${accentColor}55`, background: "rgba(255,255,255,.075)", backdropFilter: "blur(24px)", transform: `translateX(${(1 - itemEnter) * 70}px)`, opacity: itemEnter}}>
                    <span style={{fontFamily: "Poppins, sans-serif", fontSize: 44, fontWeight: 900, color: accentColor}}>0{itemIndex + 1}</span>
                    <span style={{fontFamily: "Inter, sans-serif", fontSize: 27, fontWeight: 750, color: "#fff"}}>{item}</span>
                  </div>
                );
              })}
            </div>
            <div style={{...bodyStyle, marginTop: 34}}>{scene.body}</div>
          </AbsoluteFill>
        </SafeArea>
      </AbsoluteFill>
    );
  }

  if (scene.kind === "quote") {
    return (
      <AbsoluteFill style={{opacity}}>
        <SafeArea platform={platform} debug={showSafeZone}>
          <AbsoluteFill style={{justifyContent: "center"}}>
            <div style={{fontFamily: "Georgia, serif", color: accentColor, fontSize: 190, lineHeight: 0.45, opacity: 0.8}}>“</div>
            <div style={{...typeStyle(width), fontSize: width < 1200 ? 68 : 88, transform: `translateY(${(1 - enter) * 46}px)`}}>{scene.title}</div>
            <div style={{...bodyStyle, marginTop: 36, paddingLeft: 34, borderLeft: `5px solid ${accentColor}`}}>{scene.body}</div>
          </AbsoluteFill>
        </SafeArea>
      </AbsoluteFill>
    );
  }

  if (scene.kind === "cta") {
    return (
      <AbsoluteFill style={{opacity}}>
        <SafeArea platform={platform} debug={showSafeZone}>
          <AbsoluteFill style={{justifyContent: "center", alignItems: "center", textAlign: "center"}}>
            <div style={{position: "absolute", width: width < 1200 ? 700 : 760, height: width < 1200 ? 700 : 760, borderRadius: "50%", border: `2px solid ${accentColor}70`, transform: `scale(${0.8 + enter * 0.2})`, boxShadow: `inset 0 0 100px ${accentColor}18, 0 0 120px ${accentColor}18`}} />
            <Eyebrow text={scene.eyebrow} accentColor={accentColor} index={index} />
            <div style={{...typeStyle(width), maxWidth: 850, fontSize: width < 1200 ? 75 : 92}}>{scene.title}</div>
            <div style={{...bodyStyle, marginTop: 30, maxWidth: 720}}>{scene.body}</div>
            <div style={{marginTop: 44, background: accentColor, color: "#08090d", borderRadius: 999, padding: "18px 32px", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 23}}>EMPEZÁ AHORA →</div>
          </AbsoluteFill>
        </SafeArea>
      </AbsoluteFill>
    );
  }

  const isHook = scene.kind === "hook";
  return (
    <AbsoluteFill style={{opacity, transform: `translateY(${(1 - enter) * 72}px)`}}>
      <SafeArea platform={platform} debug={showSafeZone}>
        <AbsoluteFill style={{justifyContent: "center"}}>
          <div style={{position: "absolute", right: width < 1200 ? -40 : 30, top: width < 1200 ? 230 : 120, fontFamily: "Poppins, sans-serif", fontSize: width < 1200 ? 350 : 430, fontWeight: 950, lineHeight: 1, color: "transparent", WebkitTextStroke: `2px ${accentColor}28`}}>
            {String(index + 1).padStart(2, "0")}
          </div>
          <Eyebrow text={scene.eyebrow} accentColor={accentColor} index={index} />
          <div style={{...typeStyle(width), fontSize: isHook ? (width < 1200 ? 88 : 112) : (width < 1200 ? 74 : 92)}}>{scene.title}</div>
          <div style={{...bodyStyle, marginTop: 38, paddingLeft: 28, borderLeft: `6px solid ${accentColor}`}}>{scene.body}</div>
        </AbsoluteFill>
      </SafeArea>
    </AbsoluteFill>
  );
};

export const AutonomousVideo: React.FC<AutonomousVideoProps> = ({
  accentColor = "#a78bfa",
  backgroundColors = ["#090814", "#20133b", "#0d1026"],
  scenes = DEFAULT_SCENES,
  platform = "generic_vertical",
  showSafeZone = false,
}) => {
  loadDefaultFonts();
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const safeZone = getSafeZone(platform);
  let cursor = 0;
  return (
    <AbsoluteFill>
      <GradientBackground colors={backgroundColors} angle={145} animateAngle animateSpeed={0.08} />
      <ParticleField count={28} color={`${accentColor}26`} speed={0.18} />
      <div style={{position: "absolute", width: 680, height: 680, borderRadius: "50%", background: accentColor, filter: "blur(170px)", opacity: 0.13, right: -240 + Math.sin(frame / 40) * 90, top: 30}} />
      <div style={{position: "absolute", inset: 30, border: "1px solid rgba(255,255,255,.08)", borderRadius: 28}} />
      {scenes.map((scene, index) => {
        const from = cursor;
        const duration = Math.round(scene.durationSeconds * fps);
        cursor += duration;
        return (
          <Sequence key={`${scene.title}-${index}`} from={from} durationInFrames={duration}>
            <SceneVisual
              scene={scene}
              accentColor={accentColor}
              index={index}
              platform={platform}
              showSafeZone={showSafeZone}
            />
          </Sequence>
        );
      })}
      <ProgressBar color={accentColor} height={5} margin={30} borderRadius={8} />
      <div style={{position: "absolute", left: safeZone.left, bottom: safeZone.bottom, color: "rgba(255,255,255,.38)", fontFamily: "Inter, sans-serif", fontSize: 14, fontWeight: 800, letterSpacing: 4}}>
        AUTOPILOT / DIRECTOR CUT
      </div>
    </AbsoluteFill>
  );
};
