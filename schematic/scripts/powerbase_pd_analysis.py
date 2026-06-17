#!/usr/bin/env python3
"""PowerBase PD パワーステージの静的安全性検証.

回路図 (powerbase-pd-pcb.circuit.tsx) の定数を入力に, スイッチング電源として
危険箇所がないかを解析的にチェックする. SPICE 過渡解析の前段として行う
「設計レビュー計算」に相当する. 値はデータシート公称を仮定 (要実機/データシート確認の
ものは VERIFY と注記).

実行: python3 powerbase_pd_analysis.py
"""

# ---- 共通条件 --------------------------------------------------------------
VIN_NOM = 20.0      # PD ネゴ後の入力電圧 (V)
VIN_MAX = 21.0      # PD 20V +5% 許容
FSW = 500e3         # TPS5430 スイッチング周波数 (Hz)
VREF = 1.221        # TPS5430 帰還基準電圧 (V)

# 部品定格 (データシート公称 / VERIFY=要確認)
L_VAL = 22e-6                 # SWPA6045S220MT インダクタンス (H)
L_ISAT = 2.3                  # SWPA6045S220MT 飽和電流 (A)  [VERIFY: Sunlord datasheet]
IC_ILIM_MIN = 4.0            # TPS5430 高側電流制限 最小 (A)  [SLVS632]
IC_VIN_ABSMAX = 36.0        # TPS5430 VIN 絶対最大 (V, IC GND 基準)
DIODE_VR = 40.0              # SS34 逆耐圧 (V)
DIODE_IF = 3.0               # SS34 平均順電流 (A)
DIODE_VF = 0.5               # SS34 順方向電圧 概算 (V)
TVS_VRWM = 24.0             # SMAJ24A スタンドオフ電圧 (V)
TVS_VC = 38.9               # SMAJ24A クランプ電圧 @Ipp (V)
PTC_IHOLD = 2.0             # BSMD1812-200-30V ホールド電流 (A, 25C)
EFF = 0.88                  # 想定効率
THETA_JA = 40.0             # TPS5430 SO-8 PowerPAD + サーマルビア + GNDベタ 概算 (C/W) [VERIFY]
TA = 40.0                   # 周囲温度 想定 (C)
TJ_MAX = 125.0              # TPS5430 接合部最大 (C)

PASS, WARN, FAIL = "PASS", "WARN", "FAIL"
results = []
def check(name, status, detail):
    results.append((status, name, detail))

# ---- 1. 帰還分圧 → 出力電圧 ------------------------------------------------
def vout(rtop, rbot):
    return VREF * (1 + rtop / rbot)

rails = {
    "+12V (buck A)":     dict(rtop=88.7e3, rbot=10e3, target=12.0, iout=1.0,  topo="buck"),
    "+5V  (buck B)":     dict(rtop=30.9e3, rbot=10e3, target=5.0,  iout=1.0,  topo="buck"),
    "-12V (inverting C)":dict(rtop=88.7e3, rbot=10e3, target=12.0, iout=0.9,  topo="inverting"),
}
for name, r in rails.items():
    vo = vout(r["rtop"], r["rbot"])
    err = (vo - r["target"]) / r["target"] * 100
    st = PASS if abs(err) < 2 else WARN
    sign = "-" if r["topo"] == "inverting" else "+"
    check(f"出力電圧 {name}", st, f"{sign}{vo:.2f}V (目標 {sign}{r['target']}V, 誤差 {err:+.1f}%)")
    r["vout"] = vo

# ---- 2. デューティ比 -------------------------------------------------------
def duty(name, r, vin):
    vo = r["vout"]
    if r["topo"] == "buck":
        d = (vo + DIODE_VF) / vin          # 非同期 buck (ダイオード整流)
    else:
        d = (vo + DIODE_VF) / (vin + vo + DIODE_VF)  # inverting buck-boost
    return d

