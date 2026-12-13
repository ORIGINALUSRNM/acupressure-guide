"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Minus, Plus, RotateCcw, Rotate3D } from "lucide-react";
import { channels, points as sourcePoints, Point } from "./data";
import { footShadows, frostedGlass } from "./finish";
export type Body = "Reference" | "Male" | "Female";
type Lines = Record<
  string,
  { lines: Record<string, { points: number[][] }[]> }
>;
async function createView(
  canvas: HTMLCanvasElement,
  pulse: HTMLDivElement,
  body: Body,
  select: (p: Point) => void,
) {
  const reference = body === "Reference";
  const name = body.toLowerCase();
  const [model, paths]: [
    { scene: T.Group },
    { meridians: Lines; positions?: Record<string, number[]> },
  ] = await Promise.all([
    new GLTFLoader().loadAsync(reference ? "/skin.glb" : "/" + name + ".glb"),
    fetch(reference ? "/meridians.json" : "/" + name + ".json").then((r) =>
      r.json(),
    ),
  ]);
  const points = sourcePoints.map((p) =>
    paths.positions ? { ...p, pos: paths.positions[p.id] } : p,
  );
  const byId = new Map(points.map((p) => [p.id, p]));
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = true;
  controls.minZoom = 1;
  controls.maxZoom = 15;
  controls.rotateSpeed = 0.65;
  const skin = model.scene.children[0] as T.Mesh;
  // Smooth the central pelvic detail for a neutral teaching mannequin.
  if (reference) {
    const vertices = skin.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = Math.abs(vertices.getX(i)),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      if (x < 55 && y > 695 && y < 850 && z > 32) {
        const weight =
          (1 - T.MathUtils.smoothstep(x, 28, 55)) *
          T.MathUtils.smoothstep(y, 695, 740) *
          (1 - T.MathUtils.smoothstep(y, 810, 850));
        vertices.setZ(
          i,
          T.MathUtils.lerp(z, Math.min(z, 57 + (y - 740) * 0.16), weight),
        );
      }
    }
    skin.geometry.computeVertexNormals();
  }
  // Write the nearest skin depth first so the far-side channels stay hidden.
  const depth = new T.Mesh(
    skin.geometry,
    new T.MeshBasicMaterial({
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: 3,
      polygonOffsetFactor: 0.1,
    }),
  );
  depth.matrix.copy(skin.matrixWorld);
  depth.matrixAutoUpdate = false;
  skin.material = frostedGlass();
  skin.renderOrder = -1;
  const shadows = footShadows();
  scene.add(
    depth,
    model.scene,
    shadows.group,
    new T.HemisphereLight(0xedffff, 0x42637a, 1.35),
  );
  const key = new T.DirectionalLight(0xffffff, 2);
  key.position.set(-3, 5, 4);
  camera.add(key);
  scene.add(camera);
  const sphere = new T.SphereGeometry(1, 16, 12);
  const marker = new T.Mesh(
    sphere,
    new T.MeshBasicMaterial({ color: 0xffffff, depthTest: true }),
  );
  marker.renderOrder = 5;
  const ring = new T.Mesh(
    sphere,
    new T.MeshBasicMaterial({ color: 0x06596c, depthTest: true }),
  );
  ring.renderOrder = 4;
  scene.add(marker, ring);
  const layers = channels.map(([id, , color]) => {
    const material = new T.MeshBasicMaterial({ color, transparent: true });
    const bead = new T.MeshPhongMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.32,
      specular: 0xcfffff,
      shininess: 22,
      transparent: true,
    });
    const glow = new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.22,
    });
    const members = points.filter((p) => p.meridian === id);
    const dots = new T.InstancedMesh(sphere, bead, members.length);
    dots.renderOrder = 2;
    scene.add(dots);
    Object.values(paths.meridians[id].lines)
      .flat()
      .filter((line) => line.points.length > 1)
      .forEach((line) => {
        const curve = new T.CatmullRomCurve3(
          line.points.map((v) => new T.Vector3().fromArray(v)),
        );
        const tube = new T.Mesh(
          new T.TubeGeometry(curve, line.points.length * 2, 1.85, 7, false),
          material,
        );
        const halo = new T.Mesh(
          new T.TubeGeometry(curve, line.points.length, 4.5, 6, false),
          glow,
        );
        tube.renderOrder = 1;
        scene.add(tube, halo);
      });
    return { id, material, dots, members, bead, glow };
  });
  let active = "",
    focused: Point | undefined;
  function draw() {
    canvas.dataset.zoomed = String(camera.zoom > 1);
    const unit =
      (camera.top - camera.bottom) / canvas.clientHeight / camera.zoom;
    for (const { dots, members, id } of layers) {
      const size = Math.max(3.4, unit * (id === active ? 4 : 3.1));
      members.forEach((p, i) =>
        dots.setMatrixAt(
          i,
          new T.Matrix4()
            .makeScale(size, size, size)
            .setPosition(new T.Vector3().fromArray(p.pos)),
        ),
      );
      dots.instanceMatrix.needsUpdate = true;
    }
    shadows.group.visible =
      camera.zoom <= 1 && Math.abs(camera.position.y - controls.target.y) < 500;
    pulse.hidden = true;
    marker.visible = ring.visible = !!focused;
    if (focused) {
      marker.position.fromArray(focused.pos);
      ring.position.copy(marker.position);
      const forward = camera.position.clone().sub(controls.target).normalize();
      ring.position.addScaledVector(forward, 3);
      marker.position.addScaledVector(forward, 3 + unit * 5);
      marker.scale.setScalar(unit * 5);
      ring.scale.setScalar(unit * 9);
    }
    renderer.render(scene, camera);
    if (focused) {
      const pos = ring.position.clone().project(camera);
      ray.setFromCamera(new T.Vector2(pos.x, pos.y), camera);
      const surface = ray.intersectObject(skin)[0];
      if (
        Math.abs(pos.x) < 1 &&
        Math.abs(pos.y) < 1 &&
        (!surface ||
          surface.distance + 2 >= ray.ray.origin.distanceTo(ring.position))
      ) {
        pulse.style.left = ((pos.x + 1) * canvas.clientWidth) / 2 + "px";
        pulse.style.top = ((1 - pos.y) * canvas.clientHeight) / 2 + "px";
        pulse.hidden = false;
      }
    }
  }
  function orient(target: T.Vector3, direction: T.Vector3, zoom: number) {
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction.normalize(), 2600);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function home(back = false) {
    orient(new T.Vector3(0, 855, 0), new T.Vector3(0, 0, back ? -1 : 1), 1);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.top = Math.max(925, (390 * h) / w);
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    draw();
  }
  home();
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change", draw);
  const start = new T.Vector2(),
    ray = new T.Raycaster();
  function down(e: PointerEvent) {
    start.set(e.clientX, e.clientY);
  }
  function pick(e: PointerEvent) {
    if (start.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 5) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    let distance = 16,
      hit: Point | undefined;
    for (const p of points) {
      if (active && active !== p.meridian) continue;
      const v = new T.Vector3().fromArray(p.pos).project(camera);
      const d = Math.hypot(
        ((v.x + 1) * w) / 2 - e.offsetX,
        ((1 - v.y) * h) / 2 - e.offsetY,
      );
      if (d >= distance) continue;
      ray.setFromCamera(new T.Vector2(v.x, v.y), camera);
      const surface = ray.intersectObject(skin)[0];
      if (
        surface &&
        surface.distance + 6 <
          ray.ray.origin.distanceTo(new T.Vector3().fromArray(p.pos))
      )
        continue;
      hit = p;
      distance = d;
    }
    if (hit) select(hit);
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", pick);
  return {
    home,
    zoom(factor: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 1, 15);
      camera.updateProjectionMatrix();
      draw();
    },
    show(id: string, p?: Point) {
      active = id;
      p = p && byId.get(p.id);
      focused = p;
      for (const layer of layers) {
        const faded = !!id && id !== layer.id;
        layer.material.opacity = layer.bead.opacity = faded ? 0.1 : 1;
        layer.glow.opacity = faded ? 0 : id ? 0.44 : 0.22;
      }
      if (!p) {
        home(id === "BL" || id === "SI" || id === "TE");
        return;
      }
      const target = new T.Vector3().fromArray(p.pos);
      const { position, normal } = skin.geometry.attributes;
      let nearest = Infinity,
        direction = new T.Vector3();
      for (let i = 0; i < position.count; i++) {
        const d = target.distanceToSquared(
          new T.Vector3().fromBufferAttribute(position, i),
        );
        if (d < nearest) {
          nearest = d;
          direction.fromBufferAttribute(normal, i);
        }
      }
      orient(target, direction, 5);
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", pick);
      shadows.map.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
export default function Viewer({
  body,
  active,
  point,
  onSelect,
}: {
  body: Body;
  active: string;
  point?: Point;
  onSelect: (p: Point) => void;
}) {
  const pulse = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<Awaited<ReturnType<typeof createView>>>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let stale = false;
    const element = canvas.current!;
    const halo = pulse.current!;
    const pending = Promise.resolve().then(() =>
      stale ? undefined : createView(element, halo, body, onSelect),
    );
    pending
      .then((v) => {
        if (!stale) setView(v);
      })
      .catch((e) => {
        console.error(e);
        setError(true);
      });
    return () => {
      stale = true;
      pending.then(
        (v) => v?.dispose(),
        () => {},
      );
    };
  }, [onSelect, body]);
  useEffect(() => view?.show(active, point), [view, active, point]);
  return (
    <section className="viewer" aria-label="3D atlas">
      <canvas
        ref={canvas}
        aria-label="Interactive body with acupressure points"
        data-model={body}
        data-ready={!!view}
      />
      <div ref={pulse} hidden className="pulse" aria-hidden="true" />
      {!view && (
        <div className="loading">
          {error
            ? "3D unavailable. Use the meridian list to explore points."
            : "Loading atlas…"}
        </div>
      )}
      <div className="tools">
        {(
          [
            [Plus, "Zoom in", () => view?.zoom(1.4)],
            [Minus, "Zoom out", () => view?.zoom(1 / 1.4)],
            [RotateCcw, "Reset view", () => view?.home()],
          ] as const
        ).map(([Icon, label, action]) => (
          <button key={label} aria-label={label} title={label} onClick={action}>
            <Icon size={19} />
          </button>
        ))}
      </div>
      {body !== "Reference" && (
        <div className="estimate">Estimated point locations</div>
      )}
      <div className="hint">
        <Rotate3D size={18} />
        Drag to rotate <span /> <span className="scroll">Scroll to zoom</span>
        <span className="pinch">Pinch to zoom</span>
      </div>
    </section>
  );
}
