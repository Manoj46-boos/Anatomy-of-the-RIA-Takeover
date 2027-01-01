"""
character_atlas.py — renders the SIGNATURE 3D CHARACTER into a sprite atlas.
The film's 2D engine draws these pre-rendered Cycles frames (RGBA, transparent
background) so every scene has a lit, shaded 3D figure at zero render cost.

  blender -b --python blender/character_atlas.py -- [--out build/figure3d] [--samples 4] [--only idle,point_0]

Clip grammar (24 fps) — the engine relies on two rules:
  * every LOOP starts and ends in the REST pose (frame 1 == frame N), so a loop can be
    entered or left from its first frame with no pop;
  * every ONE-SHOT starts in the REST pose and ends in a held pose; the engine plays it
    forward, holds, then plays it back to frame 1 before the next clip.

  name             frames  kind     yaw  what it is
  idle               48     loop     +25  breathing, weight shift, blinks
  talk               24     loop     +25  rest → talking hand beats → rest (seamless)
  hold               48     loop     +25  the letter: rest → reading → looks up → rest
  think              24     loop     +25  rest → hand to chin (hold 12) → rest
  brace              48     loop     +25  rest → both hands on the desk (hold 24) → rest
  seated             48     loop      0   seated at a table (kitchen scene; no rest phase)
  present            16     one-shot 0/+25  anticipation → open palm toward the content → settle
  point_m30 … p30    16     one-shot +25  finger aims 30/20/10/0° below … above the shoulder line
  shrug              24     one-shot 0/+25  shoulders lift, palms out
  react              16     one-shot 0/+25  impact: squash, lean back, brows up
"""
import bpy
import math
import os
import sys
import json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from film3d import style, character  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
OUT = os.path.abspath(arg("--out", os.path.join(HERE, "..", "build", "figure3d")))
ONLY = arg("--only", "")
SAMPLES = int(arg("--samples", "6"))
FPS = 24
H_PX = 640            # sprite height (2.0 m); width varies per clip
LOOP_YAW = 25         # the presenter is turned 3/4 toward the content (screen right)
W_NARROW, W_WIDE = 384, 704

# ── scene: orthographic sprite camera + key/fill/rim, all on one rig so a body
#    yaw keeps the light direction fixed relative to the viewer ───────────────
style.reset_scene()
style.world_warm(strength=0.55)
sc = bpy.context.scene
actor = character.build((0, 0, 0))
style.light_rig(target=(0, 0, 1.0), key_energy=1500, fill_ratio=0.25, rim_ratio=1.15)
bpy.ops.object.camera_add(location=(0, -7.0, 0.93), rotation=(math.pi / 2, 0, 0))
cam = bpy.context.object
cam.name = "SpriteCam"
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.0           # 2.0 m tall frame: z −0.07 … 1.93
cam.data.dof.use_dof = False
sc.camera = cam
rig = bpy.data.objects.new("SpriteRig", None)
sc.collection.objects.link(rig)
for o in (cam,) + tuple(bpy.data.objects[n] for n in ("Key", "Fill", "Rim")):
    o.parent = rig
style.set_render(res=(W_NARROW, H_PX), samples=SAMPLES, fps=FPS)
# the preset forces an opaque film — the sprite pass must come AFTER it
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '8'
sc.render.image_settings.compression = 60
try:
    sc.view_settings.view_transform = 'Standard'   # sprites are colour-matched to the 2D paper world
    sc.view_settings.look = 'None'
except Exception:
    pass
sc.view_settings.exposure = 0.0

FEET_Y = round((1 - (0 - (-0.07)) / 2.0) * H_PX)    # z=0 → 618 px
PX_PER_M = H_PX / 2.0

# a smooth paper for the face (the fibre bump only adds sprite noise)
try:
    bpy.data.objects["Advisor.Head"].data.materials[0] = style._principled("paperSmooth", "#F3EDE0", rough=0.62)
except Exception:
    pass
