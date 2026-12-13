import * as T from "three";

// View-space softboxes keep the highlights readable as the camera orbits.
// The canvas composites the translucent surface over the alpine backdrop.
export function frostedGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 viewNormal;
      void main() {
        viewNormal = normalMatrix * normal;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      varying vec3 viewNormal;
      void main() {
        vec3 n = normalize(viewNormal);
        float edge = 1. - clamp(n.z, 0., 1.);
        float key = dot(n, normalize(vec3(-.6, .8, .48)));
        float diffuse = smoothstep(-.75, 1., key);
        float reflection = pow(max(0., dot(n, normalize(vec3(-.52, .5, 1.)))), 16.);
        float rim = smoothstep(.46, .98, edge);
        vec3 tint = mix(vec3(.038, .21, .31), vec3(.56, .88, .92), diffuse);
        tint = mix(tint, vec3(.025, .29, .39), .68 * smoothstep(.05,.62,edge));
        tint += .42 * reflection + vec3(.58,.73,.78) * rim;
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
        gl_FragColor = vec4(tint + .035 * (grain - .5), .73 + .25 * edge);
        #include <colorspace_fragment>
      }`,
  });
}

export function footShadows() {
  const image = document.createElement("canvas");
  image.width = image.height = 128;
  const ctx = image.getContext("2d")!;
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "#16465e");
  fade.addColorStop(0.42, "#16465e77");
  fade.addColorStop(1, "#16465e00");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  const group = new T.Group();
  for (const x of [-92, 0, 92]) {
    const shadow = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        opacity: x ? 0.48 : 0.23,
      }),
    );
    shadow.position.set(x, 1, 24);
    shadow.scale.set(x ? 215 : 650, x ? 39 : 88, 1);
    shadow.renderOrder = -2;
    group.add(shadow);
  }
  return { group, map };
}
