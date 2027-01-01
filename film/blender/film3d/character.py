"""
film3d.character — THE SIGNATURE RIGGED 3D STICK-MAN.
Builds "The Advisor": a matte-ink figure with a bone-paper face, brass
round glasses and a brass tie, on a proper IK armature (hands + feet
targets), with a pose/keyframe API that handles anticipation, squash &
stretch, follow-through and overlapping action.

Conventions: character faces -Y (the default camera sits at -Y), Z up.
"""
import bpy
import math
import os
from mathutils import Vector, Quaternion, Matrix
from . import style

D2R = math.pi / 180.0

# ── the skeleton spec (head, tail) in world units (figure ≈ 1.72 m) ──────────
BONES = {
    "root":      ((0, 0, 0.00), (0, 0, 0.12)),
    "hips":      ((0, 0, 0.92), (0, 0, 1.02)),
    "spine":     ((0, 0, 1.02), (0, 0, 1.14)),
    "chest":     ((0, 0, 1.14), (0, 0, 1.34)),
    "neck":      ((0, 0, 1.34), (0, 0, 1.42)),
    "head":      ((0, 0, 1.42), (0, 0, 1.72)),
    "shoulder.L": ((0.03, 0, 1.30), (0.19, 0, 1.30)),
    "upper_arm.L": ((0.19, 0, 1.30), (0.22, -0.03, 1.03)),
    "forearm.L": ((0.22, -0.03, 1.03), (0.23, -0.11, 0.79)),
    "hand.L":    ((0.23, -0.11, 0.79), (0.23, -0.15, 0.69)),
    # the index finger of the pointing hand: a child of hand.L along the hand bone's axis. At rest it is
    # retracted inside the hand sphere (a fist); key_finger() slides it out (location along the bone)
    "finger.L":  ((0.23, -0.13, 0.74), (0.23, -0.1415, 0.7112)),
    "shoulder.R": ((-0.03, 0, 1.30), (-0.19, 0, 1.30)),
    "upper_arm.R": ((-0.19, 0, 1.30), (-0.22, -0.03, 1.03)),
    "forearm.R": ((-0.22, -0.03, 1.03), (-0.23, -0.11, 0.79)),
    "hand.R":    ((-0.23, -0.11, 0.79), (-0.23, -0.15, 0.69)),
    "thigh.L":   ((0.10, 0, 0.90), (0.11, -0.03, 0.50)),
    "shin.L":    ((0.11, -0.03, 0.50), (0.11, 0.02, 0.09)),
    "foot.L":    ((0.11, 0.02, 0.09), (0.11, -0.20, 0.04)),
    "thigh.R":   ((-0.10, 0, 0.90), (-0.11, -0.03, 0.50)),
    "shin.R":    ((-0.11, -0.03, 0.50), (-0.11, 0.02, 0.09)),
    "foot.R":    ((-0.11, 0.02, 0.09), (-0.11, -0.20, 0.04)),
    # IK targets (non-deform), rest at the hand / foot positions
    "hand_ik.L": ((0.23, -0.11, 0.79), (0.23, -0.21, 0.79)),
    "hand_ik.R": ((-0.23, -0.11, 0.79), (-0.23, -0.21, 0.79)),
    "foot_ik.L": ((0.11, 0.02, 0.09), (0.11, -0.08, 0.09)),
    "foot_ik.R": ((-0.11, 0.02, 0.09), (-0.11, -0.08, 0.09)),
    # pole targets: knees bend FORWARD (-Y), elbows bend OUTWARD/BACK (+x for .L)
    "knee_pole.L":  ((0.11, -0.70, 0.50), (0.11, -0.80, 0.50)),
    "knee_pole.R":  ((-0.11, -0.70, 0.50), (-0.11, -0.80, 0.50)),
    "elbow_pole.L": ((0.70, 0.25, 1.05), (0.80, 0.25, 1.05)),
    "elbow_pole.R": ((-0.70, 0.25, 1.05), (-0.80, 0.25, 1.05)),
}
PARENT = {
    "hips": "root", "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck",
    "shoulder.L": "chest", "upper_arm.L": "shoulder.L", "forearm.L": "upper_arm.L", "hand.L": "forearm.L",
    "shoulder.R": "chest", "upper_arm.R": "shoulder.R", "forearm.R": "upper_arm.R", "hand.R": "forearm.R",
    "finger.L": "hand.L",
    "thigh.L": "hips", "shin.L": "thigh.L", "foot.L": "shin.L",
    "thigh.R": "hips", "shin.R": "thigh.R", "foot.R": "shin.R",
    "hand_ik.L": "root", "hand_ik.R": "root", "foot_ik.L": "root", "foot_ik.R": "root",
    "knee_pole.L": "root", "knee_pole.R": "root", "elbow_pole.L": "root", "elbow_pole.R": "root",
}
CONNECTED = {"spine", "chest", "neck", "head", "upper_arm.L", "forearm.L", "hand.L",
             "upper_arm.R", "forearm.R", "hand.R", "shin.L", "foot.L", "shin.R", "foot.R"}
