import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Crosshair,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { LANDMARKS, LandmarkData } from '../data/portfolioData';
import {
  ATLAS_TEX_H,
  ATLAS_TEX_W,
  CartographyLayerKey,
  MAP_SPAN_X,
  MAP_SPAN_Z,
  MapBridgeCrossing,
  WORLD_MAP_BOUNDS,
  getMapBridgeCrossings,
  getWorldCartographyAtlas,
  getZoneLabelAt,
  sampleMapElevation,
} from '../world/worldCartography';
import { CustomWaypoint, SPAWN_POSITION } from '../world/worldLogic';

export interface PlayerPoseSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  cameraYaw: number;
}

interface LandmarksIndexModalProps {
  open: boolean;
  discoveredIds: string[];
  customWaypoints: CustomWaypoint[];
  getPlayerPose?: () => PlayerPoseSnapshot | null;
  onClose: () => void;
  onTeleportLandmark: (landmark: LandmarkData) => void;
  onTeleportWaypoint: (waypoint: CustomWaypoint) => void;
  onTeleportCoords?: (x: number, z: number) => void;
  onCreateWaypointAt?: (x: number, z: number) => void;
  onDeleteWaypoint: (id: string) => void;
}

type DirectoryTab = 'all' | 'heritage' | 'portfolio' | 'pins';

interface SelectedSpot {
  x: number;
  z: number;
  elevation: number;
  zone: string;
  landmark?: LandmarkData;
  bridge?: MapBridgeCrossing;
  waypoint?: CustomWaypoint;
}

const LAYER_LABELS: ReadonlyArray<{ key: CartographyLayerKey; label: string }> = [
  { key: 'contours', label: 'Contours' },
  { key: 'water', label: 'Water' },
  { key: 'forests', label: 'Forests' },
  { key: 'roads', label: 'Roads' },
  { key: 'blueprints', label: 'Blueprints' },
  { key: 'grid', label: 'Grid' },
];

const SHORT_LABELS: Record<string, string> = {
  'kathmandu-stupa': 'Pashupatinath',
  'boudhanath-stupa': 'Boudhanath',
  'pumdikot-shiva': 'Pumdikot Shiva',
  'janaki-mandir': 'Janaki Mandir',
  'lumbini-buddha': 'Lumbini',
  'vit-vellore-tower': 'VIT & KMSS',
  'aniflow-studio': '8 Builds Foundry',
  'breath-sensor-lab': 'Research & Patents',
  'agent-infra-monolith': 'Open Source (380+)',
  'nova-experience-campus': 'Experience & Certs',
  'recruiter-beacon': 'Signal Hub',
};

function formatBearing(dx: number, dz: number): string {
  const dist = Math.hypot(dx, dz);
  if (dist < 1.5) return 'Here';
  // North is -Z, East is +X
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return `${Math.round(dist)}m ${cardinal}`;
}