# the letter for the 'hold' clip — parented to the armature OBJECT (not a bone) and
# keyed from the posed hand every frame, so it travels with the hand but stays upright
letter = style.add_cube("Advisor.Letter", (0, 0, 0), (0.30, 0.004, 0.21), style.mat_paper(), bevel=0.003, rot=(math.radians(-10), 0, 0))
letter.parent = actor.arm
letter.matrix_parent_inverse = Matrix.Identity(4)
LETTER_OFF = Vector((0, -0.02, 0.11))   # letter centre relative to the holding wrist

REST_L, REST_R = (0.26, -0.10, 0.80), (-0.26, -0.10, 0.80)
FEET = {"L": (0.11, 0.02, 0.09), "R": (-0.11, 0.02, 0.09)}


def plant(a, f):
    a.key_foot(f, "L", FEET["L"]); a.key_foot(f, "R", FEET["R"])


def breath(a, f, N, amp=1.0):
    ph = math.sin(2 * math.pi * (f - 1) / N)
    a.key_squash(f, 1 - 0.008 * amp * ph, 1 + 0.012 * amp * ph)


def lerp3(p, q, t):
    return tuple(p[i] + (q[i] - p[i]) * t for i in range(3))


def clear_action():
    for ob in [actor.arm, letter] + actor.meshes + list(actor.face.values()):
        if ob.animation_data:
            ob.animation_data_clear()
    for pb in actor.arm.pose.bones:
        pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.scale = (1, 1, 1)


def head_and_chest(a, f, yaw=0, pitch=0, roll=0, chest_yaw=None):
    a.key_rot(f, "chest", (0, 0, yaw * 0.55 if chest_yaw is None else chest_yaw))
    a.key_rot(f, "head", (pitch, roll, yaw))


def rest_pose(a, f):
    plant(a, f)
    a.key_hand(f, "L", REST_L); a.key_hand(f, "R", REST_R)
    a.key_loc(f, "hips", (0, 0, 0))
    head_and_chest(a, f, 0, 0, 0, 0)
    a.key_face(f, mouth=0.0, brow=0.0)


def key_idle(a, f, N):
    ph = math.sin(2 * math.pi * (f - 1) / N)
    breath(a, f, N)
    a.key_loc(f, "hips", (0.012 * math.sin(2 * math.pi * (f - 1) / N + 1.2), 0, 0))
    a.key_hand(f, "L", (REST_L[0] + 0.008 * ph, REST_L[1], REST_L[2]))
    a.key_hand(f, "R", (REST_R[0] - 0.008 * ph, REST_R[1], REST_R[2]))
    plant(a, f)
    head_and_chest(a, f, yaw=3.5 * math.sin(2 * math.pi * (f - 1) / N + 0.6), chest_yaw=0)
    for fb in (int(N * 0.42), int(N * 0.83)):
        if f in (fb - 2, fb, fb + 2):
            a.key_face(f, blink=1.0 if f == fb else 0.0, mouth=0.0, brow=0.0)


TALK_HANDS = ((0.30, -0.24, 0.98), (0.38, -0.30, 1.12), (0.34, -0.26, 1.04), (0.36, -0.28, 1.00))