NON_DEFORM = {"root", "hand_ik.L", "hand_ik.R", "foot_ik.L", "foot_ik.R",
               "knee_pole.L", "knee_pole.R", "elbow_pole.L", "elbow_pole.R"}


def _mid(a, b, t=0.5):
    return tuple(Vector(a).lerp(Vector(b), t))


# ── the pointing hand ─────────────────────────────────────────────────────────
HAND_R, HAND_SCALE = 0.052, (1, 1.25, 0.9)    # the hand sphere (a fist)
FINGER_R = 0.35 * HAND_R                       # index finger radius (slimmer than the fist)
_H, _T = Vector(BONES["hand.L"][0]), Vector(BONES["hand.L"][1])
HAND_C = (_H + _T) / 2                         # the sphere's centre
HAND_U = (_T - _H).normalized()                # the hand bone's axis = the aim direction
# the sphere's radius along its own axis (it is an ellipsoid)
HAND_R_AXIS = 1.0 / math.sqrt(sum((HAND_U[i] / (HAND_R * HAND_SCALE[i])) ** 2 for i in range(3)))
FINGER_BACK = 0.065                            # the retracted finger: from here behind the centre (inside the wrist cap) …
FINGER_NECK = 0.010                            # … to the tip ball's centre here ahead of it (fully inside the sphere)
# travel that puts the fingertip FINGER_REACH hand radii beyond the sphere's surface, along the axis; the capsule
# is long enough that its back end stays inside the fist at full extension (and hides in the wrist when retracted)
FINGER_REACH = 1.5
FINGER_TRAVEL = (HAND_R_AXIS + FINGER_REACH * HAND_R) - (FINGER_NECK + FINGER_R)


