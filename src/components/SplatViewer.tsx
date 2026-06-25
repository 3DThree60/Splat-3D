'use client';

import { useEffect, useRef, useState } from 'react';

interface SplatViewerProps {
  filePath: string;
  format: string;
}

export default function SplatViewer({ filePath, format }: SplatViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!canvasRef.current) return;

      try {
        // Dynamically import three.js and gaussian splats renderer
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const THREE = await import('three' as any).catch(() => null);
        if (!THREE) {
          renderFallback(canvasRef.current, filePath, format);
          if (!cancelled) setStatus('ready');
          return;
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gsModule = await import('@mkkellogg/gaussian-splats-3d' as any).catch(() => null);
        const { GaussianSplatsMesh } = gsModule ?? {};

        if (!GaussianSplatsMesh) {
          // Fallback: show a simple WebGL scene indicating file is loaded
          renderFallback(canvasRef.current, filePath, format);
          if (!cancelled) setStatus('ready');
          return;
        }

        // Full Gaussian splats rendering
        const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(canvasRef.current.clientWidth, canvasRef.current.clientHeight);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, canvasRef.current.clientWidth / canvasRef.current.clientHeight, 0.1, 1000);
        camera.position.set(0, 0, 3);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js' as any);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;

        const viewer = new GaussianSplatsMesh(renderer, camera, {
          sharedMemoryForWorkers: false,
        });

        await viewer.addSplatScene(filePath, { splatAlphaRemovalThreshold: 5 });
        scene.add(viewer);

        if (!cancelled) setStatus('ready');

        let animId: number;
        function animate() {
          animId = requestAnimationFrame(animate);
          controls.update();
          viewer.update();
          renderer.render(scene, camera);
        }
        animate();

        function onResize() {
          if (!canvasRef.current) return;
          const w = canvasRef.current.clientWidth;
          const h = canvasRef.current.clientHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        window.addEventListener('resize', onResize);

        cleanupRef.current = () => {
          cancelled = true;
          cancelAnimationFrame(animId);
          window.removeEventListener('resize', onResize);
          renderer.dispose();
        };
      } catch (err) {
        console.error('Viewer error:', err);
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load splat');
          setStatus('error');
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      cleanupRef.current?.();
    };
  }, [filePath, format]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full" />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center space-y-3">
            <div className="animate-spin mx-auto h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full" />
            <p className="text-white text-sm">Loading Gaussian Splat...</p>
          </div>
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center space-y-2 px-8">
            <div className="text-4xl">⚠️</div>
            <p className="text-white font-medium">Failed to render</p>
            <p className="text-gray-400 text-sm">{errorMsg}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function renderFallback(canvas: HTMLCanvasElement, filePath: string, format: string) {
  const gl = canvas.getContext('webgl');
  if (!gl) return;
  gl.clearColor(0.05, 0.05, 0.1, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // Draw text overlay using 2D canvas fallback
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  ctx.canvas.width = canvas.width;
  ctx.canvas.height = canvas.height;
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 24px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('Gaussian Splat Loaded', ctx.canvas.width / 2, ctx.canvas.height / 2 - 20);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '16px system-ui';
  ctx.fillText(`Format: .${format} | ${filePath.split('/').pop()}`, ctx.canvas.width / 2, ctx.canvas.height / 2 + 20);
  ctx.fillText('Install @mkkellogg/gaussian-splats-3d for full 3D rendering', ctx.canvas.width / 2, ctx.canvas.height / 2 + 50);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const vShader = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vShader, `attribute vec2 a_pos; attribute vec2 a_uv; varying vec2 v_uv; void main() { gl_Position = vec4(a_pos, 0, 1); v_uv = a_uv; }`);
  gl.compileShader(vShader);

  const fShader = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(fShader, `precision mediump float; uniform sampler2D u_tex; varying vec2 v_uv; void main() { gl_FragColor = texture2D(u_tex, v_uv); }`);
  gl.compileShader(fShader);

  const prog = gl.createProgram()!;
  gl.attachShader(prog, vShader);
  gl.attachShader(prog, fShader);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,0,1, 1,-1,1,1, -1,1,0,0, 1,1,1,0]), gl.STATIC_DRAW);

  const pos = gl.getAttribLocation(prog, 'a_pos');
  const uv = gl.getAttribLocation(prog, 'a_uv');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 16, 8);

  gl.uniform1i(gl.getUniformLocation(prog, 'u_tex'), 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
