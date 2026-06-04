'use client';

import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { SpineAnalysis, Vertebra } from '@/lib/types';
import {
  getVertebraColor,
  getSagittalTiltAngle,
  vertebraTo3D,
  SPINE_SCALE,
  HORIZONTAL_SCALE,
} from '@/lib/spineGeometry';

function VertebraMesh({
  vertebra,
  allVertebrae,
}: {
  vertebra: Vertebra;
  allVertebrae: Vertebra[];
}) {
  const { x, y, z } = vertebraTo3D(vertebra);
  const w = Math.max(vertebra.width * HORIZONTAL_SCALE, 1.0);
  const h = Math.max(vertebra.height * SPINE_SCALE, 0.5);
  const d = w * 0.72;
  const color = getVertebraColor(vertebra);
  const tilt = isFinite(vertebra.tiltAngle) ? vertebra.tiltAngle : 0;
  const coronalTilt = (tilt * Math.PI) / 180;
  const sagTilt = getSagittalTiltAngle(vertebra.label, allVertebrae);

  return (
    <mesh position={[x, y, z]} rotation={[sagTilt, 0, coronalTilt]} castShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={color}
        roughness={0.38}
        metalness={0.08}
        transparent
        opacity={0.88}
      />
    </mesh>
  );
}

function SpineCurve({ vertebrae }: { vertebrae: Vertebra[] }) {
  const points = useMemo(
    () => vertebrae.map((v) => {
      const { x, y, z } = vertebraTo3D(v);
      return new THREE.Vector3(x, y, z);
    }),
    [vertebrae],
  );

  if (points.length < 2) return null;

  return <Line points={points} color="#3b82f6" lineWidth={2} />;
}

export default function SpineViewer3D({ analysis }: { analysis: SpineAnalysis }) {
  const { vertebrae } = analysis;

  const centerY = useMemo(() => {
    if (!vertebrae.length) return 0;
    const sum = vertebrae.reduce((acc, v) => acc + vertebraTo3D(v).y, 0);
    return sum / vertebrae.length;
  }, [vertebrae]);

  return (
    <div className="w-full h-full" style={{ background: '#0d1117' }}>
      <Canvas
        camera={{ position: [8, centerY, 30], fov: 52, near: 0.1, far: 300 }}
        shadows
        gl={{ antialias: true }}
        style={{ background: '#0d1117' }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[8, 10, 6]} intensity={0.9} castShadow />
        <directionalLight position={[-6, 4, -8]} intensity={0.3} />

        <SpineCurve vertebrae={vertebrae} />

        {vertebrae.map((v) => (
          <VertebraMesh key={v.label} vertebra={v} allVertebrae={vertebrae} />
        ))}

        <gridHelper
          args={[40, 24, '#1f2937', '#111827']}
          position={[0, centerY - 16, 0]}
        />

        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          target={[0, centerY, 0]}
          minDistance={5}
          maxDistance={100}
        />
      </Canvas>
    </div>
  );
}