class Actor:
    """The built character: armature + meshes + pose API."""

    def __init__(self, name="Advisor", location=(0, 0, 0)):
        self.name = name
        self.arm = self._build_armature(name)
        self.meshes = self._build_meshes(name)
        self._build_constraints()
        self.arm.location = location
        self.face = {k: bpy.data.objects[f"{name}.{k}"] for k in ("Mouth", "Brow.L", "Brow.R", "Eye.L", "Eye.R", "Pupil.L", "Pupil.R")}
        self._idle_targets = {s: Vector(BONES[f"hand_ik.{s}"][0]) for s in ("L", "R")}
        self._idle_feet = {s: Vector(BONES[f"foot_ik.{s}"][0]) for s in ("L", "R")}
        for pb in self.arm.pose.bones:
            pb.rotation_mode = 'QUATERNION'

    # ── build ───────────────────────────────────────────────────────────────
    def _build_armature(self, name):
        arm_data = bpy.data.armatures.new(f"{name}_arm")
        arm = bpy.data.objects.new(name, arm_data)
        bpy.context.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode='EDIT')
        ebs = arm_data.edit_bones
        for bn, (h, t) in BONES.items():
            eb = ebs.new(bn)
            eb.head, eb.tail = h, t
            eb.use_deform = bn not in NON_DEFORM
        for bn, par in PARENT.items():
            ebs[bn].parent = ebs[par]
            ebs[bn].use_connect = bn in CONNECTED
        bpy.ops.object.mode_set(mode='OBJECT')
        arm_data.display_type = 'OCTAHEDRAL'
        return arm

    def _skin(self, obj, bone, extra=None):
        """Rigid skin: all verts → bone (optionally blended with a second bone)."""
        groups = {bone: 1.0} if extra is None else extra
        for bn, w in groups.items():
            vg = obj.vertex_groups.new(name=bn)
            vg.add(list(range(len(obj.data.vertices))), w, 'REPLACE')
        mod = obj.modifiers.new("Armature", 'ARMATURE')
        mod.object = self.arm
        # Parent to the armature with an identity parent-inverse so the modifier
        # evaluates in the creation frame (otherwise moving the armature object
        # detaches posed limbs from their bones).
        obj.parent = self.arm
        obj.matrix_parent_inverse = Matrix.Identity(4)
        return obj

    def _build_meshes(self, name):
        ink, paper, gilt = style.mat_ink(), style.mat_paper(), style.mat_gilt()
        pupil, white = style.mat_pupil(), style.mat_eye_white()
        walnut = style.mat_walnut()
        n = lambda k: f"{name}.{k}"
        B = BONES
        m = []
        # torso — tapered, bent between spine and chest
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.085, radius2=0.135, depth=0.36, location=(0, 0, 1.16))
        torso = bpy.context.object; torso.name = n("Torso"); style._finish(torso, ink)
        self._skin(torso, "spine", {"spine": 0.45, "chest": 0.55}); m.append(torso)
        # pelvis + neck + head
        m.append(self._skin(style.add_sphere(n("Pelvis"), (0, 0, 0.97), 0.10, ink, scale=(1, 0.8, 0.7)), "hips"))
        m.append(self._skin(style.add_capsule(n("Neck"), (0, 0, 1.30), (0, 0, 1.45), 0.045, ink), "neck"))
        m.append(self._skin(style.add_sphere(n("Head"), (0, 0, 1.575), 0.15, paper, scale=(0.92, 0.98, 1.08)), "head"))
        # face — eyes, pupils, brows, mouth, brass glasses
        for s, sx in (("L", 1), ("R", -1)):
            m.append(self._skin(style.add_sphere(n(f"Eye.{s}"), (sx * 0.058, -0.125, 1.60), 0.046, white, scale=(1, 0.55, 1)), "head"))
            m.append(self._skin(style.add_sphere(n(f"Pupil.{s}"), (sx * 0.058, -0.152, 1.60), 0.021, pupil), "head"))
            brow = style.add_cube(n(f"Brow.{s}"), (sx * 0.055, -0.135, 1.668), (0.062, 0.014, 0.013), ink, bevel=0.005)
            m.append(self._skin(brow, "head"))
            bpy.ops.mesh.primitive_torus_add(major_radius=0.056, minor_radius=0.005, location=(sx * 0.058, -0.138, 1.60), rotation=(math.pi / 2, 0, 0))
            ring = bpy.context.object; ring.name = n(f"Glasses.{s}"); style._finish(ring, gilt)
            m.append(self._skin(ring, "head"))
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.005, depth=0.02, location=(0, -0.138, 1.60), rotation=(0, math.pi / 2, 0))
        bridge = bpy.context.object; bridge.name = n("Glasses.bridge"); style._finish(bridge, gilt)
        m.append(self._skin(bridge, "head"))
        mouth = style.add_sphere(n("Mouth"), (0, -0.138, 1.505), 0.028, pupil, scale=(1.0, 0.35, 0.45))
        m.append(self._skin(mouth, "head"))
        # the brass tie — the signature
        knot = style.add_cube(n("Tie.knot"), (0, -0.145, 1.305), (0.05, 0.02, 0.04), gilt, bevel=0.006)
        m.append(self._skin(knot, "chest"))
        blade = style.add_cube(n("Tie.blade"), (0, -0.155, 1.205), (0.044, 0.016, 0.15), gilt, bevel=0.006)
        m.append(self._skin(blade, "chest"))
        # limbs (rigid capsules + joint balls), fingers, shoes
        for s in ("L", "R"):
            for bn, r in (("upper_arm", 0.036), ("forearm", 0.032), ("hand", 0.0)):
                h, t = BONES[f"{bn}.{s}"]
                if bn == "hand":
                    m.append(self._skin(style.add_sphere(n(f"Hand.{s}"), _mid(h, t), 0.052, ink, scale=(1, 1.25, 0.9)), f"hand.{s}"))
                    if s == "L":
                        # the pointing hand's index finger (cylinder + rounded tip, same ink): modelled RETRACTED
                        # inside the fist, skinned to finger.L; key_finger() extends it along the hand's axis
                        a0 = HAND_C - HAND_U * FINGER_BACK
                        t0 = HAND_C + HAND_U * FINGER_NECK
                        m.append(self._skin(style.add_capsule(n(f"Finger.{s}"), tuple(a0), tuple(t0), FINGER_R, ink), f"finger.{s}"))
                        m.append(self._skin(style.add_sphere(n(f"Fingertip.{s}"), tuple(t0), FINGER_R, ink), f"finger.{s}"))
                else:
                    m.append(self._skin(style.add_capsule(n(f"{bn}.{s}"), h, t, r, ink), f"{bn}.{s}"))
                m.append(self._skin(style.add_sphere(n(f"J_{bn}.{s}"), h, r * 1.25, ink), f"{bn}.{s}"))
            for bn, r in (("thigh", 0.042), ("shin", 0.036)):
                h, t = BONES[f"{bn}.{s}"]
                m.append(self._skin(style.add_capsule(n(f"{bn}.{s}"), h, t, r, ink), f"{bn}.{s}"))
                m.append(self._skin(style.add_sphere(n(f"J_{bn}.{s}"), h, r * 1.25, ink), f"{bn}.{s}"))
            fh, ft = BONES[f"foot.{s}"]
            m.append(self._skin(style.add_sphere(n(f"Shoe.{s}"), _mid(fh, ft, 0.45), 0.06, walnut, scale=(0.95, 2.0, 0.62)), f"foot.{s}"))
        return m

    def _build_constraints(self):
        P = self.arm.pose.bones
        self._ik = {}
        for s in ("L", "R"):
            c = P[f"forearm.{s}"].constraints.new('IK')
            c.target, c.subtarget, c.chain_count = self.arm, f"hand_ik.{s}", 2
            c.pole_target, c.pole_subtarget = self.arm, f"elbow_pole.{s}"
            c = P[f"shin.{s}"].constraints.new('IK')
            c.target, c.subtarget, c.chain_count = self.arm, f"foot_ik.{s}", 2
            c.pole_target, c.pole_subtarget = self.arm, f"knee_pole.{s}"
        self._calibrate_poles()

    def _calibrate_poles(self):
        """Find each chain's pole_angle empirically: force a strong bend, measure which
        angle pushes the middle joint toward the pole target. Robust to bone roll.
        Uses direct pose assignment (no keyframes) and restores the rest pose."""
        bpy.context.view_layer.update()
        for s in ("L", "R"):
            for tip, mid, pole, ikb in (("hand", "forearm", "elbow_pole", f"forearm.{s}"),
                                        ("foot", "shin", "knee_pole", f"shin.{s}")):
                c = self.arm.pose.bones[ikb].constraints["IK"]
                pb_t = self.arm.pose.bones[f"{tip}_ik.{s}"]
                rest_loc = pb_t.location.copy()
                root_head = self.arm.pose.bones[ikb].parent.head.copy()
                target_head = pb_t.head.copy()
                # strong bend: put the target half-way along the chain
                self._set_target_world(pb_t, f"{tip}_ik.{s}", root_head.lerp(target_head, 0.5) + self.arm.location)
                bpy.context.view_layer.update()
                pole_dir = (self.arm.pose.bones[f"{pole}.{s}"].head - root_head).normalized()
                axis = (pb_t.head - root_head).normalized()
                best, best_dot = 0.0, -9.0
                if os.environ.get("FILM3D_DEBUG"):
                    print(f"[poles] {mid}.{s} axis={tuple(round(v,2) for v in axis)} pole={tuple(round(v,2) for v in pole_dir)}")
                for k in range(-8, 8):          # pole_angle is wrapped to [-π, π]
                    ang = k * math.pi / 8
                    c.pole_angle = ang
                    bpy.context.view_layer.update()
                    off = self.arm.pose.bones[f"{mid}.{s}"].head - root_head
                    off = off - axis * off.dot(axis)          # perpendicular to the chain axis
                    d = off.normalized().dot(pole_dir) if off.length > 1e-4 else -9.0
                    if d > best_dot:
                        best, best_dot = ang, d
                    if os.environ.get("FILM3D_DEBUG"):
                        print(f"[poles] {mid}.{s} ang={ang:.3f} dot={d:.3f} off={tuple(round(v,3) for v in off)}")
                c.pole_angle = best
                pb_t.location = rest_loc
                bpy.context.view_layer.update()

    def _set_target_world(self, pb, bone, world_pos):
        pb.location = self.world_to_local(bone, world_pos)


    # ── pose API ────────────────────────────────────────────────────────────
    def rest_rot(self, bone):
        return self.arm.data.bones[bone].matrix_local.to_quaternion()

    def world_to_local(self, bone, world_pos):
        """Pose-space location that puts the bone's HEAD at world_pos (accounts for the
        armature object's own transform, so callers can work in world space)."""
        b = self.arm.data.bones[bone]
        # matrix_world is stale until a depsgraph update; the armature is never rotated/scaled,
        # so subtracting its location is exact and safe to call before any update.
        local = Vector(world_pos) - self.arm.location
        return b.matrix_local.to_3x3().inverted() @ (local - b.head_local)

    def key_target(self, f, bone, world_pos):
        pb = self.arm.pose.bones[bone]
        pb.location = self.world_to_local(bone, world_pos)
        pb.keyframe_insert("location", frame=f)

    def key_hand(self, f, side, pos): self.key_target(f, f"hand_ik.{side}", pos)
    def key_foot(self, f, side, pos): self.key_target(f, f"foot_ik.{side}", pos)

    def key_finger(self, f, side, ext):
        """Index finger (finger.L, the pointing hand): 0 = retracted inside the fist, 1 = fully extended along
        the hand bone's axis (the fingertip FINGER_REACH hand radii beyond the sphere)."""
        pb = self.arm.pose.bones[f"finger.{side}"]
        pb.location = (0, ext * FINGER_TRAVEL, 0)
        pb.keyframe_insert("location", frame=f)

    def key_rot(self, f, bone, world_euler_deg):
        """Rotate a bone by a WORLD-space euler (degrees), converted to bone space."""
        R = Quaternion((1, 0, 0), world_euler_deg[0] * D2R) @ Quaternion((0, 1, 0), world_euler_deg[1] * D2R) @ Quaternion((0, 0, 1), world_euler_deg[2] * D2R)
        r = self.rest_rot(bone)
        pb = self.arm.pose.bones[bone]
        pb.rotation_quaternion = r.inverted() @ R @ r
        pb.keyframe_insert("rotation_quaternion", frame=f)

    def key_loc(self, f, bone, world_offset):
        """Translate a bone by a WORLD-space offset from its rest head (hips bob / weight shift)."""
        rest_world = Vector(BONES[bone][0]) + self.arm.location
        self.key_target(f, bone, rest_world + Vector(world_offset))

    def key_squash(self, f, sx, sz):
        """Squash & stretch on the TORSO (spine). The legs keep their IK feet planted."""
        pb = self.arm.pose.bones["spine"]
        pb.scale = (sx, sx, sz)
        pb.keyframe_insert("scale", frame=f)

    def key_root(self, f, world_xyz):
        self.arm.location = world_xyz
        self.arm.keyframe_insert("location", frame=f)

    def key_look(self, f, target, weight=1.0, head_share=(0.25, 0.3, 0.45)):
        """Aim chest/neck/head at a world point (yaw + pitch split over the chain)."""
        self.arm.location = getattr(self, "_loc", (0, 0, 0))
        hp = Vector(BONES["head"][0]) + Vector(self._loc)
        d = (Vector(target) - hp).normalized()
        yaw = math.degrees(math.atan2(d.x, -d.y))
        pitch = -math.degrees(math.asin(max(-1, min(1, d.z))))
        for bone, share in zip(("chest", "neck", "head"), head_share):
            self.key_rot(f, bone, (pitch * share * weight, 0, yaw * share * weight))

    def key_face(self, f, mouth=0.0, brow=0.0, worry=0.0, blink=0.0):
        """mouth 0..1 open; brow -1 (frown) .. +1 (raised); worry lifts inner ends; blink 0..1."""
        mo = self.face["Mouth"]
        mo.scale = (1.0, 0.35 + 0.3 * mouth, 0.45 + 1.6 * mouth)
        mo.keyframe_insert("scale", frame=f)
        for s, sx in (("L", 1), ("R", -1)):
            b = self.face[f"Brow.{s}"]
            base = Vector((sx * 0.055, -0.135, 1.668))
            b.location = base + Vector((-sx * 0.012 * worry, 0, 0.035 * brow + 0.014 * worry))
            b.rotation_euler = (0, sx * (0.35 * brow - 0.45 * worry), 0)
            b.keyframe_insert("location", frame=f); b.keyframe_insert("rotation_euler", frame=f)
            for k in (f"Eye.{s}", f"Pupil.{s}"):
                e = self.face[k]
                e.scale = (1.0, 0.55 if k.startswith("Eye") else 1.0, 1.0 - (0.9 * blink if k.startswith("Eye") else 0.0))
                e.keyframe_insert("scale", frame=f)

    def set_location(self, loc):
        self._loc = tuple(loc)
        self.arm.location = loc

    # ── hand targets in the character's frame (so `pos` is "in front of me") ─
    def p(self, x, y, z):
        """Character-relative point: x right(+), y forward(-), z up. Adds the actor's location."""
        l = getattr(self, "_loc", (0, 0, 0))
        return (l[0] + x, l[1] + y, l[2] + z)

    @staticmethod
    def set_interpolation(arm, default='BEZIER', easing='AUTO'):
        ad = arm.animation_data
        if not ad or not ad.action:
            return
        fcurves = []
        act = ad.action
        try:
            fcurves = list(act.fcurves)
        except Exception:
            pass
        if not fcurves:  # Blender ≥ 4.4 layered actions
            for layer in act.layers:
                for strip in layer.strips:
                    for cb in strip.channelbags:
                        fcurves += list(cb.fcurves)
        for fc in fcurves:
            for kp in fc.keyframe_points:
                if kp.interpolation not in ('CONSTANT',):
                    kp.interpolation = default
                kp.easing = easing


def build(location=(0, 0, 0), name="Advisor"):
    a = Actor(name, location)
    a.set_location(location)
    return a
