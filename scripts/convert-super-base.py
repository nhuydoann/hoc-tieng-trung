# Chuyển "Chibi Base Mesh" (Eswaran, CC BY 4.0) từ file OBJ thành scripts/character/super-mesh.ts
# https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159
# Chạy: python3 -I scripts/convert-super-base.py duong/dan/Chibi_hp.obj
import base64, struct, sys, pathlib

V, F = [], []
for line in open(sys.argv[1]):
    s = line.split()
    if not s:
        continue
    if s[0] == "v":
        V.append([float(x) for x in s[1:4]])
    elif s[0] == "f":
        F.append([int(t.split("/")[0]) - 1 for t in s[1:]])

used = sorted({i for f in F for i in f})
index = {old: new for new, old in enumerate(used)}
low = min(V[i][1] for i in used)
scale = 2.4 / (max(V[i][1] for i in used) - low)  # cao 2.4, chân chạm đất
positions = []
for i in used:
    x, y, z = V[i]
    positions += [round(x * scale * 8192), round((y - low) * scale * 8192), round(z * scale * 8192)]
triangles = []
for f in F:
    for k in range(1, len(f) - 1):
        triangles += [index[f[0]], index[f[k]], index[f[k + 1]]]

pack = lambda code, values: base64.b64encode(struct.pack("<%d%s" % (len(values), code), *values)).decode()
out = pathlib.Path(__file__).resolve().parent.parent / "scripts/character/super-mesh.ts"
out.write_text(
    "// TỰ ĐỘNG TẠO bởi scripts/convert-super-base.py, không sửa bằng tay.\n"
    '// "Chibi Base Mesh" của Eswaran, giấy phép CC BY 4.0 (đã đổi kích thước; base.ts hạ tay xuống).\n'
    f'export const POSITIONS = "{pack("h", positions)}"; // Int16, chia 8192\n'
    f'export const TRIANGLES = "{pack("H", triangles)}"; // Uint16\n'
)
print(len(used), "điểm,", len(triangles) // 3, "tam giác,", out.stat().st_size, "byte")
