#!/usr/bin/env python3
# powerbase-pd-pcb.circuit.tsx ジェネレータ
# 横ブロック(クリーン格子)のコンバータ x3 を縦に積む縦長浅型レイアウトを生成。
import io
import os

# このスクリプト自身の場所を基準にパスを解決する (cwd に依存しない)。
# header は scripts/ 内、生成先 circuit は schematic/ 直下。
_HERE = os.path.dirname(os.path.abspath(__file__))
_HEADER_PATH = os.path.join(_HERE, "powerbase_header.txt")
_OUT_PATH = os.path.join(_HERE, "..", "powerbase-pd-pcb.circuit.tsx")

LCSC = {
 "ss34":"C8678","tvs":"C113962","fb":"C1015","ledG":"C84257",
 "c10u50":"C77102","c22u25":"C52306","c1u":"C29936","c100p":"C14858",
 "c10n":"C57112","r10k":"C25804","r1k":"C21190","r4k7":"C23162",
 "r887k":"C23258","r309k":"C2930090",
}

# コンバータ横ブロックの相対座標 (dx,dy)。中心(0,0)基準。
# CE (SMD 電解) は Economic PCBA 非対応のため廃止。代わりに:
#   Cbk = 追加バルクセラミック (電解廃止の補償、PCBA 実装)
#   CEH = 任意 THT 電解ランド (秋月等のリード電解を手付けで増設、PCBA 非実装/DNP)
OFF = {
 "U":(-12,0),"Cin":(-12,6),"Cb":(-12,-6),"L":(-4,3),"D":(-3,-4),
 "Rt":(2,5),"Rb":(2,2),"Cff":(2,-2),"Co1":(6,4),"Co2":(6,-2),
 "FB":(10,3),"Cf":(14,2),"Cbk":(6,-8),"CEH":(13,-8),
}

# 任意 THT 電解ランド (秋月のリード電解 100uF を手付けで増設できる。DNP=PCBA 非実装)。
# 2.5mm ピッチ・φ0.9 穴。LCSC 番号を付けないので BOM/CPL 生成からは自動除外される。
def tht_elec(name, x, y, vmax, p1, p2, sx, sy):
    fp = ('footprint={<footprint>'
          '<platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />'
          '<platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />'
          '<silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" />'
          '</footprint>}')
    s = (f'    <capacitor name="{name}" capacitance="100uF" maxVoltageRating="{vmax}" polarized {fp} '
         f'pcbX={{{x}}} pcbY={{{y}}} schX={{{sx}}} schY={{{sy}}} />\n')
    s += tr(f".{name} > .pin1", p1) + tr(f".{name} > .pin2", p2)
    return s

CX = 3  # ブロック中心 X (前縁コントロール列 X<=-16 を避け、右端は +21 以内)
BANDS = {"A":30, "B":4, "C":-22}  # 各コンバータの中心 Y (縦長レイアウト、26mm ピッチ)

def cap(name,val,fp,lcsc,x,y,sx,sy):
    return f'    <capacitor name="{name}" capacitance="{val}" footprint="{fp}" supplierPartNumbers={{{{ jlcpcb: ["{lcsc}"] }}}} pcbX={{{x}}} pcbY={{{y}}} schX={{{sx}}} schY={{{sy}}} />\n'
def res(name,val,lcsc,x,y,sx,sy):
    return f'    <resistor name="{name}" resistance="{val}" footprint="0603" supplierPartNumbers={{{{ jlcpcb: ["{lcsc}"] }}}} pcbX={{{x}}} pcbY={{{y}}} schX={{{sx}}} schY={{{sy}}} />\n'
def diode(name,lcsc,x,y,sx,sy):
    return f'    <diode name="{name}" footprint="sma" supplierPartNumbers={{{{ jlcpcb: ["{lcsc}"] }}}} pcbX={{{x}}} pcbY={{{y}}} schX={{{sx}}} schY={{{sy}}} />\n'