# ---- 3. インダクタ リップル/ピーク電流 & 飽和余裕 --------------------------
for name, r in rails.items():
    d = duty(name, r, VIN_NOM)
    vo = r["vout"]
    if r["topo"] == "buck":
        # ΔIL = Vo*(1-D)/(L*fsw)。平均インダクタ電流 = Iout
        dil = vo * (1 - d) / (L_VAL * FSW)
        il_avg = r["iout"]
    else:
        # inverting: 平均インダクタ電流 = Iout/(1-D), ΔIL = Vin*D/(L*fsw)
        il_avg = r["iout"] / (1 - d)
        dil = VIN_NOM * d / (L_VAL * FSW)
    il_peak = il_avg + dil / 2
    r["il_peak"] = il_peak
    # 飽和余裕
    sat_margin = (L_ISAT - il_peak) / L_ISAT * 100
    st = PASS if il_peak < L_ISAT * 0.85 else (WARN if il_peak < L_ISAT else FAIL)
    check(f"インダクタ飽和 {name}", st,
          f"D={d:.3f}, IL_avg={il_avg:.2f}A, ΔIL={dil:.2f}App, IL_peak={il_peak:.2f}A "
          f"vs Isat={L_ISAT}A (余裕 {sat_margin:.0f}%)")
    # IC 電流制限
    st2 = PASS if il_peak < IC_ILIM_MIN * 0.8 else (WARN if il_peak < IC_ILIM_MIN else FAIL)
    check(f"IC電流制限 {name}", st2, f"IL_peak={il_peak:.2f}A vs ILIM_min={IC_ILIM_MIN}A")

# ---- 4. 絶対最大電圧: inverting IC の VIN-to-ICGND ------------------------
# inverting では IC GND = -12V。VIN ピンは VBUS。よって IC が見る電圧 = VBUS - (-Vout)
vin_ic_inv_nom = VIN_NOM + rails["-12V (inverting C)"]["vout"]
vin_ic_inv_max = VIN_MAX + rails["-12V (inverting C)"]["vout"]
st = PASS if vin_ic_inv_max < IC_VIN_ABSMAX * 0.95 else (WARN if vin_ic_inv_max < IC_VIN_ABSMAX else FAIL)
check("inverting IC VIN耐圧 (定常)", st,
      f"VBUS-(-12V)={vin_ic_inv_nom:.0f}V (max {vin_ic_inv_max:.0f}V) vs 絶対最大 {IC_VIN_ABSMAX}V "
      f"(余裕 {(IC_VIN_ABSMAX-vin_ic_inv_max):.0f}V)")

# buck 側 IC VIN
st = PASS if VIN_MAX < IC_VIN_ABSMAX * 0.9 else WARN
check("buck IC VIN耐圧", st, f"VBUS_max={VIN_MAX}V vs 絶対最大 {IC_VIN_ABSMAX}V")

# ---- 5. TVS コーディネーション --------------------------------------------
# 標準動作: スタンドオフ > 動作電圧でなければ常時リーク/発熱
st = PASS if TVS_VRWM > VIN_MAX else FAIL
check("TVS スタンドオフ vs 動作電圧", st,
      f"Vrwm={TVS_VRWM}V > VBUS_max={VIN_MAX}V "
      f"({'動作中は非導通=OK' if TVS_VRWM>VIN_MAX else '常時導通の恐れ'})")
# buck IC 保護: クランプ電圧 vs buck IC 絶対最大
st = PASS if TVS_VC < IC_VIN_ABSMAX else WARN
check("TVS クランプ vs buck IC", st,
      f"Vclamp={TVS_VC}V vs buck IC絶対最大={IC_VIN_ABSMAX}V "
      f"({'保護成立' if TVS_VC<IC_VIN_ABSMAX else 'クランプがabs maxを超過'})")
# inverting IC 保護: TVS は VBUS-GND をクランプするが inverting IC は -12V 基準
# サージ時 IC が見る電圧 = Vclamp - (-12V)
vin_ic_surge = TVS_VC + rails["-12V (inverting C)"]["vout"]
st = WARN if vin_ic_surge > IC_VIN_ABSMAX else PASS
check("TVS クランプ vs inverting IC", st,
      f"サージ時 inverting IC = Vclamp-(-12V) = {vin_ic_surge:.0f}V vs 絶対最大 {IC_VIN_ABSMAX}V "
      f"({'!! abs max 超過: -12V基準のためTVSで保護しきれない' if vin_ic_surge>IC_VIN_ABSMAX else 'OK'})")