def key_talk(a, f, N):
    """rest → the talking hand rises and beats → rest (seamless loop)."""
    breath(a, f, N); plant(a, f)
    a.key_hand(f, "R", REST_R)
    if f <= 2:
        hand = REST_L; k = 0
    elif f <= 5:
        hand = lerp3(REST_L, TALK_HANDS[0], (f - 2) / 3); k = 0
    elif f <= 20:
        k = (f - 6) // 4
        hand = TALK_HANDS[k % 4]
    else:
        hand = lerp3(TALK_HANDS[(14) // 4 % 4], REST_L, (f - 20) / (N - 20)); k = 3
    a.key_hand(f, "L", hand)
    env = 0.0 if f <= 2 else 1.0 if f <= 20 else (N - f) / (N - 20)
    a.key_face(f, mouth=env * (0.25 + 0.55 * (0.5 + 0.5 * math.sin(2 * math.pi * (f - 1) / 4))), brow=0.3 * env)
    head_and_chest(a, f, yaw=4 * math.sin(2 * math.pi * k / 4) * env, chest_yaw=6 * env)


def key_present(a, f, N):
    plant(a, f); a.key_hand(f, "R", REST_R)
    if f == 1: rest_pose(a, f); breath(a, f, 8)
    elif f == 4: a.key_hand(f, "L", (0.10, -0.18, 1.02)); head_and_chest(a, f, -6, 0, 0, -6)        # anticipation
    elif f == 9: a.key_hand(f, "L", (0.64, -0.32, 1.24)); head_and_chest(a, f, 8, -2, 0, 24); a.key_loc(f, "hips", (0.03, 0, 0))
    elif f == 11: head_and_chest(a, f, 12, -3, 0, 22)                                                  # head lags the hand
    elif f == 13: a.key_hand(f, "L", (0.56, -0.28, 1.14)); head_and_chest(a, f, 10, -2, 0, 20)
    elif f == 16: a.key_hand(f, "L", (0.58, -0.28, 1.17)); head_and_chest(a, f, 10, -2, 0, 20); a.key_loc(f, "hips", (0.03, 0, 0)); breath(a, f, 8)


def aim_hand(a, aims):
    """Second pass for the point clips, run once every pose key is in place: rotate hand.L so that its axis —
    and with it the index finger — points along the aim direction on each frame. The hand is the child of the
    IK-driven forearm, so its pose rotation only has a known meaning relative to the forearm's EVALUATED pose
    (a world-space rotation keyed without it ends up off the aim by tens of degrees)."""
    for f, d in aims.items():
        bpy.context.scene.frame_set(f)
        bpy.context.view_layer.update()
        pb = a.arm.pose.bones["hand.L"]
        par = pb.parent
        basis = par.matrix.to_3x3() @ (par.bone.matrix_local.inverted() @ pb.bone.matrix_local).to_3x3()
        pb.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(basis.inverted() @ d)
        pb.keyframe_insert("rotation_quaternion", frame=f)
    # report the achieved aim (armature space) on every aimed frame
    for f, d in aims.items():
        bpy.context.scene.frame_set(f)
        bpy.context.view_layer.update()
        pb = a.arm.pose.bones["hand.L"]
        got = (pb.tail - pb.head).normalized()
        print(f"[aim] frame {f}: finger off the aim by {math.degrees(got.angle(d)):.2f}°", flush=True)


def make_point(elev):
    """Wind-up (opposite direction) → reach PAST the line (elev + 8°) → the hand settles on the line at frame 13
    and does not move again → the head lands last at frame 16 (overlapping action: the head finishes AFTER the
    hand). The index finger extends as the hand comes up (frames 4 → 9)."""
    e = math.radians(elev)

    def dirv(deg):
        ee = math.radians(deg)
        return Vector((math.cos(ee), -0.10, math.sin(ee))).normalized()
    sh = Vector((0.19, 0, 1.30))
    final = tuple(sh + dirv(elev) * 0.60)

    def key(a, f, N):
        plant(a, f); a.key_hand(f, "R", REST_R)
        if f in (1, 4, 9):
            a.key_finger(f, "L", 0.0 if f <= 4 else 1.0)
        if f == 1: rest_pose(a, f)
        elif f == 4: a.key_hand(f, "L", (0.08, -0.20, 1.04)); head_and_chest(a, f, -8, 0, 0, -8)        # wind-up
        elif f == 9: a.key_hand(f, "L", tuple(sh + dirv(elev + 8) * 0.60)); head_and_chest(a, f, 16, -(elev + 8) * 0.6, 0, 30); a.key_loc(f, "hips", (0.04, 0, 0))   # overshoot past the line
        elif f == 11: head_and_chest(a, f, 22, -(elev + 4) * 0.8, 0, 26)                                 # head overshoots, still chasing the hand; the chest is already final (a still chest = a still shoulder = a still hand from 13)
        elif f == 13: a.key_hand(f, "L", final)                                                           # the hand settles here — final pose
        elif f == 16: a.key_hand(f, "L", final); head_and_chest(a, f, 20, -elev * 0.8, 0, 26); a.key_loc(f, "hips", (0.04, 0, 0))   # same hand key: no motion after the settle; the head lands last
    # where the finger must point (re-aimed after the keys). It rides halfway between the arm line and the
    # horizontal (bias = −½ elevation): the measured shoulder→tip angles then step ~10.8° from clip to clip
    # (−36.6° … +36.6° before), so no target lies more than ~5.5° from a clip (F-19 limit 6°)
    fb = elev - 0.5 * elev
    key.aims = {9: dirv(fb + 8), 13: dirv(fb), 16: dirv(fb)}
    return key


def key_brace(a, f, N):
    """rest → lean in, both hands on the desk (hold) → rest."""
    breath(a, f, N); plant(a, f)
    if f <= 2: p = 0.0
    elif f <= 8: p = (f - 2) / 6
    elif f <= 40: p = 1.0
    else: p = max(0.0, (N - f) / (N - 40))
    a.key_hand(f, "L", lerp3(REST_L, (0.27, -0.46, 0.96), p)); a.key_hand(f, "R", lerp3(REST_R, (-0.27, -0.46, 0.96), p))
    a.key_rot(f, "spine", (10 * p, 0, 0)); a.key_rot(f, "chest", (6 * p, 0, 0))
    sway = math.sin(2 * math.pi * (f - 1) / N) if 8 < f < 40 else 0.0
    a.key_rot(f, "head", (-10 * p + 2 * sway, 0, 3 * sway))
    a.key_face(f, mouth=0.0, brow=0.2 * p)


def key_think(a, f, N):
    """rest → hand to chin (hold) → rest."""
    breath(a, f, N); plant(a, f)
    a.key_hand(f, "R", REST_R)
    if f <= 2: p = 0.0
    elif f <= 7: p = (f - 2) / 5
    elif f <= 17: p = 1.0
    else: p = max(0.0, (N - f) / (N - 17))
    a.key_hand(f, "L", lerp3(REST_L, (0.07, -0.15, 1.49), p))
    ph = math.sin(2 * math.pi * (f - 1) / N)
    a.key_rot(f, "head", ((-7 + 2 * ph) * p, 7 * p, 4 * ph * p)); a.key_rot(f, "chest", (0, 0, 4 * ph * p))
    a.key_face(f, mouth=0.0, brow=-0.2 * p, worry=0.3 * p)


def key_shrug(a, f, N):
    plant(a, f)
    if f == 1: rest_pose(a, f)
    elif f == 4: a.key_loc(f, "hips", (0, 0, -0.02)); a.key_hand(f, "L", (0.20, -0.12, 0.86)); a.key_hand(f, "R", (-0.20, -0.12, 0.86))   # dip
    elif f == 10: a.key_loc(f, "hips", (0, 0, 0.012)); a.key_hand(f, "L", (0.48, -0.18, 1.30)); a.key_hand(f, "R", (-0.48, -0.18, 1.30)); head_and_chest(a, f, 0, 3, 7, 0)
    elif f == 12: head_and_chest(a, f, 0, 3, 8, 0)
    elif f == 14: a.key_hand(f, "L", (0.44, -0.18, 1.25)); a.key_hand(f, "R", (-0.44, -0.18, 1.25))
    elif f >= 16:
        ph = math.sin(2 * math.pi * (f - 16) / 8) * 0.5
        a.key_hand(f, "L", (0.45 + 0.01 * ph, -0.18, 1.26 + 0.01 * ph)); a.key_hand(f, "R", (-0.45 - 0.01 * ph, -0.18, 1.26 + 0.01 * ph))
        head_and_chest(a, f, 0, 3, 8 + ph, 0); a.key_face(f, mouth=0.0, brow=0.8, worry=0.2)


def key_react(a, f, N):
    plant(a, f)
    if f == 1: rest_pose(a, f); a.key_squash(f, 1, 1)
    elif f == 3: a.key_squash(f, 1.06, 0.94); a.key_loc(f, "hips", (0, 0, -0.03)); a.key_face(f, mouth=0.6, brow=1.0, worry=0.6)   # impact squash
    elif f == 8: a.key_squash(f, 0.97, 1.04); a.key_loc(f, "hips", (-0.03, 0.02, 0)); a.key_hand(f, "L", (0.42, -0.24, 1.22)); a.key_hand(f, "R", (-0.42, -0.24, 1.22)); a.key_rot(f, "spine", (-14, 0, 0)); a.key_rot(f, "head", (-8, 0, 0))
    elif f == 12: a.key_squash(f, 1.0, 1.0); a.key_rot(f, "spine", (-10, 0, 0)); a.key_rot(f, "head", (-6, 0, 0)); a.key_hand(f, "L", (0.38, -0.22, 1.18)); a.key_hand(f, "R", (-0.38, -0.22, 1.18))
    elif f == 16: a.key_rot(f, "spine", (-10, 0, 0)); a.key_rot(f, "head", (-6, 0, 0)); a.key_hand(f, "L", (0.38, -0.22, 1.18)); a.key_hand(f, "R", (-0.38, -0.22, 1.18)); a.key_face(f, mouth=0.2, brow=0.6, worry=0.4)


HOLD_L, HOLD_R = (-0.14, -0.30, 1.05), (0.14, -0.30, 1.05)


def key_hold(a, f, N):
    """The cold open: the letter in the left hand. rest (letter at the side) → raised, reading →
    looks up → rest. Seamless loop."""
    breath(a, f, N); plant(a, f)
    if f <= 2: p = 0.0
    elif f <= 8: p = (f - 2) / 6
    elif f <= 40: p = 1.0
    else: p = max(0.0, (N - f) / (N - 40))
    a.key_hand(f, "L", lerp3(REST_L, HOLD_L, p)); a.key_hand(f, "R", lerp3(REST_R, HOLD_R, p))
    if f <= 8: pitch, yaw = 14 * p, 0
    elif f < 16: pitch, yaw = 14 * (1 - (f - 8) / 8), 4 * (f - 8) / 8
    else: pitch, yaw = 0, 4 + 3 * math.sin(2 * math.pi * (f - 16) / 24)
    a.key_rot(f, "head", (pitch * p, 0, yaw * p)); a.key_rot(f, "chest", (6 * p, 0, 4 * p))
    a.key_face(f, mouth=0.0, brow=0.1 * p, worry=0.1 * p)


def key_seated(a, f, N):
    breath(a, f, N)
    a.key_loc(f, "hips", (0.01 * math.sin(2 * math.pi * (f - 1) / N), 0, -0.40))
    a.key_foot(f, "L", (0.13, -0.36, 0.09)); a.key_foot(f, "R", (-0.13, -0.36, 0.09))
    a.key_hand(f, "L", (0.27, -0.46, 0.72)); a.key_hand(f, "R", (-0.27, -0.46, 0.72))   # resting on the table top
    a.key_rot(f, "spine", (4, 0, 0)); a.key_rot(f, "chest", (2, 0, 0))
    a.key_rot(f, "head", (-2, 0, 5 * math.sin(2 * math.pi * (f - 1) / N + 0.8)))
    for fb in (int(N * 0.42), int(N * 0.83)):
        if f in (fb - 2, fb, fb + 2):
            a.key_face(f, blink=1.0 if f == fb else 0.0, mouth=0.0, brow=0.1)


Y2 = [0, LOOP_YAW]
CLIPS = {
    "idle":      dict(frames=48, loop=True,  yaws=[LOOP_YAW], w=W_NARROW, key=key_idle),
    "talk":      dict(frames=24, loop=True,  yaws=[LOOP_YAW], w=W_NARROW, key=key_talk),
    "hold":      dict(frames=48, loop=True,  yaws=[LOOP_YAW], w=W_NARROW, key=key_hold, letter=True),
    "think":     dict(frames=24, loop=True,  yaws=[LOOP_YAW], w=W_NARROW, key=key_think, hold=12),
    "brace":     dict(frames=48, loop=True,  yaws=[LOOP_YAW], w=W_NARROW, key=key_brace, hold=24),
    "seated":    dict(frames=48, loop=True,  yaws=[0], w=W_NARROW, key=key_seated),
    "present":   dict(frames=16, loop=False, yaws=Y2, w=W_WIDE, key=key_present),
    "point_m30": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(-30), tip=True),
    "point_m20": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(-20), tip=True),
    "point_m10": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(-10), tip=True),
    "point_0":   dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(0), tip=True),
    "point_p10": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(10), tip=True),
    "point_p20": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(20), tip=True),
    "point_p30": dict(frames=16, loop=False, yaws=[LOOP_YAW], w=W_WIDE, key=make_point(30), tip=True),
    "shrug":     dict(frames=24, loop=False, yaws=Y2, w=W_WIDE, key=key_shrug),
    "react":     dict(frames=16, loop=False, yaws=Y2, w=W_WIDE, key=key_react),
}
only = set(ONLY.split(",")) if ONLY else None
os.makedirs(OUT, exist_ok=True)
meta_path = os.path.join(OUT, "meta.json")
meta = {"fps": FPS, "heightM": 2.0, "figureM": 1.72, "clips": {}}
if os.path.exists(meta_path):
    meta["clips"] = json.load(open(meta_path)).get("clips", {})

