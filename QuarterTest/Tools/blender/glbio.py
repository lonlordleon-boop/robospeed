# glb を Blender を通さずに読む・書き戻す（頂点の数や並びを変えない）
import struct, json, numpy as np, os, tempfile
def load(path):
    b = bytearray(open(path, 'rb').read()); jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(bytes(b[20:20 + jl]).decode('utf8')); base = 20 + jl + 8
    return b, j, base
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(b, j, base, k):
    a = j['accessors'][k]; bv = j['bufferViews'][a['bufferView']]
    off = base + bv.get('byteOffset', 0) + a.get('byteOffset', 0); n = NC[a['type']]
    assert not bv.get('byteStride') or bv['byteStride'] == np.dtype(CT[a['componentType']]).itemsize * n
    return np.frombuffer(b, dtype=CT[a['componentType']], count=a['count'] * n, offset=off).reshape(a['count'], n), off
def image(b, j, base, idx):
    import bpy
    im = j['images'][idx]; bv = j['bufferViews'][im['bufferView']]; o = base + bv.get('byteOffset', 0)
    p = os.path.join(tempfile.gettempdir(), 'glbio_img_%d.png' % idx); open(p, 'wb').write(bytes(b[o:o + bv['byteLength']]))
    bi = bpy.data.images.load(p); w, h = bi.size; px = np.array(bi.pixels[:], dtype=np.float32).reshape(h, w, 4)
    return px   # 行 0 が下（Blender）。glTF の v は上が 0
def sample(px, uv):
    h, w = px.shape[:2]; x = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int); y = np.clip((1.0 - (uv[:, 1] % 1.0)) * h, 0, h - 1).astype(int)
    return px[y, x, :3]
