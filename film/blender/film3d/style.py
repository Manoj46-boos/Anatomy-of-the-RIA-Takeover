"""
film3d.style — THE STYLE SYSTEM (one light, one material language, every frame).
Every scene imports from here so the palette, materials, lights and camera
are identical across the film. Tokens mirror the 2D film's "Fine Print" palette.
"""
import bpy
import math
from mathutils import Vector

# ── palette (hex → linear) ───────────────────────────────────────────────────
TOKENS = {
    "paper":     "#F5F0E6",  # bone paper (floor / walls)
    "paperDeep": "#E3D9C3",  # recessed paper
    "ink":       "#221D14",  # the figure's body
    "inkSoft":   "#57503E",
    "seal":      "#7E211C",  # oxblood — sponsor / risk (deepened for AgX)
    "sealDeep":  "#70211C",
    "verdant":   "#2E5C4A",  # the client / controlled
    "slate":     "#24405C",  # the law
    "gilt":      "#8C6F3F",  # brass — money / signature accent
    "giltBright": "#B08A2E",
    "walnut":    "#3A2A1B",  # desk
    "highlight": "#F0D876",
    "eyeWhite":  "#F7F3EA",
}


def hex_to_linear(h: str):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


# ── materials ────────────────────────────────────────────────────────────────
def _principled(name, color, rough=0.5, metallic=0.0, spec=0.5, emission=None, emission_strength=0.0, sheen=0.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_to_linear(color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    if sheen and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if emission:
        bsdf.inputs["Emission Color"].default_value = hex_to_linear(emission)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def mat_ink():        return _principled("ink", TOKENS["ink"], rough=0.58, spec=0.35)
def mat_gilt():       return _principled("gilt", TOKENS["giltBright"], rough=0.28, metallic=1.0)
def mat_seal():       return _principled("seal", TOKENS["seal"], rough=0.42)
def mat_verdant():    return _principled("verdant", TOKENS["verdant"], rough=0.42)
def mat_slate():      return _principled("slate", TOKENS["slate"], rough=0.42)
def mat_walnut():     return _principled("walnut", TOKENS["walnut"], rough=0.32, spec=0.5)
def mat_eye_white():  return _principled("eyeWhite", TOKENS["eyeWhite"], rough=0.25)
def mat_pupil():      return _principled("pupil", "#0A0806", rough=0.2)
def mat_skin():       return _principled("skin", "#E9D9BC", rough=0.5, sheen=0.3)


def mat_paper():
    """Bone paper with a faint fibre bump — the world material."""
    mat = bpy.data.materials.get("paper")
    if mat:
        return mat
    mat = _principled("paper", TOKENS["paper"], rough=0.85, spec=0.3)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 180.0
    noise.inputs["Detail"].default_value = 3.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def mat_emissive(name, color, strength):
    return _principled(name, color, rough=0.6, emission=color, emission_strength=strength)


# ── geometry helpers ─────────────────────────────────────────────────────────
def _link(obj):
    bpy.context.collection.objects.link(obj)
    return obj


def _finish(obj, mat, smooth=True):
    if mat is not None:
        obj.data.materials.append(mat)
    if smooth and obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj


def add_sphere(name, loc, radius, mat, segments=32, rings=16, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    return _finish(o, mat)


def add_cube(name, loc, size, mat, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    if bevel > 0:
        m = o.modifiers.new("Bevel", 'BEVEL')
        m.width = bevel
        m.segments = 4
        m.limit_method = 'ANGLE'
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, mat, smooth=False)


def add_capsule(name, a, b, radius, mat, segments=20):
    """A cylinder from point a to point b with rounded look (used for limbs)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=radius, depth=L, location=(a + b) / 2)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return _finish(o, mat)


def add_text(name, body, loc, size, mat, font_path=None, extrude=0.012, align='CENTER', rot=(math.radians(90), 0, 0)):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.data.body = body
    o.data.size = size
    o.data.extrude = extrude
    o.data.bevel_depth = 0.004
    o.data.align_x = align
    o.data.align_y = 'BOTTOM_BASELINE'
    if font_path:
        try:
            o.data.font = bpy.data.fonts.load(font_path)
        except Exception:
            pass
    return _finish(o, mat, smooth=False)


# ── the light rig (one key, one fill, one rim; warm key from upper-left) ─────
def light_rig(target=(0, 0, 1.1), key_energy=900, fill_ratio=0.22, rim_ratio=0.6):
    def area(name, loc, energy, size, color, look_at):
        bpy.ops.object.light_add(type='AREA', location=loc)
        l = bpy.context.object
        l.name = name
        l.data.energy = energy
        l.data.shape = 'RECTANGLE'
        l.data.size = size
        l.data.size_y = size * 0.6
        l.data.color = color
        direction = Vector(look_at) - Vector(loc)
        l.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return l
    t = Vector(target)
    key = area("Key", (-3.2, -2.4, 3.4), key_energy, 3.0, (1.0, 0.93, 0.82), t)      # warm, upper-left
    fill = area("Fill", (3.4, -2.8, 1.6), key_energy * fill_ratio, 4.0, (0.80, 0.88, 1.0), t)  # cool, low
    rim = area("Rim", (1.2, 3.0, 2.6), key_energy * rim_ratio, 1.6, (1.0, 0.86, 0.68), t)      # warm rim from behind
    return key, fill, rim


def world_warm(top="#F2EADB", bottom="#D9CDB4", strength=0.55):
    w = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = 'LINEAR'
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (0, math.radians(-90), 0)
    tex = nt.nodes.new("ShaderNodeTexCoord")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hex_to_linear(bottom)
    ramp.color_ramp.elements[1].color = hex_to_linear(top)
    nt.links.new(tex.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    return w


# ── the camera (35 mm, shallow DOF, dolly on a bezier path) ──────────────────
def make_camera(name="Cam", lens=35, fstop=2.8, sensor=36):
    bpy.ops.object.camera_add(location=(0, -6, 1.6))
    cam = bpy.context.object
    cam.name = name
    cam.data.lens = lens
    cam.data.sensor_width = sensor
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam
    return cam


def aim(obj, target):
    """Rotate obj (camera/light) so its -Z points at target."""
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def set_render(res=(1920, 1080), samples=48, fps=24, engine='CYCLES', device='CPU'):
    sc = bpy.context.scene
    sc.render.engine = engine
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.render.film_transparent = False
    if engine == 'CYCLES':
        cy = sc.cycles
        cy.samples = samples
        cy.use_denoising = True
        try:
            cy.denoiser = 'OPENIMAGEDENOISE'
            cy.denoising_use_gpu = False
        except Exception:
            pass
        cy.max_bounces = 6
        cy.diffuse_bounces = 3
        cy.glossy_bounces = 3
        cy.transmission_bounces = 2
        cy.use_adaptive_sampling = True
        cy.adaptive_threshold = 0.05
        if device == 'GPU':
            try:
                bpy.context.preferences.addons['cycles'].preferences.compute_device_type = 'CUDA'
                bpy.context.preferences.addons['cycles'].preferences.get_devices()
                for d in bpy.context.preferences.addons['cycles'].preferences.devices:
                    d.use = (d.type != 'CPU')
                cy.device = 'GPU'
            except Exception:
                cy.device = 'CPU'
        else:
            cy.device = 'CPU'
    # colour: AgX with a touch of contrast (Blender 4.x default view)
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        try:
            sc.view_settings.view_transform = 'Filmic'
        except Exception:
            pass
    sc.view_settings.exposure = 0.0
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.compression = 15
    return sc


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    return sc
