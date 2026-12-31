# BẢN THỬ. Mở file của rig.mjs trong Blender, đặt keyframe cho 5 động tác, lưu .blend và xuất .glb có sẵn animation.
# Xong chạy tiếp finish.mjs (bộ xuất glTF của Blender 5.2 không ghi được chuyển động khẩu hình nằm trong NLA).
# Chạy: python scripts/character-test/animate.py /tmp/rig.glb <thư mục ra>   (python có gói bpy 5.2)
import bpy, sys, os, json
import numpy as np
from mathutils import Matrix, Vector
from bpy_extras import anim_utils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import motion as M

src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene; sc.render.fps = M.FPS; arm = next(o for o in sc.objects if o.type == "ARMATURE"); arm.name = "SuperChibi_Rig"; bones = arm.data.bones
for o in list(sc.objects):
    if o.type == "MESH" and not o.find_armature(): bpy.data.objects.remove(o)
C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # glTF -> Blender
AW = np.array(arm.matrix_world); order = [b.name for b in bones if not b.parent] ; i = 0
while i < len(order): order += [c.name for c in bones[order[i]].children]; i += 1
M0 = {n: np.array(bones[n].matrix_local) for n in order}; rest = {n: C.T @ (AW @ M0[n])[:3, 3] for n in order}
assert np.allclose(AW, np.eye(4), atol=1e-5), AW
rig = M.Rig(order, {n: bones[n].parent.name if bones[n].parent else None for n in order}, rest)

# màu: vật liệu nhân màu vẽ sẵn trên model
TINT = dict(skin="#FFD9C2", top="#F6ADC6", bottom="#7d9bc6", hair="#5B3A33", shoes="#fbfaf7", bag="#3c4a5c", fixed="#ffffff", eye="#ffffff")
lin = lambda h: [(lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(int(h[k:k + 2], 16) / 255) for k in (1, 3, 5)]
for m in bpy.data.materials:
    name = m.name.split(".")[0]
    if name not in TINT: continue
    nt = m.node_tree; bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1
    vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Color"; mix.inputs[7].default_value = (*lin(TINT[name]), 1); nt.links.new(vc.outputs[0], mix.inputs[6]); nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"]); m.diffuse_color = (*lin(TINT[name]), 1)

faces = [o for o in sc.objects if o.type == "MESH" and o.data.shape_keys]
def curve(owner, action, slot, path, idx, x, y):
    bag = anim_utils.action_ensure_channelbag_for_slot(action, slot); f = bag.fcurves.new(path, index=idx); f.keyframe_points.add(len(x)); co = np.empty(len(x) * 2); co[::2] = x; co[1::2] = y
    f.keyframe_points.foreach_set("co", co); f.keyframe_points.foreach_set("interpolation", np.full(len(x), 1, np.int32)); f.update()
def track(owner, action, slot, name):
    ad = owner.animation_data; t = ad.nla_tracks.new(); t.name = name; s = t.strips.new(name, 0, action); s.action_slot = slot; t.mute = True
def slot_of(owner, action):
    ad = owner.animation_data or owner.animation_data_create(); ad.action = action; s = action.slots.new(owner.id_type, owner.name); ad.action_slot = s; return s
info, lips = {}, {}
for b in arm.pose.bones: b.rotation_mode = "QUATERNION"
for name in M.CLIPS:
    frames, looks, short = M.bake(rig, name); n = len(frames); x = np.arange(n); act = bpy.data.actions.new(name); act.use_fake_user = True; slot = slot_of(arm, act); q = {b: [] for b in order}; loc = {b: [] for b in ("hips", "chest")}
    D = []
    for F in frames:
        d = {}
        for b in order: R, p = F[b]; m = np.eye(4); m[:3, :3] = C @ R @ C.T; m[:3, 3] = C @ (p * M.S) - m[:3, :3] @ M0[b][:3, 3]; d[b] = m
        for b in order:
            par = rig.parents[b]; rel = d[b] if par is None else np.linalg.inv(d[par]) @ d[b]; basis = Matrix(np.linalg.inv(M0[b]) @ rel @ M0[b]); w = basis.to_quaternion()
            if q[b] and q[b][-1].dot(w) < 0: w.negate()
            q[b].append(w)
            if b in loc: loc[b].append(basis.to_translation())
    for b in order:
        a = np.array([tuple(w) for w in q[b]])
        for k in range(4): curve(arm, act, slot, f'pose.bones["{b}"].rotation_quaternion', k, x, a[:, k])
    for b in loc:
        a = np.array([tuple(w) for w in loc[b]])
        for k in range(3): curve(arm, act, slot, f'pose.bones["{b}"].location', k, x, a[:, k])
    track(arm, act, slot, name)
    lips[name] = [[round(float(l[k]), 4) for k in ("blink", "aa", "ee", "oo")] for l in looks]
    for o in faces:
        keys = o.data.shape_keys; ka = bpy.data.actions.new(f"{name}_{o.name}"); ka.use_fake_user = True; ks = slot_of(keys, ka)
        for s in ("blink", "aa", "ee", "oo"): curve(keys, ka, ks, f'key_blocks["{s}"].value', 0, x, np.array([l[s] for l in looks]))
        track(keys, ka, ks, name)
    info[name] = dict(seconds=round((n - 1) / M.FPS, 4), loop=M.CLIPS[name][2], speed=round(M.speed({"Walking": "walk", "Running": "run"}[name], rig, (n - 1) / M.FPS) if name in ("Walking", "Running") else 0, 4)); print(name, n, "khung, chân hụt %.1f mm" % (short * 1000), flush=True)
info["Jump"].update(off=round(M.JUMP["off"] * rig.pace["Jump"], 4), land=round(M.JUMP["land"] * rig.pace["Jump"], 4)); info["Walking"].update(stance=M.GAIT["walk"]["stance"]); info["Running"].update(stance=M.GAIT["run"]["stance"])
json.dump(lips, open(f"{dst}/face.json", "w")); json.dump(info, open(f"{dst}/clips.json", "w"), indent=1)
for owner in [arm, *[o.data.shape_keys for o in faces]]: owner.animation_data.action = None

bpy.ops.export_scene.gltf(filepath=f"{dst}/super-chibi-test.glb", export_format="GLB", export_animations=True, export_animation_mode="NLA_TRACKS", export_vertex_color="MATERIAL", export_morph=True, export_morph_normal=False, export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_texcoords=False, export_extras=False)
# trong file .blend: hiện sẵn một bộ đồ và động tác đứng yên
SHOW = {"skin_head", "skin_hand", "skin_arm", "skin_calf", "face_f", "f_top_tshirt", "f_bottom_denim", "f_shoes_sneaker", "f_back_medium", "f_bangs_air"}
for o in sc.objects:
    if o.type == "MESH": o.hide_viewport = o.hide_render = o.name not in SHOW
for owner in [arm, *[o.data.shape_keys for o in faces]]:
    ad = owner.animation_data
    for t in ad.nla_tracks: t.mute = t.name != "Walking"
sc.frame_start, sc.frame_end = 0, round(info["Walking"]["seconds"] * M.FPS) - 1
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f"{dst}/super-chibi-test.blend"), compress=True)
print("xong", {f: os.path.getsize(f"{dst}/{f}") // 1024 for f in os.listdir(dst)})