# ---- 6. コンデンサ耐圧ストレス --------------------------------------------
# C_Cin は VBUS(20V) と C_RAW(-12V) 間 = 32V ストレス。部品は 10uF/50V (C77102)
cap_checks = [
    ("入力 C2/A_Cin/B_Cin 10uF/50V", VIN_MAX, 50),
    ("inverting C_Cin 10uF/50V (VBUS-(-12V))", VIN_MAX + 12, 50),
    ("出力 22uF/25V (±12V レール)", 12.05, 25),
    ("出力 22uF/25V (+5V レール)", 4.99, 25),
    ("入力電解 CE0 100uF/35V", VIN_MAX, 35),
    ("出力電解 100uF/35V (±12V)", 12.05, 35),
]
for nm, vstress, vrate in cap_checks:
    ratio = vstress / vrate
    # セラミックは DC バイアスで実効容量が落ちるため 0.7 以上で WARN
    st = PASS if ratio < 0.7 else (WARN if ratio < 0.9 else FAIL)
    check(f"コンデンサ耐圧 {nm}", st,
          f"ストレス {vstress:.0f}V / 定格 {vrate}V = {ratio*100:.0f}% "
          f"{'(DCバイアスで実効容量低下に注意)' if ratio>=0.6 else ''}")

# ---- 7. ダイオード (SS34) ストレス -----------------------------------------
# buck: PH ノードが OFF 時 ~ -Vf, ON 時 ~ VBUS。逆耐圧ストレス = VBUS
# inverting: ダイオード逆電圧 = VBUS + |Vout| = 32V
for name, r in rails.items():
    if r["topo"] == "buck":
        vr_stress = VIN_MAX
    else:
        vr_stress = VIN_MAX + r["vout"]
    ratio = vr_stress / DIODE_VR
    st = PASS if ratio < 0.8 else (WARN if ratio < 1.0 else FAIL)
    check(f"ダイオード逆耐圧 {name}", st,
          f"逆電圧ストレス {vr_stress:.0f}V vs SS34 Vr={DIODE_VR}V ({ratio*100:.0f}%)")

# ---- 8. 入力電流 vs PTC ヒューズ -------------------------------------------
pout = sum(r["vout"] * r["iout"] for r in rails.values())
pin = pout / EFF
iin = pin / VIN_NOM
margin = (PTC_IHOLD - iin) / PTC_IHOLD * 100
st = PASS if iin < PTC_IHOLD * 0.8 else (WARN if iin < PTC_IHOLD else FAIL)
check("PTC ヒューズ ホールド電流", st,
      f"Pout={pout:.1f}W, Pin={pin:.1f}W@{EFF*100:.0f}%, Iin={iin:.2f}A vs Ihold={PTC_IHOLD}A "
      f"(余裕 {margin:.0f}%; 高温でホールド電流は低下)")

# ---- 9. IC 損失 & 熱 (最も発熱する inverting を代表に概算) -----------------
# 概算: 導通損 (Rdson) + ダイオード損 + スイッチング損 は簡略化し IC 内 FET 導通損のみ概算
RDSON = 0.11  # TPS5430 高側 FET Rds(on) 概算 (Ω)
for name, r in rails.items():
    d = duty(name, r, VIN_NOM)
    il = r.get("il_peak", r["iout"])
    irms_sw = (r["il_peak"]) * (d ** 0.5)  # 簡略 RMS
    pcond = irms_sw**2 * RDSON
    # ダイオード損 (非同期): Vf * Iout * (1-D)
    pdiode = DIODE_VF * r["iout"] * (1 - d)
    p_ic = pcond  # IC 内損失 (FET) のみ
    tj = TA + p_ic * THETA_JA
    st = PASS if tj < TJ_MAX * 0.8 else (WARN if tj < TJ_MAX else FAIL)
    check(f"IC 接合部温度 {name}", st,
          f"P_FET≈{pcond:.2f}W (D={d:.2f}), Tj≈{tj:.0f}C @Ta={TA}C,θ={THETA_JA}C/W "
          f"(Pdiode≈{pdiode:.2f}W は基板へ)")

# ---- 出力 ------------------------------------------------------------------
order = {FAIL: 0, WARN: 1, PASS: 2}
results.sort(key=lambda x: order[x[0]])
n = {PASS: 0, WARN: 0, FAIL: 0}
print("=" * 78)
print("PowerBase PD パワーステージ 静的安全性検証")
print("=" * 78)
for status, name, detail in results:
    n[status] += 1
    print(f"[{status}] {name}\n        {detail}")
print("=" * 78)
print(f"PASS={n[PASS]}  WARN={n[WARN]}  FAIL={n[FAIL]}")
print("注: L_ISAT, θ_JA は要データシート/実測確認 (VERIFY)。本検証は静的計算で,"
      " 過渡安定性 (位相余裕) は SPICE/実機で別途確認。")
