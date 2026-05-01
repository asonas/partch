"""Partch Module A — physical 3D mockup (spec-aligned).

Constructs the Eurorack 14HP / 3U panel and the parallel main PCB, then
places every part at the exact coordinate prescribed by
``docs/modules/module-a-spec.md``. Panel openings (knobs, jacks, USB-C,
M3 mounting) are removed via Boolean difference so the panel actually
has holes that the parts pass through.

Run with:

    blender --background --python tools/blender/build_module_a.py

Outputs into ``tools/blender/output``:

    module_a.blend
    module_a_front_3q.png
    module_a_front_flat.png
    module_a_back_3q.png
    module_a_top_3q.png
    module_a.png  (= front_3q copy, "hero" image)

Coordinate system (Blender world axes):

    +X = panel right (= spec x)
    +Y = panel front (toward the viewer)
    +Z = panel up    (= spec y)

Spec coordinate "y" maps to Blender Z. Spec "x" maps to Blender X.
The depth axis (Y) carries the panel-to-PCB stack:

    Y =  0           : panel front face
    Y = -PANEL_T     : panel back face
    Y = -PANEL_T - GAP                  : main PCB top face (panel side)
    Y = -PANEL_T - GAP - PCB_T          : main PCB bottom face (rear side)
"""

import math
from pathlib import Path

import bpy
import mathutils

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "tools" / "blender" / "output"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Constants drawn from docs/modules/module-a-spec.md
# ---------------------------------------------------------------------------

# Panel (Eurorack 3U × 14HP)
HP = 5.08
PANEL_W = 14 * HP                # 71.12 mm
PANEL_H = 128.5
PANEL_T = 1.6

# Main PCB (sits parallel to the panel)
PCB_W = 65.0
PCB_H = 120.0
PCB_T = 1.6
# Spec amendment: 6 mm gap is too small for an RK09 bushing (≈11 mm from
# PCB top to bushing tip). Use 11 mm so the bushing reaches the panel.
PANEL_TO_PCB_GAP = 11.0

PCB_TOP_Y = -PANEL_T - PANEL_TO_PCB_GAP            # -12.6 mm
PCB_BOTTOM_Y = PCB_TOP_Y - PCB_T                   # -14.2 mm

# Knob openings (panel-centred, spec §5.2)
KNOB_OPENING_R = 3.5
KNOB_LAYOUT = [
    ("A", 0.0, +50.0),
    ("D", 0.0, +33.0),
    ("S", 0.0, +16.0),
    ("R", 0.0,  -1.0),
]

# Jack openings
JACK_OPENING_R = 3.25
JACK_LAYOUT = [
    ("AUDIO_IN",  0.0, -18.0),
    ("AUDIO_OUT", 0.0, -30.0),
    ("MIDI_IN",   0.0, -42.0),
    ("MIDI_THRU", 0.0, -54.0),
]

# USB-C panel opening
USBC_X = 0.0
USBC_Z = -62.0
USBC_W = 10.0
USBC_H = 4.5

# Panel mounting holes (M3) — spec coordinates
PANEL_MOUNT_R = 1.6
PANEL_MOUNTS = [
    ("TL", -27.94, +61.25),
    ("TR", +27.94, +61.25),
    ("BL", -27.94, -61.25),
    ("BR", +27.94, -61.25),
]

# PCB mounting holes — keep inside the smaller PCB so they can take
# spacers without crashing the board edges.
PCB_MOUNT_POSITIONS = [
    (-27.94, +55.0),
    (+27.94, +55.0),
    (-27.94, -55.0),
    (+27.94, -55.0),
]

# Component physical dimensions
RK09_BODY_W = 9.5         # body width (PCB plane)
RK09_BODY_H = 11.4        # body extent on PCB plane (depth in Z)
RK09_BODY_T = 7.0         # height above PCB top toward panel
RK09_BUSHING_R = 3.5
RK09_BUSHING_LEN = 4.0    # bushing protrudes from body top
RK09_SHAFT_R = 3.0
RK09_SHAFT_LEN = 15.0
RK09_KNOB_CAP_R = 7.0
RK09_KNOB_CAP_H = 14.0
RK09_KNOB_INDICATOR = 0.6  # raised marker on cap

