# -*- coding: utf-8 -*-
"""glb の中の絵を、別の PNG と差し替える。形・骨・動き・材質の設定はそのまま（Blender で書き出し直さない）。
   Meshy の glb は、骨入りの本体と、歩き・走りのファイルが別々で、どれも同じ絵を 1 枚持っている。
   絵だけ直した時に、3 つとも同じように差し替えるために作った（2026年9月29日、redcrotch.py の絵）。
   --noemissive：材質の「光る絵」（emissiveTexture）を外し、光る色（emissiveFactor）を 0 にする。
     Meshy の骨入れの glb は、色の絵を光る絵にも入れて光る色を白にしていて、three.js で表示すると白く飛んだ
   実行: python glbimage.py 入力.glb 出力.glb 絵.png [絵の番号 0] [--noemissive]
         （Blender の python でも、ふつうの python でも動く。標準の機能だけ）"""
import json, struct, sys
a = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
NOEM = '--noemissive' in a
if NOEM: a.remove('--noemissive')
SRC, DST, PNG = a[0], a[1], a[2]
IDX = int(a[3]) if len(a) > 3 else 0
raw = open(SRC, 'rb').read(); off = 12; ck = []
while off < len(raw):
    ln, ty = struct.unpack_from('<II', raw, off); off += 8; ck.append((ty, raw[off:off+ln])); off += ln
J = json.loads(next(d for t, d in ck if t == 0x4E4F534A).decode('utf-8'))
BIN = next(d for t, d in ck if t == 0x004E4942)
img = J['images'][IDX]; bvi = img['bufferView']
new = open(PNG, 'rb').read()
# バッファの中身を、絵の bufferView だけ差し替えて詰め直す（ほかの bufferView は順に並べ直し、4 バイトにそろえる）
order = sorted(range(len(J['bufferViews'])), key=lambda i: J['bufferViews'][i].get('byteOffset', 0))
out = bytearray()
for i in order:
    bv = J['bufferViews'][i]
    data = new if i == bvi else BIN[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
    while len(out) % 4: out += b'\x00'
    bv['byteOffset'] = len(out); bv['byteLength'] = len(data); out += data
while len(out) % 4: out += b'\x00'
J['buffers'][0]['byteLength'] = len(out)
img['mimeType'] = 'image/png'
if NOEM:
    for m in J.get('materials', []):
        m.pop('emissiveTexture', None); m['emissiveFactor'] = [0, 0, 0]
js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(DST, 'wb').write(glb)
print("GI 絵 %d（%s）を %d バイトの PNG に差し替え%s  書き出し %s" % (IDX, img.get('name'), len(new), "・光る絵を外した" if NOEM else "", DST))