def tr(a,b):
    return f'    <trace from="{a}" to="{b}" />\n'
def via(x,y,net):
    return f'    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={{{x}}} pcbY={{{y}}} connectsTo="{net}" />\n'

def converter(o, ident, vout, rtop_val, rtop_lcsc, inverting):
    """ident: A/B/C。inverting=True は C (-12V)。RAW ネットは {ident}_RAW。"""
    s = io.StringIO()
    cy = BANDS[ident]
    def P(k):
        dx,dy = OFF[k]; return (CX+dx, cy+dy)
    sx0 = 0; sy0 = cy  # schematic は適当にバンドごとにずらす
    raw = f"net.{ident}_RAW" if not inverting else "net.C_RAW"
    # 反転時の各端子のネット
    icgnd = raw if inverting else "net.GND"      # IC GND
    lout  = "net.GND" if inverting else raw       # L.pin2
    danode= raw if inverting else "net.GND"       # D.anode
    rtop_a= "net.GND" if inverting else raw       # Rtop pin1, Cff pin1
    rb_b  = raw if inverting else "net.GND"       # Rb pin2
    co_g  = "net.GND"; co_r = raw                  # CoN: g 側 / r 側
    # 反転は Co を GND(pin1)/RAW(pin2)、buck は RAW(pin1)/GND(pin2)
    s.write(f'    {{/* ---- コンバータ {ident}: {vout} ({"inverting" if inverting else "buck"}) ---- */}}\n')
    x,y=P("U");   s.write(f'    <TPS5430DDAR name="{ident}_U" pcbX={{{x}}} pcbY={{{y}}} schX={{{sx0}}} schY={{{sy0}}} />\n')
    s.write(tr(f".{ident}_U > .VIN","net.VBUS"))
    s.write(tr(f".{ident}_U > .GND", icgnd))
    s.write(tr(f".{ident}_U > .PowerPAD", icgnd))
    # PowerPAD 直下のサーマルビア x4 (PowerPAD と同ネット = icgnd へ放熱)。
    # buck は GND ベタ面へ、inverting (C) は C_RAW ノードへ落ちる。
    for vx in (-0.6, 0.6):
        for vy in (-0.6, 0.6):
            s.write(via(round(x+vx,2), round(y+vy,2), icgnd))
    x,y=P("Cin"); s.write(cap(f"{ident}_Cin","10uF","1210",LCSC["c10u50"],x,y,sx0-8,sy0+4))
    s.write(tr(f".{ident}_Cin > .pin1","net.VBUS")); s.write(tr(f".{ident}_Cin > .pin2", icgnd))
    x,y=P("Cb");  s.write(cap(f"{ident}_Cb","10nF","0603",LCSC["c10n"],x,y,sx0-8,sy0-4))
    s.write(tr(f".{ident}_Cb > .pin1",f".{ident}_U > .BOOT")); s.write(tr(f".{ident}_Cb > .pin2",f".{ident}_U > .PH"))
    x,y=P("L");   s.write(f'    <SWPA6045S220MT name="{ident}_L" pcbX={{{x}}} pcbY={{{y}}} schX={{{sx0+6}}} schY={{{sy0}}} />\n')
    s.write(tr(f".{ident}_U > .PH",f".{ident}_L > .pin1")); s.write(tr(f".{ident}_L > .pin2", lout))
    x,y=P("D");   s.write(diode(f"{ident}_D",LCSC["ss34"],x,y,sx0,sy0-7))
    s.write(tr(f".{ident}_D > .cathode",f".{ident}_U > .PH")); s.write(tr(f".{ident}_D > .anode", danode))
    x,y=P("Rt");  s.write(res(f"{ident}_Rt",rtop_val,rtop_lcsc,x,y,sx0+11,sy0+2))
    s.write(tr(f".{ident}_Rt > .pin1", rtop_a)); s.write(tr(f".{ident}_Rt > .pin2",f".{ident}_U > .VSENSE"))
    x,y=P("Rb");  s.write(res(f"{ident}_Rb","10k",LCSC["r10k"],x,y,sx0+11,sy0-3))
    s.write(tr(f".{ident}_Rb > .pin1",f".{ident}_U > .VSENSE")); s.write(tr(f".{ident}_Rb > .pin2", rb_b))
    x,y=P("Cff"); s.write(cap(f"{ident}_Cff","100pF","0603",LCSC["c100p"],x,y,sx0+11,sy0+6))
    s.write(tr(f".{ident}_Cff > .pin1", rtop_a)); s.write(tr(f".{ident}_Cff > .pin2",f".{ident}_U > .VSENSE"))
    # 出力セラミック Co1/Co2
    for n,k,sdy in (("Co1","Co1",2),("Co2","Co2",-3)):
        x,y=P(k); s.write(cap(f"{ident}_{n}","22uF","1210",LCSC["c22u25"],x,y,sx0+15,sy0+sdy))
        if inverting:
            s.write(tr(f".{ident}_{n} > .pin1","net.GND")); s.write(tr(f".{ident}_{n} > .pin2", raw))
        else:
            s.write(tr(f".{ident}_{n} > .pin1", raw)); s.write(tr(f".{ident}_{n} > .pin2","net.GND"))
    x,y=P("FB");  s.write(f'    <chip name="{ident}_FB" footprint="0805" pinLabels={{{{ pin1: "a", pin2: "b" }}}} supplierPartNumbers={{{{ jlcpcb: ["{LCSC["fb"]}"] }}}} pcbX={{{x}}} pcbY={{{y}}} schX={{{sx0+19}}} schY={{{sy0}}} />\n')
    s.write(tr(f".{ident}_FB > .a", raw)); s.write(tr(f".{ident}_FB > .b", f"net.{vout}"))
    x,y=P("Cf");  s.write(cap(f"{ident}_Cf","10uF","1210",LCSC["c10u50"],x,y,sx0+23,sy0))
    s.write(tr(f".{ident}_Cf > .pin1", f"net.{vout}")); s.write(tr(f".{ident}_Cf > .pin2","net.GND"))
    # 追加バルクセラミック (電解廃止の補償)。出力レール - GND 間。
    x,y=P("Cbk"); s.write(cap(f"{ident}_Cbk","22uF","1210",LCSC["c22u25"],x,y,sx0+19,sy0-4))
    if inverting:
        s.write(tr(f".{ident}_Cbk > .pin1","net.GND")); s.write(tr(f".{ident}_Cbk > .pin2", f"net.{vout}"))
    else:
        s.write(tr(f".{ident}_Cbk > .pin1", f"net.{vout}")); s.write(tr(f".{ident}_Cbk > .pin2","net.GND"))
    # 任意 THT 電解ランド (DNP)。極性: buck は pin1=+→Vout / pin2=-→GND、inverting は pin1=+→GND / pin2=-→Vout
    x,y=P("CEH")
    vmax = "25V" if not inverting and vout == "V5P" else "35V"
    if inverting:
        s.write(tht_elec(f"{ident}_CEH", x, y, vmax, "net.GND", f"net.{vout}", sx0+23, sy0-7))
    else:
        s.write(tht_elec(f"{ident}_CEH", x, y, vmax, f"net.{vout}", "net.GND", sx0+23, sy0-7))
    return s.getvalue()

HEADER = open(_HEADER_PATH).read()

body = io.StringIO()
body.write(converter(OFF,"A","V12P","88.7k",LCSC["r887k"],False))
body.write(converter(OFF,"B","V5P","30.9k",LCSC["r309k"],False))
body.write(converter(OFF,"C","V12N","88.7k",LCSC["r887k"],True))

with open(_OUT_PATH,"w") as f:
    f.write(HEADER.replace("/*__CONVERTERS__*/", body.getvalue()))
print("generated")
