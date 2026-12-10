# 使い方: blender -b --factory-startup -P view.py -- in.glb out.png "Action:f1,f2;Action2:f1" "az1,az2" [size] [ymin ymax] 
import bpy, sys, math, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
import os
src, out, spec, azs = a[0], os.path.abspath(a[1]), a[2], [float(v) for v in a[3].split(",")]
size = int(a[4]) if len(a) > 4 else 420
ymin = float(a[5]) if len(a) > 5 else -0.02
ymax = float(a[6]) if len(a) > 6 else 1.34
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    for m in o.data.materials:
        nt = m.node_tree; bs = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
        tex = bs.inputs['Base Color'].links[0].from_node
        em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(tex.outputs[0], em.inputs[0])
        outn = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]; nt.links.new(em.outputs[0], outn.inputs[0])
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.78, 0.82, 1)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; H = ymax - ymin; cam.data.ortho_scale = H
sc.render.resolution_x = int(size * 0.8); sc.render.resolution_y = size; cam.data.sensor_fit = 'VERTICAL'
import os, tempfile
tiles = []
rows = []
for part in spec.split(';'):
    nm, fr = part.split(':'); frames = [float(v) for v in fr.split(',')]
    act = bpy.data.actions.get(nm)
    if not arm.animation_data: arm.animation_data_create()
    arm.animation_data.action = act
    try:
        sl = act.slots[0]; arm.animation_data.action_slot = sl
    except Exception as e: pass
    for tr in list(arm.animation_data.nla_tracks): tr.mute = True
    for f in frames:
        sc.frame_set(int(f), subframe=f - int(f))
        # 腰の水平位置にカメラを合わせる
        hp = arm.matrix_world @ [pb for pb in arm.pose.bones if pb.name.endswith('Hips')][0].head
        row = []
        for az in azs:
            r = math.radians(az); d = 4
            c = mathutils.Vector((hp.x, hp.y, (ymin + ymax) / 2))
            cam.location = c + mathutils.Vector((math.sin(r) * d, -math.cos(r) * d, 0))
            cam.rotation_euler = (math.radians(90), 0, r)
            p = os.path.join(tempfile.gettempdir(), 'galv_%s_%s_%s.png' % (nm, f, az)); sc.render.filepath = p
            bpy.ops.render.render(write_still=True); row.append(p)
        rows.append(row)
import numpy as np
imgs = []
for row in rows:
    rr = []
    for p in row:
        im = bpy.data.images.load(p); w_, h_ = im.size; px = np.array(im.pixels[:], dtype=np.float32).reshape(h_, w_, 4); rr.append(px); bpy.data.images.remove(im); os.remove(p)
    imgs.append(np.concatenate(rr, axis=1))
big = np.concatenate(imgs[::-1], axis=0)
o = bpy.data.images.new('o', big.shape[1], big.shape[0]); o.pixels = big.ravel(); o.filepath_raw = out; o.file_format = 'PNG'; o.save()
print('SAVED', out, big.shape)
