import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2 } from 'lucide-react';
import { LANDMARKS } from '../data/portfolioData';
import {
  ATLAS_TEX_H,
  ATLAS_TEX_W,
  MAP_SPAN_X,
  MAP_SPAN_Z,
  WORLD_MAP_BOUNDS,
  getWorldCartographyAtlas,
  sampleMapElevation,
} from '../world/worldCartography';
import { CustomWaypoint, SPAWN_POSITION } from '../world/worldLogic';
import { PlayerPoseSnapshot } from './LandmarksIndexModal';

interface LiveMinimapProps {
  getPlayerPose?: () => PlayerPoseSnapshot | null;
  discoveredIds: string[];
  customWaypoints: CustomWaypoint[];
  onOpenAtlas: () => void;
}

const RADAR_SIZE = 160;
const RADAR_WORLD_RADIUS = 135; // meters from center to edge -> 270m diameter view

export const LiveMinimap: React.FC<LiveMinimapProps> = ({
  getPlayerPose,
  discoveredIds,
  customWaypoints,
  onOpenAtlas,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coordTextRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (collapsed) return;

    let rafId = 0;
    let lastDraw = 0;

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      if (now - lastDraw < 32) return;
      lastDraw = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetPx = Math.round(RADAR_SIZE * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pose = getPlayerPose?.() ?? {
        x: SPAWN_POSITION.x,
        y: 0,
        z: SPAWN_POSITION.z,
        yaw: Math.PI,
        cameraYaw: 0,
      };

      if (coordTextRef.current) {
        const elev = sampleMapElevation(pose.x, pose.z);
        coordTextRef.current.textContent = `${Math.round(pose.x)}, ${Math.round(pose.z)} · ${Math.round(elev)}m`;
      }

      const atlas = getWorldCartographyAtlas();
      const pxPerMeter = RADAR_SIZE / (RADAR_WORLD_RADIUS * 2);
      const half = RADAR_SIZE * 0.5;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clip to crisp rounded-radar disk / card
      ctx.fillStyle = '#080e18';
      ctx.fillRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      const mapLeft = half + (WORLD_MAP_BOUNDS.minX - pose.x) * pxPerMeter;
      const mapTop = half + (WORLD_MAP_BOUNDS.minZ - pose.z) * pxPerMeter;
      const mapW = MAP_SPAN_X * pxPerMeter;
      const mapH = MAP_SPAN_Z * pxPerMeter;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(atlas.terrain, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
      ctx.drawImage(atlas.contours, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
      ctx.drawImage(atlas.water, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
      ctx.drawImage(atlas.forests, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
      ctx.drawImage(atlas.roads, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
      ctx.drawImage(atlas.blueprints, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);

      // Subtle radar range rings (60m & 115m)
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(half, half, 60 * pxPerMeter, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(half, half, 115 * pxPerMeter, 0, Math.PI * 2);
      ctx.stroke();

      // Custom Waypoints (in range or edge directional pip)
      for (const wp of customWaypoints) {
        const dx = wp.x - pose.x;
        const dz = wp.z - pose.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= RADAR_WORLD_RADIUS * 0.92) {
          const sx = half + dx * pxPerMeter;
          const sy = half + dz * pxPerMeter;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = wp.color;
          ctx.fill();
          ctx.strokeStyle = '#080e18';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          const ang = Math.atan2(dz, dx);
          const ex = half + Math.cos(ang) * (half - 7);
          const ey = half + Math.sin(ang) * (half - 7);
          ctx.beginPath();
          ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = wp.color;
          ctx.fill();
        }
      }

      // Landmarks (nearby markers + nearest undiscovered directional pointer)
      let nearestUndiscovered: { lm: (typeof LANDMARKS)[number]; dist: number } | null = null;
      for (const lm of LANDMARKS) {
        const visited = discoveredIds.includes(lm.id);
        const dx = lm.position.x - pose.x;
        const dz = lm.position.z - pose.z;
        const dist = Math.hypot(dx, dz);

        if (!visited && (!nearestUndiscovered || dist < nearestUndiscovered.dist)) {
          nearestUndiscovered = { lm, dist };
        }

        if (dist <= RADAR_WORLD_RADIUS * 0.94) {
          const sx = half + dx * pxPerMeter;
          const sy = half + dz * pxPerMeter;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = '#080e18';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = lm.accentColor;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = visited ? '#10b981' : lm.accentColor;
          ctx.fill();
        } else {
          // Compact edge tick for off-radar landmarks
          const ang = Math.atan2(dz, dx);
          const rx = Math.max(6, Math.min(RADAR_SIZE - 6, half + Math.cos(ang) * (half - 5)));
          const ry = Math.max(6, Math.min(RADAR_SIZE - 6, half + Math.sin(ang) * (half - 5)));
          ctx.beginPath();
          ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = lm.accentColor;
          ctx.fill();
        }
      }

      // Highlight chevron toward nearest undiscovered landmark when off-radar
      if (nearestUndiscovered && nearestUndiscovered.dist > RADAR_WORLD_RADIUS * 0.94) {
        const dx = nearestUndiscovered.lm.position.x - pose.x;
        const dz = nearestUndiscovered.lm.position.z - pose.z;
        const ang = Math.atan2(dz, dx);
        const rx = half + Math.cos(ang) * (half - 10);
        const ry = half + Math.sin(ang) * (half - 10);
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-3, -3.2);
        ctx.lineTo(-3, 3.2);
        ctx.closePath();
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.restore();
      }

      // Camera FOV cone (-sin(cameraYaw), -cos(cameraYaw))
      const camAng = Math.atan2(-Math.cos(pose.cameraYaw), -Math.sin(pose.cameraYaw));
      const fovGrad = ctx.createRadialGradient(half, half, 2, half, half, 36);
      fovGrad.addColorStop(0, 'rgba(56, 189, 248, 0.40)');
      fovGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.arc(half, half, 36, camAng - 0.44, camAng + 0.44);
      ctx.closePath();
      ctx.fillStyle = fovGrad;
      ctx.fill();

      // Player heading arrow (sin(yaw), cos(yaw))
      const playerAng = Math.atan2(Math.cos(pose.yaw), Math.sin(pose.yaw));
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(playerAng);
      ctx.beginPath();
      ctx.moveTo(6.5, 0);
      ctx.lineTo(-4.5, -4.0);
      ctx.lineTo(-2.0, 0);
      ctx.lineTo(-4.5, 4.0);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // Crisp N / E / S / W cardinal ticks
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('N', half, 9);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.fillText('S', half, RADAR_SIZE - 9);
      ctx.fillText('W', 9, half);
      ctx.fillText('E', RADAR_SIZE - 9, half);

      ctx.restore();
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [collapsed, customWaypoints, discoveredIds, getPlayerPose]);

  return (
    <div className="hidden sm:flex flex-col items-end pointer-events-auto select-none">
      {collapsed ? (
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setCollapsed(false);
          }}
          aria-label="Expand Minimap Radar"
          className="h-7 px-2.5 rounded-lg border border-slate-300/15 text-[11px] font-medium text-slate-200 hover:border-amber-400/60 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer shadow-lg"
          style={{ backgroundColor: 'rgba(13, 20, 34, 0.90)' }}
        >
          <span>Radar</span>
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : (
        <div
          className="rounded-xl border border-slate-300/20 shadow-2xl overflow-hidden"
          style={{ backgroundColor: 'rgba(13, 20, 34, 0.92)' }}
        >
          <div className="relative group">
            <canvas
              ref={canvasRef}
              onClick={onOpenAtlas}
              title="Click to open full Topographic World Atlas (L)"
              style={{ width: RADAR_SIZE, height: RADAR_SIZE }}
              className="block cursor-pointer"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                setCollapsed(true);
              }}
              aria-label="Collapse Minimap Radar"
              title="Collapse Minimap"
              className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-slate-950/75 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer border border-white/10"
            >
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onOpenAtlas();
              }}
              aria-label="Expand Full World Atlas"
              title="Open Full World Atlas (L)"
              className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded bg-slate-950/75 text-amber-300 hover:text-amber-200 flex items-center justify-center cursor-pointer border border-white/10"
            >
              <Maximize2 className="w-2.5 h-2.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAtlas();
            }}
            className="w-full px-2 py-1 border-t border-white/10 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <span ref={coordTextRef}>0, 6 · 0m</span>
            <span className="font-sans text-[10px] text-amber-400 font-medium">Atlas</span>
          </button>
        </div>
      )}
    </div>
  );
};