total = sum(c["frames"] * len(c["yaws"]) for n, c in CLIPS.items() if not only or n in only)
done = 0
for name, c in CLIPS.items():
    if only and name not in only:
        continue
    letter.hide_render = not c.get("letter", False)
    for yaw in c["yaws"]:
        clear_action()
        rig.rotation_euler = (0, 0, math.radians(yaw))
        sc.render.resolution_x, sc.render.resolution_y = c["w"], H_PX
        d = os.path.join(OUT, name if yaw == 0 else f"{name}_y{yaw:+d}")
        os.makedirs(d, exist_ok=True)
        for f in range(1, c["frames"] + 1):
            c["key"](actor, f, c["frames"])
        character.Actor.set_interpolation(actor.arm, 'BEZIER', 'AUTO')
        if c.get("tip"):
            aim_hand(actor, c["key"].aims)   # the finger along the aim, relative to the solved forearm
        # the letter follows the posed left wrist (held upright)
        if c.get("letter"):
            for f in range(1, c["frames"] + 1):
                sc.frame_set(f)
                wrist = actor.arm.matrix_world @ actor.arm.pose.bones["hand.L"].head
                letter.location = wrist + LETTER_OFF
                letter.keyframe_insert("location", frame=f)
            letter.animation_data.action.name = f"letter_{name}"
            for fc in letter.animation_data.action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'LINEAR'
        entry = {"dir": os.path.basename(d), "frames": c["frames"], "loop": c["loop"], "yaw": yaw, "w": c["w"], "h": H_PX,
                 "feetY": FEET_Y, "tip": None, "shoulder": None, "hold": c.get("hold", c["frames"]), "hand": []}
        # the left wrist on every frame (the engine parks the held letter on it)
        for f in range(1, c["frames"] + 1):
            sc.frame_set(f)
            hp = actor.arm.matrix_world @ actor.arm.pose.bones["hand.L"].head
            u, v, _ = world_to_camera_view(sc, cam, hp)
            entry["hand"].append([round(u * c["w"], 1), round((1 - v) * H_PX, 1)])
        sc.frame_set(c["frames"]); bpy.context.view_layer.update()
        sh = actor.arm.matrix_world @ actor.arm.pose.bones["upper_arm.L"].head
        u, v, _ = world_to_camera_view(sc, cam, sh)
        entry["shoulder"] = [round(u * c["w"], 1), round((1 - v) * H_PX, 1)]
        if c.get("tip"):
            # the leader starts at the FINGERTIP: the end of the extended index finger on the held pose
            tail = actor.arm.matrix_world @ actor.arm.pose.bones["finger.L"].tail
            u, v, _ = world_to_camera_view(sc, cam, tail)
            entry["tip"] = [round(u * c["w"], 1), round((1 - v) * H_PX, 1)]
        meta["clips"][entry["dir"]] = entry
        for f in range(1, c["frames"] + 1):
            p = os.path.join(d, f"f_{f:04d}.png")
            if os.path.exists(p) and os.path.getsize(p) > 0:
                continue
            sc.frame_set(f)
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
            done += 1
            if done % 24 == 0:
                print(f"[atlas] {done}/{total} · {name} y{yaw}", flush=True)
json.dump(meta, open(meta_path, "w"), indent=1)
print(f"[atlas] done: {done} frames rendered → {OUT} ({len(meta['clips'])} clips)")
