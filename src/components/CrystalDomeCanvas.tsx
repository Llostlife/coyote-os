import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { FactionTheme } from '../types';

interface CrystalDomeCanvasProps {
  poweredOn: boolean;
  overdrive: boolean;
  rain: boolean;
  stealth: boolean;
  empActive: boolean;
  radarPulseTick: number;
  speedMph: number;
  theme: FactionTheme;
  lockedTargetName: string | null;
}

export const CrystalDomeCanvas: React.FC<CrystalDomeCanvasProps> = ({
  poweredOn,
  overdrive,
  rain,
  stealth,
  empActive,
  radarPulseTick,
  speedMph,
  theme,
  lockedTargetName,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    poweredOn,
    overdrive,
    rain,
    stealth,
    speedMph,
    theme,
  });

  stateRef.current = { poweredOn, overdrive, rain, stealth, speedMph, theme };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(theme.fogHex, 0.015);

    const camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      400
    );
    camera.position.set(0, 3.4, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x050609, 1);
    container.appendChild(renderer.domElement);

    // Procedural Badlands terrain grid
    const terrainGeo = new THREE.PlaneGeometry(180, 220, 44, 54);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const roadFlat = Math.abs(x) < 11 ? 0 : Math.min(1, (Math.abs(x) - 11) / 22);
      const ridge =
        (Math.sin(x * 0.11) * Math.cos(z * 0.08) * 6.5 +
          Math.sin(x * 0.27 + z * 0.14) * 2.4) *
        roadFlat;
      posAttr.setY(i, Math.max(0, ridge));
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshBasicMaterial({
      color: theme.gridHex,
      wireframe: true,
      transparent: true,
      opacity: 0.36,
    });

    const terrainA = new THREE.Mesh(terrainGeo, terrainMat);
    terrainA.position.set(0, 0, -90);
    const terrainB = new THREE.Mesh(terrainGeo, terrainMat);
    terrainB.position.set(0, 0, -310);
    scene.add(terrainA, terrainB);

    // Road center guide dashes
    const dashGroup = new THREE.Group();
    const dashGeo = new THREE.BoxGeometry(0.35, 0.05, 4.5);
    const dashMat = new THREE.MeshBasicMaterial({ color: theme.gridHex });
    for (let i = 0; i < 16; i++) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.position.set(0, 0.05, -i * 14);
      dashGroup.add(d);
    }
    scene.add(dashGroup);

    // Overhead highway gantry arches
    const gantryGroup = new THREE.Group();
    const gantryMat = new THREE.MeshBasicMaterial({
      color: theme.gridHex,
      transparent: true,
      opacity: 0.42,
    });
    for (let i = 0; i < 6; i++) {
      const arch = new THREE.Group();
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 0.4), gantryMat);
      leftPillar.position.set(-12, 4.5, 0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 0.4), gantryMat);
      rightPillar.position.set(12, 4.5, 0);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.45, 0.45), gantryMat);
      topBeam.position.set(0, 9, 0);
      arch.add(leftPillar, rightPillar, topBeam);
      arch.position.z = -i * 36 - 20;
      gantryGroup.add(arch);
    }
    scene.add(gantryGroup);

    // Horizon Cyber-Sun
    const sunGeo = new THREE.CircleGeometry(24, 48);
    const sunMat = new THREE.MeshBasicMaterial({
      color: theme.sunTopHex,
      transparent: true,
      opacity: 0.78,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(0, 22, -190);
    scene.add(sunMesh);

    // Distant Night City wireframe monoliths
    const skylineGroup = new THREE.Group();
    const skylineMat = new THREE.MeshBasicMaterial({
      color: theme.gridHex,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    for (let i = 0; i < 22; i++) {
      const w = 3 + (i % 4) * 2.2;
      const h = 10 + ((i * 17) % 34);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skylineMat);
      const xPos = -95 + i * 9.2 + (i % 2 === 0 ? -2 : 2);
      if (Math.abs(xPos) < 16) continue;
      b.position.set(xPos, h / 2, -170 - (i % 5) * 6);
      skylineGroup.add(b);
    }
    scene.add(skylineGroup);

    // Acid Rain / Overdrive Warp Particles
    const particleCount = 420;
    const rainPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 64;
      rainPositions[i * 3 + 1] = Math.random() * 26;
      rainPositions[i * 3 + 2] = -Math.random() * 110;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: theme.gridHex,
      size: 0.28,
      transparent: true,
      opacity: 0,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;

      // Sync theme colors live
      terrainMat.color.setHex(s.theme.gridHex);
      dashMat.color.setHex(s.theme.gridHex);
      gantryMat.color.setHex(s.theme.gridHex);
      skylineMat.color.setHex(s.theme.gridHex);
      sunMat.color.setHex(s.theme.sunTopHex);
      rainMat.color.setHex(s.theme.gridHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(s.theme.fogHex);
        scene.fog.density = s.stealth ? 0.024 : 0.013;
      }

      terrainMat.opacity = s.stealth ? 0.18 : 0.4;
      sunMat.opacity = s.stealth ? 0.25 : 0.82;

      const worldSpeed = s.poweredOn ? (s.speedMph / 3.4) * (s.overdrive ? 1.45 : 1) : 0;

      // Scroll terrain & dashes
      terrainA.position.z += worldSpeed * dt;
      terrainB.position.z += worldSpeed * dt;
      if (terrainA.position.z > 130) terrainA.position.z -= 440;
      if (terrainB.position.z > 130) terrainB.position.z -= 440;

      dashGroup.children.forEach((dash) => {
        dash.position.z += worldSpeed * dt;
        if (dash.position.z > 12) dash.position.z -= 224;
      });

      gantryGroup.children.forEach((arch) => {
        arch.position.z += worldSpeed * dt;
        if (arch.position.z > 14) arch.position.z -= 216;
      });

      // Rain & Overdrive warp particles
      const showParticles = s.poweredOn && (s.rain || s.overdrive);
      rainMat.opacity += ((showParticles ? (s.overdrive ? 0.85 : 0.65) : 0) - rainMat.opacity) * 0.1;
      if (showParticles) {
        const pAttr = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let y = pAttr.getY(i);
          let z = pAttr.getZ(i);
          z += (s.overdrive ? 130 : 32) * dt;
          if (s.rain) y -= 22 * dt;
          if (z > 10) z = -105;
          if (y < 0) y = 26;
          pAttr.setY(i, y);
          pAttr.setZ(i, z);
        }
        pAttr.needsUpdate = true;
      }

      // Dynamic FOV & subtle cockpit vibration
      const targetFov = s.overdrive ? 88 : 68;
      camera.fov += (targetFov - camera.fov) * 0.08;
      camera.updateProjectionMatrix();

      if (s.poweredOn) {
        const shake = s.overdrive ? 0.095 : 0.02;
        camera.position.x = Math.sin(now * 0.0018) * 0.35 + (Math.random() - 0.5) * shake;
        camera.position.y = 3.4 + Math.cos(now * 0.0025) * 0.08 + (Math.random() - 0.5) * shake;
      } else {
        camera.position.set(0, 3.4, 8);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`relative w-full h-full overflow-hidden rounded-sm border bg-[#050609] ${
        empActive ? 'emp-glitch' : ''
      }`}
      style={{ borderColor: poweredOn ? theme.border : 'rgba(71, 85, 105, 0.35)' }}
    >
      {/* 3D WebGL Viewport */}
      <div
        ref={mountRef}
        className={`w-full h-full transition-opacity duration-700 ${
          poweredOn ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Powered-Off Armored CrystalDome Shutters */}
      {!poweredOn && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07080c]">
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(circle at center, rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />
          <div className="relative z-10 text-center px-6">
            <div className="font-mono text-[11px] tracking-[0.35em] text-slate-500 uppercase mb-2">
              CRYSTALDOME ARMOR SHUTTERS LOCKED
            </div>
            <div className="font-display text-3xl md:text-4xl font-black tracking-[0.22em] text-slate-200">
              COYOTE <span style={{ color: theme.primary }}>//</span> OS
            </div>
            <div className="mt-3 font-mono text-xs text-slate-400">
              FLIP <span className="text-amber-400 font-bold">IGNITION</span> OR PRESS{' '}
              <span className="px-1.5 py-0.5 border border-slate-600 rounded text-slate-200">
                ENTER
              </span>{' '}
              TO ENGAGE OPTICAL FEED
            </div>
          </div>
        </div>
      )}

      {/* Active CrystalDome Optical HUD Overlay */}
      {poweredOn && (
        <div className="pointer-events-none absolute inset-0">
          {/* Subtle Scanline Texture */}
          <div className="scanlines absolute inset-0 opacity-30" />

          {/* Corner Brackets */}
          <div
            className="absolute top-2.5 left-2.5 w-5 h-5 border-t-2 border-l-2"
            style={{ borderColor: theme.primary }}
          />
          <div
            className="absolute top-2.5 right-2.5 w-5 h-5 border-t-2 border-r-2"
            style={{ borderColor: theme.primary }}
          />
          <div
            className="absolute bottom-2.5 left-2.5 w-5 h-5 border-b-2 border-l-2"
            style={{ borderColor: theme.primary }}
          />
          <div
            className="absolute bottom-2.5 right-2.5 w-5 h-5 border-b-2 border-r-2"
            style={{ borderColor: theme.primary }}
          />

          {/* Top Heading Compass Tape */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-0.5 bg-black/55 border border-white/10 font-mono text-[10px] tracking-[0.25em]">
            <span className="text-slate-500">330</span>
            <span className="text-slate-400">NW</span>
            <span style={{ color: theme.primary }} className="font-bold">
              &#9660; 004 N
            </span>
            <span className="text-slate-400">NE</span>
            <span className="text-slate-500">045</span>
          </div>

          {/* Center Artificial Horizon Reticle */}
          <div className="absolute inset-0 flex items-center justify-center opacity-55">
            <div className="relative w-44 h-24 flex items-center justify-center">
              <div
                className="w-10 h-[1.5px] mr-8"
                style={{ backgroundColor: theme.primary }}
              />
              <div
                className="w-2.5 h-2.5 rounded-full border"
                style={{ borderColor: theme.primary }}
              />
              <div
                className="w-10 h-[1.5px] ml-8"
                style={{ backgroundColor: theme.primary }}
              />
            </div>
          </div>

          {/* Radar Sonar Ring Flash */}
          {radarPulseTick > 0 && (
            <div
              key={radarPulseTick}
              className="absolute inset-0 flex items-center justify-center"
            >
              <div
                className="w-24 h-24 rounded-full border-2 animate-ping opacity-75"
                style={{ borderColor: theme.primary }}
              />
            </div>
          )}

          {/* Top-Left Feed Badge */}
          <div className="absolute top-3 left-5 font-mono text-[10px] tracking-widest flex items-center gap-2 bg-black/55 px-2.5 py-1 border border-white/10">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: overdrive ? '#ef4444' : theme.primary }}
            />
            <span style={{ color: theme.secondary }}>
              {overdrive ? 'OVERDRIVE BOOST // ENGAGED' : 'CRYSTALDOME // OPTICS LIVE'}
            </span>
          </div>

          {/* Top-Right Telemetry Readout */}
          <div className="absolute top-3 right-5 font-mono text-[10px] tracking-widest bg-black/55 px-2.5 py-1 border border-white/10 flex items-center gap-3">
            <span className="text-slate-400">
              {rain ? 'ACID RAIN' : 'BADLANDS CLEAR'}
            </span>
            <span style={{ color: theme.primary }} className="font-bold">
              {Math.round(speedMph)} MPH
            </span>
          </div>

          {/* Target Lock Banner */}
          {lockedTargetName && (
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/75 border font-mono text-[11px] tracking-[0.2em]"
              style={{ borderColor: theme.primary, color: theme.secondary }}
            >
              TARGET LOCK // {lockedTargetName}
            </div>
          )}

          {/* EMP Warning */}
          {empActive && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-950/35">
              <div className="px-5 py-2 border-2 border-red-500 bg-black/85 font-display text-lg font-bold tracking-[0.3em] text-red-400">
                EMP DISCHARGE // RECALIBRATING OPTICS
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