PJ327_BODY_L = 11.6       # length (Z direction on panel)
PJ327_BODY_W = 9.0        # width (X direction)
PJ327_BODY_H = 6.0        # height above PCB top
PJ327_INSERT_R = 1.8      # plug insertion hole
PJ327_INSERT_DEPTH = 6.0

XIAO_W = 17.8
XIAO_L = 21.0
XIAO_T = 3.5
XIAO_USBC_W = 9.0
XIAO_USBC_H = 3.2
XIAO_USBC_PROTRUSION = 7.0  # USB-C extends ~7 mm from Xiao body edge

WM8960_W = 25.4
WM8960_L = 40.64
WM8960_T = 1.6
WM8960_HEADER_H = 11.0    # standoff from breakout to main PCB

H11L1_L = 4.0
H11L1_W = 4.0
H11L1_T = 1.5
HC04_L = 8.65
HC04_W = 4.0
HC04_T = 1.5

CHIP_L = 1.6
CHIP_W = 0.8
CHIP_T = 0.45

# ---------------------------------------------------------------------------
# Blender helpers
# ---------------------------------------------------------------------------


def reset_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in list(bpy.data.collections):
        bpy.data.collections.remove(coll)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat)


def configure_units():
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 0.001
    scene.unit_settings.length_unit = "MILLIMETERS"


