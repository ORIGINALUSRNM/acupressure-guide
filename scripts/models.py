"""Run with Blender 5.3 and MPFB 2.0.18 enabled, in a fresh background session."""
from pathlib import Path
import json
import struct
import bpy
import numpy as np
from mathutils import Vector, geometry
from mathutils.bvhtree import BVHTree
from bl_ext.user_default.mpfb.services import HumanService, TargetService

PUBLIC = Path(__file__).resolve().parents[1] / "public"
CHANNELS = "LU LI ST SP HT SI BL KI PC TE GB LR".split()


def reference():
    """Read the uncompressed vertices and triangles of Acu361 v1.0.1 in mm."""
    glb = (PUBLIC / "skin.glb").read_bytes()
    size = struct.unpack_from("<I", glb, 12)[0]
    header = json.loads(glb[20:20 + size])

    def attribute(i, dtype):
        acc = header["accessors"][i]
        view = header["bufferViews"][acc["bufferView"]]
        return np.frombuffer(glb, dtype, view["byteLength"] // 4,
                             28 + size + view.get("byteOffset", 0)).reshape(-1, 3)

    return attribute(0, "<f4"), attribute(2, "<u4")


def mannequin(sex):
    details = TargetService.get_default_macro_info_dict()
    details.update(gender=1.0 if sex == "male" else 0.0, age=0.55,
                   muscle=0.62, weight=0.5, cupsize=0.42, firmness=0.5)
    human = HumanService.create_human(scale=0.1, macro_detail_dict=details)
    bpy.context.view_layer.update()
    evaluated = human.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = bpy.data.meshes.new_from_object(evaluated)
    xyz = np.array([tuple(v.co) for v in mesh.vertices])[:, [0, 2, 1]]
    xyz[:, 2] *= -1
    xyz[:, 1] -= xyz[:, 1].min()
    xyz *= 1710 / xyz[:, 1].max()
    mesh.calc_loop_triangles()
    return BVHTree.FromPolygons(xyz.tolist(), [tuple(t.vertices) for t in mesh.loop_triangles],
                               all_triangles=True)


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def fit(sex, source, faces):
    """Preserve the source pose, hands, feet and facial landmarks.
    Fit torso cross sections to the matching MPFB body in its rest pose.
    """
    target = mannequin(sex)
    female = sex == "female"
    x, y, z = source.T
    out = source.copy()
    # Match the torso axes at hips, waist, sternum and shoulders.
    heights = [800, 900, 1080, 1240, 1370, 1460]
    centers = [-34, -24, 9, -2, -24, -30]
    target_centers = [30, 22, 63, 48, 33, 23] if female else [20, 12, 35, 25, 15, 18]
    center = np.interp(y, heights, centers)
    offset = np.interp(y, heights, target_centers)
    torso = smooth(800, 930, y) * (1-smooth(1260, 1430, y))
    torso *= 1-smooth(139, 179, abs(x))
    delta = np.zeros_like(source)
    for i in np.flatnonzero(torso):
        radial = Vector((x[i], 0, z[i]-center[i]))
        hit = target.ray_cast((0, y[i], offset[i]), radial.normalized(), 230)[0]
        if hit is not None:
            error = (hit-Vector((0, y[i], offset[i]))).length - radial.length
            delta[i] = radial.normalized() * float(np.clip(error, -48, 48) * torso[i] * 0.85)
    # Smooth the displacement field only, leaving the original landmarks intact.
    a, b = faces.ravel(), faces[:, [1, 2, 0]].ravel()
    degree = np.bincount(a, minlength=len(source)).clip(min=1)
    for _ in range(5):
        for k in (0, 2):
            avg = np.bincount(a, weights=delta[b, k], minlength=len(source)) / degree
            delta[:, k] = 0.5 * (delta[:, k] + avg)
    out += delta
    # Blend from the MPFB hip widths to the source knee and arm pose.
    hip = smooth(420, 810, y) * (1-smooth(840, 1060, y)) * (1-smooth(180, 218, abs(x)))
    out[:, 0] += x * hip * (0.085 if female else 0.018)
    shoulder = smooth(940, 1300, y) * (1-smooth(1410, 1500, y))
    out[:, 0] += x * shoulder * (-0.105 if female else 0.035)
    # Smooth central pelvic detail for the porcelain teaching mannequin.
    w = (1-smooth(28, 55, abs(x))) * smooth(695, 740, y) * (1-smooth(810, 850, y))
    profile = 16 + 56 * smooth(708, 820, y) - 0.004 * x*x
    out[:, 2] -= w * np.maximum(0, out[:, 2] - profile)
    patch = np.flatnonzero(w * smooth(0, 35, z))
    for _ in range(24):
        mean = np.bincount(a, weights=out[b, 2], minlength=len(source)) / degree
        out[patch, 2] += 0.55 * w[patch] * (mean[patch] - out[patch, 2])
    return out


def remap(sex, source, faces, tree, fitted):
    vertices = [Vector(p) for p in fitted]
    original = [Vector(p) for p in source]
    surface = BVHTree.FromPolygons(vertices, faces.tolist(), all_triangles=True)

    def project(pos, lift=0):
        foot, _, face, _ = tree.find_nearest(Vector(pos))
        a, b, c = faces[face]
        v = geometry.barycentric_transform(foot, original[a], original[b], original[c],
                                            vertices[a], vertices[b], vertices[c])
        p, normal, _, distance = surface.find_nearest(v)
        if not lift and distance > 0.05:
            raise ValueError((pos, distance))
        return [round(value, 3) for value in p + normal * lift]

    points = json.loads((PUBLIC / "points.json").read_text())["points"]
    sites = {p["id"]: project(p["pos"]) for p in points if p["meridian"] in CHANNELS}
    assert len(sites) == 618
    paths = json.loads((PUBLIC / "meridians.json").read_text())["meridians"]
    lines = {}
    for key in CHANNELS:
        lines[key] = paths[key]
        for segments in lines[key]["lines"].values():
            for segment in segments:
                segment["points"] = [project(v, 1.15) for v in segment["points"]]
    data = dict(positions=sites, meridians=lines, license="CC-BY-SA-4.0")
    (PUBLIC / f"{sex}.json").write_text(json.dumps(data, separators=(",", ":")))


def export(sex, fitted, faces):
    mesh = bpy.data.meshes.new(sex)
    mesh.from_pydata([(x, -z, y) for x, y, z in fitted], [], faces.tolist())
    mesh.update()
    assert not mesh.validate(), "Unexpected invalid mesh"
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(sex, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=str(PUBLIC / f"{sex}.glb"), export_format="GLB",
                              use_selection=True, export_animations=False, export_materials="NONE",
                              export_copyright="Adapted from Acu361, Z-Anatomy and BodyParts3D. CC BY-SA 4.0. See ATTRIBUTIONS.md.")


source, faces = reference()
# The original index buffer contains 20 repeated triangles. Keep the first winding.
_, unique = np.unique(np.sort(faces, axis=1), axis=0, return_index=True)
faces = faces[np.sort(unique)]
tree = BVHTree.FromPolygons(source.tolist(), faces.tolist(), all_triangles=True)
for sex in ("male", "female"):
    fitted = fit(sex, source, faces)
    remap(sex, source, faces, tree, fitted)
    export(sex, fitted, faces)