export const LandmarksIndexModal: React.FC<LandmarksIndexModalProps> = ({
  open,
  discoveredIds,
  customWaypoints,
  getPlayerPose,
  onClose,
  onTeleportLandmark,
  onTeleportWaypoint,
  onTeleportCoords,
  onCreateWaypointAt,
  onDeleteWaypoint,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [tab, setTab] = useState<DirectoryTab>('all');
  const [search, setSearch] = useState('');
  const [pinMode, setPinMode] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState<Record<CartographyLayerKey, boolean>>({
    contours: true,
    water: true,
    forests: true,
    roads: true,
    blueprints: true,
    grid: true,
  });

  // Camera state: world center (cx, cz) + zoom multiplier (1 = fit valley)
  const camRef = useRef({ cx: -15, cz: 35, zoom: 1.08 });
  const [zoomUi, setZoomUi] = useState(1.08);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startCx: number;
    startCz: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, startCx: 0, startCz: 0 });

  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    z: number;
    elevation: number;
    zone: string;
  } | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<SelectedSpot | null>(null);

  const bridges = useMemo(() => getMapBridgeCrossings(), []);

  const currentPose = open
    ? getPlayerPose?.() ?? {
        x: SPAWN_POSITION.x,
        y: 0,
        z: SPAWN_POSITION.z,
        yaw: Math.PI,
        cameraYaw: 0,
      }
    : null;

  const getViewMetrics = useCallback(() => {
    const el = viewportRef.current;
    const w = Math.max(320, el?.clientWidth ?? 800);
    const h = Math.max(260, el?.clientHeight ?? 600);
    const baseFitScale = Math.min((w - 28) / MAP_SPAN_X, (h - 28) / MAP_SPAN_Z);
    const pxPerMeter = baseFitScale * camRef.current.zoom;
    return { w, h, pxPerMeter, baseFitScale };
  }, []);

  const worldToScreen = useCallback(
    (wx: number, wz: number) => {
      const { w, h, pxPerMeter } = getViewMetrics();
      return {
        sx: w * 0.5 + (wx - camRef.current.cx) * pxPerMeter,
        sy: h * 0.5 + (wz - camRef.current.cz) * pxPerMeter,
      };
    },
    [getViewMetrics],
  );

  const screenToWorld = useCallback(
    (sx: number, sy: number) => {
      const { w, h, pxPerMeter } = getViewMetrics();
      return {
        x: camRef.current.cx + (sx - w * 0.5) / pxPerMeter,
        z: camRef.current.cz + (sy - h * 0.5) / pxPerMeter,
      };
    },
    [getViewMetrics],
  );

  const drawAtlas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = viewportRef.current;
    if (!canvas || !container || !open) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, container.clientWidth);
    const h = Math.max(260, container.clientHeight);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Deep cartographic obsidian backdrop
    ctx.fillStyle = '#080e18';
    ctx.fillRect(0, 0, w, h);

    const atlas = getWorldCartographyAtlas();
    const baseFitScale = Math.min((w - 28) / MAP_SPAN_X, (h - 28) / MAP_SPAN_Z);
    const pxPerMeter = baseFitScale * camRef.current.zoom;

    const mapLeft = w * 0.5 + (WORLD_MAP_BOUNDS.minX - camRef.current.cx) * pxPerMeter;
    const mapTop = h * 0.5 + (WORLD_MAP_BOUNDS.minZ - camRef.current.cz) * pxPerMeter;
    const mapW = MAP_SPAN_X * pxPerMeter;
    const mapH = MAP_SPAN_Z * pxPerMeter;

    // Composite cached cartography layers at high resolution
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(atlas.terrain, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    if (layers.contours) {
      ctx.drawImage(atlas.contours, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }
    if (layers.water) {
      ctx.drawImage(atlas.water, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }
    if (layers.forests) {
      ctx.drawImage(atlas.forests, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }
    if (layers.roads) {
      ctx.drawImage(atlas.roads, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }
    if (layers.blueprints) {
      ctx.drawImage(atlas.blueprints, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }
    if (layers.grid) {
      ctx.drawImage(atlas.grid, 0, 0, ATLAS_TEX_W, ATLAS_TEX_H, mapLeft, mapTop, mapW, mapH);
    }

    // Crisp outer map neatline frame
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(mapLeft, mapTop, mapW, mapH);

    // Bridge & Stepping-Ford survey symbols
    if (layers.roads) {
      for (const b of bridges) {
        const sx = w * 0.5 + (b.x - camRef.current.cx) * pxPerMeter;
        const sy = h * 0.5 + (b.z - camRef.current.cz) * pxPerMeter;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
        const isFord = b.kind === 'ford';
        ctx.save();
        ctx.translate(sx, sy);
        if (isFord) {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = b.kind === 'suspension' ? '#d97706' : '#0f172a';
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.rect(-5, -4, 10, 8);
          ctx.fill();
          ctx.stroke();
        }
        if (camRef.current.zoom >= 1.65 && !isFord) {
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = 'rgba(8, 14, 24, 0.9)';
          ctx.lineWidth = 3;
          ctx.strokeText(b.label, 9, 0);
          ctx.fillText(b.label, 9, 0);
        }
        ctx.restore();
      }
    }

    // Selected Target Crosshair / Reticle
    if (selectedSpot && !selectedSpot.landmark) {
      const sx = w * 0.5 + (selectedSpot.x - camRef.current.cx) * pxPerMeter;
      const sy = h * 0.5 + (selectedSpot.z - camRef.current.cz) * pxPerMeter;
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.moveTo(sx - 16, sy);
      ctx.lineTo(sx - 6, sy);
      ctx.moveTo(sx + 6, sy);
      ctx.lineTo(sx + 16, sy);
      ctx.moveTo(sx, sy - 16);
      ctx.lineTo(sx, sy - 6);
      ctx.moveTo(sx, sy + 6);
      ctx.lineTo(sx, sy + 16);
      ctx.stroke();
      ctx.restore();
    }

    // Custom Waypoints
    for (const wp of customWaypoints) {
      const sx = w * 0.5 + (wp.x - camRef.current.cx) * pxPerMeter;
      const sy = h * 0.5 + (wp.z - camRef.current.cz) * pxPerMeter;
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fillStyle = wp.color;
      ctx.fill();
      ctx.strokeStyle = '#080e18';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.strokeStyle = 'rgba(8, 14, 24, 0.92)';
      ctx.lineWidth = 3;
      ctx.strokeText(wp.label, 0, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(wp.label, 0, 10);
      ctx.restore();
    }

    // Major Landmark Survey Markers
    for (const lm of LANDMARKS) {
      const sx = w * 0.5 + (lm.position.x - camRef.current.cx) * pxPerMeter;
      const sy = h * 0.5 + (lm.position.z - camRef.current.cz) * pxPerMeter;
      const visited = discoveredIds.includes(lm.id);
      const isSelected = selectedSpot?.landmark?.id === lm.id;

      ctx.save();
      ctx.translate(sx, sy);

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Outer contrast halo
      ctx.beginPath();
      ctx.arc(0, 0, isSelected ? 9.5 : 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#080e18';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = lm.accentColor;
      ctx.stroke();

      // Inner jewel dot
      ctx.beginPath();
      ctx.arc(0, 0, isSelected ? 5.2 : 4.0, 0, Math.PI * 2);
      ctx.fillStyle = visited ? lm.accentColor : '#94a3b8';
      ctx.fill();

      // Visited green check pip
      if (visited) {
        ctx.beginPath();
        ctx.arc(6.5, -6.5, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();
        ctx.strokeStyle = '#080e18';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      const label = SHORT_LABELS[lm.id] ?? lm.zoneName;
      ctx.font = `${isSelected ? '700' : '600'} 11px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.strokeStyle = 'rgba(8, 14, 24, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(label, 0, 11);
      ctx.fillStyle = isSelected ? '#fef08a' : '#f1f5f9';
      ctx.fillText(label, 0, 11);
      ctx.restore();
    }

    // Live Player Position, Camera FOV Cone & Directional Heading Chevron
    const pose = getPlayerPose?.() ?? currentPose;
    if (pose) {
      const px = w * 0.5 + (pose.x - camRef.current.cx) * pxPerMeter;
      const py = h * 0.5 + (pose.z - camRef.current.cz) * pxPerMeter;

      // Camera view cone: forward = (-sin(cameraYaw), -cos(cameraYaw))
      const camAng = Math.atan2(-Math.cos(pose.cameraYaw), -Math.sin(pose.cameraYaw));
      ctx.save();
      ctx.translate(px, py);
      const fovGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
      fovGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
      fovGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 44, camAng - 0.45, camAng + 0.45);
      ctx.closePath();
      ctx.fillStyle = fovGrad;
      ctx.fill();

      // Player pulse ring
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Player directional arrow: forward = (sin(yaw), cos(yaw))
      const playerAng = Math.atan2(Math.cos(pose.yaw), Math.sin(pose.yaw));
      ctx.rotate(playerAng);
      ctx.beginPath();
      ctx.moveTo(9.5, 0);
      ctx.lineTo(-6.5, -5.8);
      ctx.lineTo(-3.2, 0);
      ctx.lineTo(-6.5, 5.8);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Crisp Dynamic Metric Scale Bar (bottom-left of map canvas)
    const targetMeters = [25, 50, 100, 200, 300].find((m) => m * pxPerMeter >= 68) ?? 200;
    const barPx = targetMeters * pxPerMeter;
    const barX = 16;
    const barY = h - 44;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 14, 24, 0.85)';
    ctx.fillRect(barX - 8, barY - 18, Math.max(barPx + 16, 76), 28);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX - 8, barY - 18, Math.max(barPx + 16, 76), 28);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(barX, barY - 4);
    ctx.lineTo(barX, barY + 2);
    ctx.lineTo(barX + barPx, barY + 2);
    ctx.lineTo(barX + barPx, barY - 4);
    ctx.stroke();
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${targetMeters}m`, barX, barY - 3);
    ctx.restore();

    ctx.restore();
  }, [bridges, currentPose, customWaypoints, discoveredIds, getPlayerPose, layers, open, selectedSpot]);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const tick = () => {
      drawAtlas();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drawAtlas, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  const focusCoords = useCallback((x: number, z: number, targetZoom?: number) => {
    camRef.current.cx = Math.max(WORLD_MAP_BOUNDS.minX, Math.min(WORLD_MAP_BOUNDS.maxX, x));
    camRef.current.cz = Math.max(WORLD_MAP_BOUNDS.minZ, Math.min(WORLD_MAP_BOUNDS.maxZ, z));
    if (typeof targetZoom === 'number') {
      const clamped = Math.max(0.85, Math.min(6.5, targetZoom));
      camRef.current.zoom = clamped;
      setZoomUi(clamped);
    }
  }, []);

  const applyZoom = useCallback(
    (factor: number, pivotSx?: number, pivotSy?: number) => {
      const { w, h, baseFitScale } = getViewMetrics();
      const oldZoom = camRef.current.zoom;
      const newZoom = Math.max(0.85, Math.min(6.5, oldZoom * factor));
      if (Math.abs(newZoom - oldZoom) < 1e-4) return;

      const sx = pivotSx ?? w * 0.5;
      const sy = pivotSy ?? h * 0.5;
      const oldPxPerM = baseFitScale * oldZoom;
      const newPxPerM = baseFitScale * newZoom;
      const worldAtCursorX = camRef.current.cx + (sx - w * 0.5) / oldPxPerM;
      const worldAtCursorZ = camRef.current.cz + (sy - h * 0.5) / oldPxPerM;

      camRef.current.cx = worldAtCursorX - (sx - w * 0.5) / newPxPerM;
      camRef.current.cz = worldAtCursorZ - (sy - h * 0.5) / newPxPerM;
      camRef.current.zoom = newZoom;
      setZoomUi(newZoom);
    },
    [getViewMetrics],
  );

  const pickAtScreen = useCallback(
    (sx: number, sy: number): SelectedSpot => {
      const { x, z } = screenToWorld(sx, sy);

      // Priority 1: Landmark pin within 18px
      let closestLm: LandmarkData | undefined;
      let closestLmPx = 18;
      for (const lm of LANDMARKS) {
        const p = worldToScreen(lm.position.x, lm.position.z);
        const d = Math.hypot(p.sx - sx, p.sy - sy);
        if (d < closestLmPx) {
          closestLmPx = d;
          closestLm = lm;
        }
      }
      if (closestLm) {
        return {
          x: closestLm.position.x,
          z: closestLm.position.z,
          elevation: sampleMapElevation(closestLm.position.x, closestLm.position.z),
          zone: closestLm.zoneName,
          landmark: closestLm,
        };
      }

      // Priority 2: Custom Waypoint within 16px
      for (const wp of customWaypoints) {
        const p = worldToScreen(wp.x, wp.z);
        if (Math.hypot(p.sx - sx, p.sy - sy) < 16) {
          return {
            x: wp.x,
            z: wp.z,
            elevation: sampleMapElevation(wp.x, wp.z),
            zone: getZoneLabelAt(wp.x, wp.z),
            waypoint: wp,
          };
        }
      }

      // Priority 3: Bridge / Ford within 14px
      for (const b of bridges) {
        const p = worldToScreen(b.x, b.z);
        if (Math.hypot(p.sx - sx, p.sy - sy) < 14) {
          return {
            x: b.x,
            z: b.z,
            elevation: sampleMapElevation(b.x, b.z),
            zone: b.label,
            bridge: b,
          };
        }
      }

      // Fallback: Terrain coordinate
      const clampedX = Math.max(WORLD_MAP_BOUNDS.minX, Math.min(WORLD_MAP_BOUNDS.maxX, x));
      const clampedZ = Math.max(WORLD_MAP_BOUNDS.minZ, Math.min(WORLD_MAP_BOUNDS.maxZ, z));
      return {
        x: clampedX,
        z: clampedZ,
        elevation: sampleMapElevation(clampedX, clampedZ),
        zone: getZoneLabelAt(clampedX, clampedZ),
      };
    },
    [bridges, customWaypoints, screenToWorld, worldToScreen],
  );

  const filteredLandmarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LANDMARKS.filter((lm) => {
      if (tab === 'heritage' && lm.category !== 'heritage') return false;
      if (tab === 'portfolio' && lm.category === 'heritage') return false;
      if (!q) return true;
      return (
        lm.title.toLowerCase().includes(q) ||
        lm.subtitle.toLowerCase().includes(q) ||
        lm.zoneName.toLowerCase().includes(q) ||
        lm.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [search, tab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4"
      style={{ backgroundColor: 'rgba(6, 10, 18, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="atlas-title"
    >
      <div
        className="w-full max-w-7xl h-[92vh] rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: '#0d1422' }}
      >
        {/* Header Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="atlas-title"
              className="text-lg sm:text-xl font-bold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Topographic World Atlas & Fast Travel
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              <span>{discoveredIds.length}/{LANDMARKS.length} Landmarks Discovered</span>
              <span aria-hidden="true"> · </span>
              <span>860m × 1120m Survey Grid</span>
              <span aria-hidden="true"> · </span>
              <span>Click terrain to inspect or double-click to travel</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPinMode((p) => !p)}
              className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                pinMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                  : 'border-white/15 text-slate-200 hover:border-amber-400/60 hover:text-amber-300 bg-white/5'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pinMode ? 'Click Map to Pin' : 'Pin Marker'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close World Atlas"
              className="w-9 h-9 rounded-lg border border-white/15 text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Split Workspace: Interactive Cartographic Canvas + Directory */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Interactive Map Canvas Viewport */}
          <div
            ref={viewportRef}
            className="relative flex-1 min-h-[300px] bg-[#080e18] overflow-hidden select-none"
          >
            <canvas
              ref={canvasRef}
              className={`w-full h-full block ${pinMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                e.currentTarget.setPointerCapture(e.pointerId);
                dragRef.current = {
                  active: true,
                  moved: false,
                  startX: sx,
                  startY: sy,
                  startCx: camRef.current.cx,
                  startCz: camRef.current.cz,
                };
              }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;

                if (dragRef.current.active) {
                  const dxPx = sx - dragRef.current.startX;
                  const dyPx = sy - dragRef.current.startY;
                  if (Math.hypot(dxPx, dyPx) > 4) {
                    dragRef.current.moved = true;
                  }
                  const { pxPerMeter } = getViewMetrics();
                  camRef.current.cx = Math.max(
                    WORLD_MAP_BOUNDS.minX,
                    Math.min(WORLD_MAP_BOUNDS.maxX, dragRef.current.startCx - dxPx / pxPerMeter),
                  );
                  camRef.current.cz = Math.max(
                    WORLD_MAP_BOUNDS.minZ,
                    Math.min(WORLD_MAP_BOUNDS.maxZ, dragRef.current.startCz - dyPx / pxPerMeter),
                  );
                }

                const world = screenToWorld(sx, sy);
                if (
                  world.x >= WORLD_MAP_BOUNDS.minX &&
                  world.x <= WORLD_MAP_BOUNDS.maxX &&
                  world.z >= WORLD_MAP_BOUNDS.minZ &&
                  world.z <= WORLD_MAP_BOUNDS.maxZ
                ) {
                  setHoverInfo({
                    x: world.x,
                    z: world.z,
                    elevation: sampleMapElevation(world.x, world.z),
                    zone: getZoneLabelAt(world.x, world.z),
                  });
                } else {
                  setHoverInfo(null);
                }
              }}
              onPointerUp={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                const wasDrag = dragRef.current.moved;
                dragRef.current.active = false;
                if (wasDrag) return;

                const spot = pickAtScreen(sx, sy);
                if (pinMode && !spot.landmark && onCreateWaypointAt) {
                  setPinMode(false);
                  onCreateWaypointAt(spot.x, spot.z);
                  return;
                }
                setSelectedSpot(spot);
              }}
              onDoubleClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                const spot = pickAtScreen(sx, sy);
                if (spot.landmark) {
                  onTeleportLandmark(spot.landmark);
                } else if (spot.waypoint) {
                  onTeleportWaypoint(spot.waypoint);
                } else if (onTeleportCoords) {
                  onTeleportCoords(spot.x, spot.z);
                }
              }}
              onWheel={(e) => {
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                applyZoom(e.deltaY < 0 ? 1.18 : 0.85, sx, sy);
              }}
            />

            {/* Top-Left Map Controls: Layer Switcher & Camera Helpers */}
            <div className="absolute top-3 left-3 flex flex-wrap items-start gap-2 pointer-events-none">
              <div className="pointer-events-auto relative">
                <button
                  type="button"
                  onClick={() => setLayersOpen((p) => !p)}
                  className="h-8 px-2.5 rounded-lg border border-white/15 bg-[#0d1422]/90 text-xs font-medium text-slate-100 hover:border-amber-400/60 inline-flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Layers className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Map Layers</span>
                </button>

                {layersOpen && (
                  <div
                    className="mt-1.5 w-44 rounded-xl border border-white/15 p-2 shadow-2xl space-y-1"
                    style={{ backgroundColor: 'rgba(13, 20, 34, 0.96)' }}
                  >
                    {LAYER_LABELS.map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-white/5 text-xs text-slate-200 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <input
                          type="checkbox"
                          checked={layers[item.key]}
                          onChange={() =>
                            setLayers((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                          }
                          className="accent-amber-500 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (currentPose) focusCoords(currentPose.x, currentPose.z, 2.5);
                }}
                title="Center on Current Position"
                className="pointer-events-auto h-8 px-2.5 rounded-lg border border-white/15 bg-[#0d1422]/90 text-xs font-medium text-slate-100 hover:border-amber-400/60 inline-flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Crosshair className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span className="hidden sm:inline">Center on Me</span>
              </button>

              <button
                type="button"
                onClick={() => focusCoords(-15, 35, 1.05)}
                title="Fit Whole Valley"
                className="pointer-events-auto h-8 px-2.5 rounded-lg border border-white/15 bg-[#0d1422]/90 text-xs font-medium text-slate-100 hover:border-amber-400/60 inline-flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Maximize2 className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                <span className="hidden sm:inline">Fit Valley</span>
              </button>
            </div>

            {/* Top-Right Compass Rose & Zoom Controls */}
            <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
              <div
                className="w-11 h-11 rounded-xl border border-white/15 flex flex-col items-center justify-center shadow"
                style={{ backgroundColor: 'rgba(13, 20, 34, 0.90)' }}
                title="True North (-Z)"
              >
                <span className="text-[10px] font-bold text-amber-400 leading-none">N</span>
                <Compass className="w-4 h-4 text-slate-200 mt-0.5" aria-hidden="true" />
              </div>

              <div
                className="flex flex-col rounded-xl border border-white/15 overflow-hidden shadow"
                style={{ backgroundColor: 'rgba(13, 20, 34, 0.90)' }}
              >
                <button
                  type="button"
                  onClick={() => applyZoom(1.3)}
                  aria-label="Zoom in"
                  className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-white/10 hover:text-amber-300 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
                <div className="py-1 text-center text-[10px] font-mono tabular-nums text-slate-400 border-y border-white/10">
                  {zoomUi.toFixed(1)}×
                </div>
                <button
                  type="button"
                  onClick={() => applyZoom(1 / 1.3)}
                  aria-label="Zoom out"
                  className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-white/10 hover:text-amber-300 cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Selected Location Floating Inspector */}
            {selectedSpot && (
              <div
                className="absolute bottom-11 right-3 max-w-xs w-[280px] rounded-xl border border-amber-400/50 p-3 shadow-2xl"
                style={{ backgroundColor: 'rgba(13, 20, 34, 0.96)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-50 truncate">
                      {selectedSpot.landmark
                        ? selectedSpot.landmark.title
                        : selectedSpot.waypoint
                          ? selectedSpot.waypoint.label
                          : selectedSpot.bridge
                            ? selectedSpot.bridge.label
                            : selectedSpot.zone}
                    </div>
                    <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-400">
                      X {Math.round(selectedSpot.x)}m · Z {Math.round(selectedSpot.z)}m · Elev{' '}
                      {selectedSpot.elevation.toFixed(1)}m
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSpot(null)}
                    aria-label="Dismiss selection"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedSpot.landmark) {
                        onTeleportLandmark(selectedSpot.landmark);
                      } else if (selectedSpot.waypoint) {
                        onTeleportWaypoint(selectedSpot.waypoint);
                      } else if (onTeleportCoords) {
                        onTeleportCoords(selectedSpot.x, selectedSpot.z);
                      }
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Travel Here</span>
                  </button>

                  {!selectedSpot.landmark && onCreateWaypointAt && !selectedSpot.waypoint && (
                    <button
                      type="button"
                      onClick={() => onCreateWaypointAt(selectedSpot.x, selectedSpot.z)}
                      className="py-1.5 px-2.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Pin</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Coordinate & Elevation Readout Strip */}
            <div
              className="absolute inset-x-0 bottom-0 h-8 px-3 border-t border-white/10 flex items-center justify-between gap-4 text-[11px] font-mono tabular-nums text-slate-300"
              style={{ backgroundColor: 'rgba(10, 16, 28, 0.92)' }}
            >
              {hoverInfo ? (
                <div className="flex items-center gap-2 truncate">
                  <span className="text-amber-300">
                    X {Math.round(hoverInfo.x)}m · Z {Math.round(hoverInfo.z)}m
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300">Elev {hoverInfo.elevation.toFixed(1)}m</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans text-slate-300 truncate">{hoverInfo.zone}</span>
                </div>
              ) : (
                <span className="font-sans text-slate-400 truncate">
                  Move cursor over the atlas to inspect elevation & architectural zones
                </span>
              )}

              {currentPose && (
                <span className="hidden sm:inline shrink-0 text-slate-400">
                  You: ({Math.round(currentPose.x)}, {Math.round(currentPose.z)})
                </span>
              )}
            </div>
          </div>

          {/* Right-Hand Surveyor Directory Sidebar */}
          <aside className="w-full lg:w-[356px] max-h-[38vh] lg:max-h-none border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col shrink-0 bg-[#0f1724]">
            {/* Search & Segmented Category Filter */}
            <div className="p-3.5 border-b border-white/10 space-y-2.5">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search temples, projects, patents..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/12 bg-[#141f32] text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
                />
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0a101b]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'heritage', label: 'Heritage' },
                    { id: 'portfolio', label: 'Portfolio' },
                    { id: 'pins', label: `Pins (${customWaypoints.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`py-1.5 px-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                      tab === t.id
                        ? 'bg-slate-800 text-amber-300 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Index List */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/8">
              {tab === 'pins' ? (
                customWaypoints.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 leading-relaxed">
                    No custom trail markers pinned yet. Click <span className="text-amber-300 font-medium">Pin Marker</span> above and tap anywhere on the map to drop one.
                  </div>
                ) : (
                  customWaypoints.map((wp) => (
                    <div
                      key={wp.id}
                      className="p-3.5 flex items-center justify-between gap-2 hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          focusCoords(wp.x, wp.z, 3.2);
                          setSelectedSpot({
                            x: wp.x,
                            z: wp.z,
                            elevation: sampleMapElevation(wp.x, wp.z),
                            zone: getZoneLabelAt(wp.x, wp.z),
                            waypoint: wp,
                          });
                        }}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 shrink-0" style={{ color: wp.color }} aria-hidden="true" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100 truncate">
                            {wp.label}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-400">
                            X {Math.round(wp.x)}m · Z {Math.round(wp.z)}m
                            {currentPose
                              ? ` · ${formatBearing(wp.x - currentPose.x, wp.z - currentPose.z)}`
                              : ''}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTeleportWaypoint(wp)}
                          className="px-2.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-medium cursor-pointer transition-colors"
                        >
                          Go
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWaypoint(wp.id)}
                          aria-label={`Delete marker ${wp.label}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-white/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )
              ) : (
                filteredLandmarks.map((lm) => {
                  const visited = discoveredIds.includes(lm.id);
                  const isSelected = selectedSpot?.landmark?.id === lm.id;
                  const bearing = currentPose
                    ? formatBearing(lm.position.x - currentPose.x, lm.position.z - currentPose.z)
                    : null;

                  return (
                    <div
                      key={lm.id}
                      className={`p-3.5 transition-colors ${
                        isSelected ? 'bg-amber-500/10' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            focusCoords(lm.position.x, lm.position.z, 3.0);
                            setSelectedSpot({
                              x: lm.position.x,
                              z: lm.position.z,
                              elevation: sampleMapElevation(lm.position.x, lm.position.z),
                              zone: lm.zoneName,
                              landmark: lm,
                            });
                          }}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: lm.accentColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{lm.zoneName}</span>
                            {bearing && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="shrink-0 font-mono text-slate-300">{bearing}</span>
                              </>
                            )}
                            {visited && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 text-emerald-400 font-medium shrink-0">
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                  Visited
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-semibold text-slate-50 leading-snug">
                            {lm.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                            {lm.subtitle}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => onTeleportLandmark(lm)}
                          title={`Travel to ${lm.zoneName}`}
                          className="shrink-0 mt-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Navigation className="w-3 h-3" aria-hidden="true" />
                          <span>Go</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