def make_material(name, color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_collection(name):
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    return coll


def link_to(obj, coll):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    coll.objects.link(obj)


def add_box(name, size, location, material=None, coll=None, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(scale=True)
    if material:
        obj.data.materials.append(material)
    if coll:
        link_to(obj, coll)
    return obj


def add_cylinder(name, radius, depth, location, rotation=(0, 0, 0), material=None, coll=None):
    bpy.ops.mesh.primitive_cylinder_add(
        radius=radius, depth=depth, location=location, rotation=rotation, vertices=48
    )
    obj = bpy.context.object
    obj.name = name
    if material:
        obj.data.materials.append(material)
    if coll:
        link_to(obj, coll)
    return obj


def boolean_difference(target, cutter):
    """Subtract cutter from target and apply, then delete cutter."""
    bpy.context.view_layer.objects.active = target
    mod = target.modifiers.new(name=f"BOOL_{cutter.name}", type="BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def build_materials():
    return {
        "panel": make_material("Panel_FR4_Black", (0.025, 0.025, 0.03), roughness=0.55),
        "panel_silk": make_material("Panel_Silk", (0.92, 0.92, 0.92), roughness=0.65),
        "pcb": make_material("PCB_Green", (0.02, 0.20, 0.07), roughness=0.55),
        "knob_cap": make_material("Knob_Cap", (0.05, 0.05, 0.05), roughness=0.4),
        "knob_indicator": make_material("Knob_Indicator", (0.92, 0.92, 0.92), roughness=0.5),
        "metal": make_material("Metal_Bright", (0.78, 0.78, 0.80), roughness=0.25, metallic=1.0),
        "metal_dark": make_material("Metal_Dark", (0.30, 0.30, 0.32), roughness=0.45, metallic=1.0),
        "shaft": make_material("Shaft", (0.65, 0.65, 0.68), roughness=0.30, metallic=1.0),
        "xiao_pcb": make_material("Xiao_PCB", (0.05, 0.05, 0.10), roughness=0.6),
        "wm_pcb": make_material("WM8960_PCB", (0.55, 0.05, 0.08), roughness=0.55),
        "ic_black": make_material("IC_Black", (0.04, 0.04, 0.05), roughness=0.45),
        "diode": make_material("Diode", (0.45, 0.40, 0.35), roughness=0.50),
        "resistor": make_material("Resistor", (0.06, 0.06, 0.06), roughness=0.5),
        "header_black": make_material("Header_Black", (0.07, 0.07, 0.08), roughness=0.4),
    }


# ---------------------------------------------------------------------------
# Panel construction with real openings (Boolean difference)
# ---------------------------------------------------------------------------


def build_panel(mats):
    coll = add_collection("Panel")

    panel = add_box(
        "FrontPanel",
        size=(PANEL_W, PANEL_T, PANEL_H),
        location=(0, -PANEL_T / 2, 0),
        material=mats["panel"],
        coll=coll,
    )

    # Each cutter is wider in Y than the panel so the boolean cleanly opens
    # all the way through. Centre of cutter is on Y=-PANEL_T/2.
    cutter_depth = PANEL_T + 4.0

    cutters = []

    # Knob openings (circular)
    for label, cx, cz in KNOB_LAYOUT:
        c = add_cylinder(
            f"Cutter_KNOB_{label}",
            radius=KNOB_OPENING_R,
            depth=cutter_depth,
            location=(cx, -PANEL_T / 2, cz),
            rotation=(math.radians(90), 0, 0),
        )
        cutters.append(c)

    # Jack openings (circular)
    for label, cx, cz in JACK_LAYOUT:
        c = add_cylinder(
            f"Cutter_JACK_{label}",
            radius=JACK_OPENING_R,
            depth=cutter_depth,
            location=(cx, -PANEL_T / 2, cz),
            rotation=(math.radians(90), 0, 0),
        )
        cutters.append(c)

    # USB-C rectangular cutout
    usbc = add_box(
        "Cutter_USBC",
        size=(USBC_W, cutter_depth, USBC_H),
        location=(USBC_X, -PANEL_T / 2, USBC_Z),
    )
    cutters.append(usbc)

    # M3 mounting holes
    for label, cx, cz in PANEL_MOUNTS:
        c = add_cylinder(
            f"Cutter_MOUNT_{label}",
            radius=PANEL_MOUNT_R,
            depth=cutter_depth,
            location=(cx, -PANEL_T / 2, cz),
            rotation=(math.radians(90), 0, 0),
        )
        cutters.append(c)

    for cutter in cutters:
        boolean_difference(panel, cutter)

    # Add panel silk text overlays as thin objects floating just in front
    # of the panel — Blender boolean text is overkill for a mockup.
    silk = mats["panel_silk"]
    add_silk_label("PARTCH", (0, 0.05, +58), 3.0, silk, coll)
    add_silk_label("MODULE A", (0, 0.05, +53), 1.6, silk, coll)
    for label, cx, cz in [("A", 7, 50), ("D", 7, 33), ("S", 7, 16), ("R", 7, -1)]:
        add_silk_label(label, (cx, 0.05, cz), 2.0, silk, coll)
    for label, cx, cz in [
        ("AUDIO IN",  9, -18),
        ("AUDIO OUT", 9, -30),
        ("MIDI IN",   9, -42),
        ("MIDI THRU", 9, -54),
    ]:
        add_silk_label(label, (cx, 0.05, cz), 1.4, silk, coll)
    add_silk_label("USB", (-10, 0.05, -58), 1.4, silk, coll)

    return coll, panel


def add_silk_label(text, location, size, material, coll):
    bpy.ops.object.text_add(location=location)
    obj = bpy.context.object
    obj.name = f"Silk_{text}"
    obj.data.body = text
    obj.data.size = size
    obj.data.align_x = "CENTER"
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.extrude = 0.05
    obj.data.materials.append(material)
    link_to(obj, coll)
    return obj


# ---------------------------------------------------------------------------
# Main PCB
# ---------------------------------------------------------------------------


def build_pcb(mats):
    coll = add_collection("MainPCB")
    pcb_centre_y = PCB_TOP_Y - PCB_T / 2

    pcb = add_box(
        "MainPCB",
        size=(PCB_W, PCB_T, PCB_H),
        location=(0, pcb_centre_y, 0),
        material=mats["pcb"],
        coll=coll,
    )

    # Cut a USB-C slot through the PCB so the Xiao connector can poke past
    # the board edge toward the panel cutout.
    usbc_cut = add_box(
        "PCB_Cutter_USBC",
        size=(USBC_W + 1, PCB_T + 2, USBC_H + 1),
        location=(USBC_X, pcb_centre_y, USBC_Z),
    )
    boolean_difference(pcb, usbc_cut)

    # PCB mounting holes
    for i, (cx, cz) in enumerate(PCB_MOUNT_POSITIONS):
        cutter = add_cylinder(
            f"PCB_MOUNT_{i}",
            radius=PANEL_MOUNT_R,
            depth=PCB_T + 2,
            location=(cx, pcb_centre_y, cz),
            rotation=(math.radians(90), 0, 0),
        )
        boolean_difference(pcb, cutter)

    return coll, pcb


# ---------------------------------------------------------------------------
# Top-side parts (mounted on PCB top, facing the panel)
# ---------------------------------------------------------------------------


def build_potentiometers(mats):
    coll = add_collection("Potentiometers")

    for label, cx, cz in KNOB_LAYOUT:
        # Body — sits on PCB top
        body_centre_y = PCB_TOP_Y + RK09_BODY_T / 2
        add_box(
            f"PotBody_{label}",
            size=(RK09_BODY_W, RK09_BODY_T, RK09_BODY_H),
            location=(cx, body_centre_y, cz),
            material=mats["metal_dark"],
            coll=coll,
        )
        # Bushing — extends from body top up to the panel back face
        bushing_top_y = body_centre_y + RK09_BODY_T / 2
        add_cylinder(
            f"PotBushing_{label}",
            radius=RK09_BUSHING_R,
            depth=RK09_BUSHING_LEN,
            location=(cx, bushing_top_y + RK09_BUSHING_LEN / 2, cz),
            rotation=(math.radians(90), 0, 0),
            material=mats["metal"],
            coll=coll,
        )
        # Shaft — passes through the panel
        shaft_start_y = bushing_top_y + RK09_BUSHING_LEN
        add_cylinder(
            f"PotShaft_{label}",
            radius=RK09_SHAFT_R,
            depth=RK09_SHAFT_LEN,
            location=(cx, shaft_start_y + RK09_SHAFT_LEN / 2, cz),
            rotation=(math.radians(90), 0, 0),
            material=mats["shaft"],
            coll=coll,
        )
        # Knob cap — capped on the front of the panel
        cap_start_y = shaft_start_y + RK09_SHAFT_LEN - 2  # cap covers last 2mm of shaft
        add_cylinder(
            f"KnobCap_{label}",
            radius=RK09_KNOB_CAP_R,
            depth=RK09_KNOB_CAP_H,
            location=(cx, cap_start_y + RK09_KNOB_CAP_H / 2, cz),
            rotation=(math.radians(90), 0, 0),
            material=mats["knob_cap"],
            coll=coll,
        )
        # Indicator marker on the cap face
        cap_face_y = cap_start_y + RK09_KNOB_CAP_H + 0.3
        add_box(
            f"KnobIndicator_{label}",
            size=(0.8, 0.6, RK09_KNOB_CAP_R - 1),
            location=(cx, cap_face_y, cz + (RK09_KNOB_CAP_R - 1) / 2),
            material=mats["knob_indicator"],
            coll=coll,
        )
    return coll


def build_jacks(mats):
    coll = add_collection("Jacks")

    for label, cx, cz in JACK_LAYOUT:
        # Plastic body sitting on the PCB top
        body_centre_y = PCB_TOP_Y + PJ327_BODY_H / 2
        add_box(
            f"JackBody_{label}",
            size=(PJ327_BODY_W, PJ327_BODY_H, PJ327_BODY_L),
            location=(cx, body_centre_y, cz),
            material=mats["ic_black"],
            coll=coll,
        )
        # Inner barrel where the plug enters (tunnel from panel back to body)
        body_top_y = body_centre_y + PJ327_BODY_H / 2
        add_cylinder(
            f"JackBarrel_{label}",
            radius=PJ327_INSERT_R,
            depth=PJ327_INSERT_DEPTH + PANEL_TO_PCB_GAP,
            location=(
                cx,
                body_top_y + (PJ327_INSERT_DEPTH + PANEL_TO_PCB_GAP) / 2 - 1,
                cz,
            ),
            rotation=(math.radians(90), 0, 0),
            material=mats["metal_dark"],
            coll=coll,
        )
        # Threaded ring just behind the panel back face
        add_cylinder(
            f"JackRing_{label}",
            radius=JACK_OPENING_R + 0.4,
            depth=1.5,
            location=(cx, -PANEL_T - 0.75, cz),
            rotation=(math.radians(90), 0, 0),
            material=mats["metal"],
            coll=coll,
        )
    return coll


def build_xiao(mats):
    coll = add_collection("Xiao")

    # Xiao at pcbX=0, pcbY=-46, rotation 90° (long axis along Z, USB-C to -Z)
    xiao_centre_z = -46.0
    xiao_centre_y = PCB_TOP_Y + XIAO_T / 2

    add_box(
        "Xiao_RP2040",
        size=(XIAO_W, XIAO_T, XIAO_L),
        location=(0, xiao_centre_y, xiao_centre_z),
        material=mats["xiao_pcb"],
        coll=coll,
    )

    # USB-C connector extends from the lower edge (-Z) of Xiao toward the
    # panel cutout. The connector's centre Y aligns with USBC_Z on the panel.
    usbc_edge_z = xiao_centre_z - XIAO_L / 2
    usbc_centre_z = usbc_edge_z - XIAO_USBC_PROTRUSION / 2
    # USB-C centre Y matches the panel cutout (USBC_Z is the Z spec coord)
    add_box(
        "Xiao_USBC",
        size=(XIAO_USBC_W, XIAO_USBC_H, XIAO_USBC_PROTRUSION),
        location=(
            0,
            -PANEL_T - 1.0,  # connector centre near panel back face
            USBC_Z,
        ),
        material=mats["metal"],
        coll=coll,
    )
    # Pin headers (2 × 7) under the Xiao connecting it to the main PCB
    for side in (-1, 1):
        add_box(
            f"Xiao_Header_{'L' if side < 0 else 'R'}",
            size=(2.5, 4.0, XIAO_L - 4),
            location=(
                side * (XIAO_W / 2 - 1.5),
                PCB_TOP_Y - 2.0,
                xiao_centre_z,
            ),
            material=mats["header_black"],
            coll=coll,
        )
    return coll


# ---------------------------------------------------------------------------
# Bottom-side parts (mounted on PCB bottom, facing away from panel)
# ---------------------------------------------------------------------------


def build_bottom_parts(mats):
    coll = add_collection("BottomParts")

    # WM8960 SparkFun breakout, header-mounted on the PCB bottom side.
    # spec §6.3 places it at (-12, +30) with layer=bottom.
    wm_centre_y = PCB_BOTTOM_Y - WM8960_HEADER_H - WM8960_T / 2
    add_box(
        "WM8960_Breakout",
        size=(WM8960_W, WM8960_T, WM8960_L),
        location=(-12.0, wm_centre_y, +30.0),
        material=mats["wm_pcb"],
        coll=coll,
    )
    # Pin header rows holding the WM8960 above the main PCB
    for side in (-1, 1):
        add_box(
            f"WM_Header_{'L' if side < 0 else 'R'}",
            size=(2.5, WM8960_HEADER_H, WM8960_L - 4),
            location=(
                -12.0 + side * (WM8960_W / 2 - 1.27),
                PCB_BOTTOM_Y - WM8960_HEADER_H / 2,
                +30.0,
            ),
            material=mats["header_black"],
            coll=coll,
        )

    # H11L1S optocoupler (SOP-6) at (+18, -42)
    add_box(
        "H11L1S",
        size=(H11L1_L, H11L1_T, H11L1_W),
        location=(+18.0, PCB_BOTTOM_Y - H11L1_T / 2, -42.0),
        material=mats["ic_black"],
        coll=coll,
    )
    # 74HC04 (SOP-14) at (-18, -50)
    add_box(
        "74HC04",
        size=(HC04_L, HC04_T, HC04_W),
        location=(-18.0, PCB_BOTTOM_Y - HC04_T / 2, -50.0),
        material=mats["ic_black"],
        coll=coll,
    )
    # Resistors and diode (0603 SMD)
    chip_positions = [
        ("R_MIDI_IN",     +24.0, -42.0, mats["resistor"]),
        ("R_MIDI_PULLUP", +18.0, -46.0, mats["resistor"]),
        ("D_MIDI_PROT",   +22.0, -46.0, mats["diode"]),
        ("R_THRU_TIP",    -10.0, -54.0, mats["resistor"]),
        ("R_THRU_RING",    -6.0, -54.0, mats["resistor"]),
    ]
    for name, cx, cz, mat in chip_positions:
        add_box(
            name,
            size=(CHIP_L, CHIP_T, CHIP_W),
            location=(cx, PCB_BOTTOM_Y - CHIP_T / 2, cz),
            material=mat,
            coll=coll,
        )
    return coll


# ---------------------------------------------------------------------------
# Lighting and cameras
# ---------------------------------------------------------------------------


def build_lighting():
    # Key light: in front and above, slightly to the right
    bpy.ops.object.light_add(type="AREA", location=(120, 200, 140))
    key = bpy.context.object
    key.data.energy = 8000
    key.data.size = 200
    aim_at(key, mathutils.Vector((0, 0, 0)))

    # Fill light: front-left, lower
    bpy.ops.object.light_add(type="AREA", location=(-150, 180, 60))
    fill = bpy.context.object
    fill.data.energy = 4000
    fill.data.size = 220
    aim_at(fill, mathutils.Vector((0, 0, 0)))

    # Rim light: behind, high — separates parts from background
    bpy.ops.object.light_add(type="AREA", location=(0, -150, 220))
    rim = bpy.context.object
    rim.data.energy = 5000
    rim.data.size = 160
    aim_at(rim, mathutils.Vector((0, 0, 0)))

    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("World")
        bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.16, 0.16, 0.18, 1.0)
    bg.inputs[1].default_value = 1.4


def aim_at(obj, target):
    """Rotate `obj` so its -Z axis points at `target` world position."""
    location = mathutils.Vector(obj.location)
    direction = mathutils.Vector(target) - location
    rot_quat = direction.to_track_quat("-Z", "Y")
    obj.rotation_euler = rot_quat.to_euler()


def build_camera():
    bpy.ops.object.camera_add(location=(0, 260, 0))
    cam = bpy.context.object
    cam.data.lens = 55
    aim_at(cam, mathutils.Vector((0, 0, 0)))
    bpy.context.scene.camera = cam
    return cam


CAMERA_VIEWS = [
    # name, location (panel front = +Y is the "viewer" side)
    ("front_3q",   (110, 220,  50)),
    ("front_flat", (0,   260,  0)),
    ("back_3q",    (-130, -210, 60)),
    ("top_3q",     (80,  170, 200)),
]


def render_all_views(out_dir):
    scene = bpy.context.scene
    cam = scene.camera
    rendered = []
    for name, loc in CAMERA_VIEWS:
        cam.location = loc
        aim_at(cam, mathutils.Vector((0, 0, 0)))
        out_path = out_dir / f"module_a_{name}.png"
        scene.render.filepath = str(out_path)
        bpy.ops.render.render(write_still=True)
        rendered.append(out_path)
    return rendered


def configure_render(default_path):
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(default_path)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main():
    print("[partch] Reset")
    reset_scene()
    configure_units()

    print("[partch] Materials")
    mats = build_materials()

    print("[partch] Panel + openings")
    build_panel(mats)

    print("[partch] Main PCB")
    build_pcb(mats)

    print("[partch] Top-side parts")
    build_potentiometers(mats)
    build_jacks(mats)
    build_xiao(mats)

    print("[partch] Bottom-side parts")
    build_bottom_parts(mats)

    print("[partch] Lighting + camera")
    build_lighting()
    build_camera()

    blend_path = OUT_DIR / "module_a.blend"
    hero_png = OUT_DIR / "module_a.png"

    configure_render(hero_png)

    print(f"[partch] Save blend: {blend_path}")
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    print("[partch] Render views")
    paths = render_all_views(OUT_DIR)
    for p in paths:
        print(f"[partch]   wrote {p.name}")

    front_3q = OUT_DIR / "module_a_front_3q.png"
    if front_3q.exists():
        hero_png.write_bytes(front_3q.read_bytes())
        print(f"[partch] hero copy: {hero_png.name}")

    print("[partch] Done")


if __name__ == "__main__":
    main()
