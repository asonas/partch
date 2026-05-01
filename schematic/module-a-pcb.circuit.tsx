// Partch Module A — PCB schematic v1
//
// Physical layout follows docs/modules/module-a-spec.md §5–§7:
//   - Board mounted parallel to a 14HP × 3U Eurorack panel
//   - Top side (panel-facing) holds knobs, jacks, Xiao USB-C
//   - Bottom side holds WM8960, MIDI ICs, SMD passives
//   - USB-C cutout opens through the board so Xiao's connector lines up
//     with the panel opening
//
// PCB origin (0, 0) is the geometric centre of the board.
//   +x = right (panel viewer's right)
//   +y = up (toward panel top)

import { PJ_327C_4A } from "./imports/PJ_327C_4A"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_1N4148WS } from "./imports/A_1N4148WS"
import { A_74HC04D } from "./imports/A_74HC04D"
import { RK09K1130AAU } from "./imports/RK09K1130AAU"

export default () => (
  <board width="65mm" height="120mm">
    {/* ============================================================
         Nets
         ============================================================ */}
    <net name="VCC_5V" />
    <net name="VCC_3V3" />
    <net name="GND" />
    <net name="SDA" />
    <net name="SCL" />
    <net name="I2S_BCLK" />
    <net name="I2S_LRCK" />
    <net name="I2S_DACDAT" />
    <net name="I2S_ADCDAT" />
    <net name="MIDI_RX" />
    <net name="MIDI_THRU_OUT" />
    <net name="ADC0" />
    <net name="ADC1" />
    <net name="ADC2" />
    <net name="ADC3" />
    <net name="LINPUT" />
    <net name="RINPUT" />
    <net name="HPL" />
    <net name="HPR" />

    {/* ============================================================
         Mechanical: M3 mounting holes (4 corners)
         Aligned with the Eurorack panel mounting holes
         ============================================================ */}
    <hole name="MOUNT_TL" diameter="3.2mm" pcbX={-27.94} pcbY={+55} />
    <hole name="MOUNT_TR" diameter="3.2mm" pcbX={+27.94} pcbY={+55} />
    <hole name="MOUNT_BL" diameter="3.2mm" pcbX={-27.94} pcbY={-55} />
    <hole name="MOUNT_BR" diameter="3.2mm" pcbX={+27.94} pcbY={-55} />

    {/* ============================================================
         Silkscreen — panel-side branding
         ============================================================ */}
    <silkscreentext text="PARTCH" pcbX={0} pcbY={+58} fontSize="2.5mm" anchorAlignment="center" />
    <silkscreentext text="MODULE A" pcbX={0} pcbY={+54} fontSize="1.2mm" anchorAlignment="center" />
    <silkscreentext text="A" pcbX={+8} pcbY={+50} fontSize="1.5mm" anchorAlignment="center" />
    <silkscreentext text="D" pcbX={+8} pcbY={+33} fontSize="1.5mm" anchorAlignment="center" />
    <silkscreentext text="S" pcbX={+8} pcbY={+16} fontSize="1.5mm" anchorAlignment="center" />
    <silkscreentext text="R" pcbX={+8} pcbY={-1}  fontSize="1.5mm" anchorAlignment="center" />
    <silkscreentext text="AUDIO IN"   pcbX={+12} pcbY={-18} fontSize="1.0mm" anchorAlignment="center" />
    <silkscreentext text="AUDIO OUT"  pcbX={+12} pcbY={-30} fontSize="1.0mm" anchorAlignment="center" />
    <silkscreentext text="MIDI IN"    pcbX={+12} pcbY={-42} fontSize="1.0mm" anchorAlignment="center" />
    <silkscreentext text="MIDI THRU"  pcbX={+12} pcbY={-54} fontSize="1.0mm" anchorAlignment="center" />
    <silkscreentext text="USB" pcbX={-12} pcbY={-58} fontSize="1.0mm" anchorAlignment="center" />

    {/* ============================================================
         Xiao RP2040 — top side
         Long axis along Y so USB-C connector points to -Y (panel bottom).
         A small rectangular cutout aligns with the panel USB-C opening.
         ============================================================ */}
    <chip
      name="XIAO"
      footprint="dip14"
      pinLabels={{
        pin1: "D0_ADC0",
        pin2: "D1_ADC1",
        pin3: "D2_ADC2",
        pin4: "D3_ADC3",
        pin5: "D4_SDA",
        pin6: "D5_SCL",
        pin7: "D6_DACDAT",
        pin8: "D7_RX",
        pin9: "D8_BCLK",
        pin10: "D9_ADCDAT",
        pin11: "D10_LRCK",
        pin12: "V3_3",
        pin13: "GND",
        pin14: "V5",
      }}
      schX={-30}
      schY={10}
      schPortArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: ["pin1", "pin2", "pin3", "pin4", "pin5", "pin6", "pin7"],
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: ["pin14", "pin13", "pin12", "pin11", "pin10", "pin9", "pin8"],
        },
      }}
      pcbX={0}
      pcbY={-46}
      pcbRotation={90}
      layer="top"
    />
    {/* USB-C panel cutout (rectangular, sits inside the board near the bottom edge) */}
    <cutout shape="rect" width="11mm" height="5mm" pcbX={0} pcbY={-58} />

    {/* ============================================================
         WM8960 SparkFun breakout — bottom side
         Pinout from docs/modules/module-a-spec.md §7.2 (verified from
         SparkFun official board dimensions).
         Real board size 25.4mm × 40.64mm; the dip32 footprint is a
         working approximation — refine via custom footprint later.
         ============================================================ */}
    <chip
      name="WM8960"
      footprint="dip32"
      pinLabels={{
        pin1: "L1_GND",
        pin2: "BCLK",
        pin3: "DLRC",
        pin4: "DDAT",
        pin5: "ALRC",
        pin6: "ADAT",
        pin7: "SCL",
        pin8: "SDA",
        pin9: "V3_3",
        pin10: "L10_GND",
        pin11: "L11_GND",
        pin12: "SPKVDD",
        pin13: "VIN",
        pin14: "EN",
        pin15: "L15_GND",
        pin16: "L16_GND",
        pin17: "R1_GND",
        pin18: "RIN3",
        pin19: "RIN2",
        pin20: "RIN1",
        pin21: "LIN1",
        pin22: "LIN2",
        pin23: "LIN3",
        pin24: "MICB",
        pin25: "HPL",
        pin26: "OUT3",
        pin27: "HPR",
        pin28: "AVDD",
        pin29: "SL_P",
        pin30: "SL_N",
        pin31: "SR_P",
        pin32: "SR_N",
      }}
      schX={5}
      schY={10}
      schPortArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: [
            "pin1", "pin2", "pin3", "pin4", "pin5", "pin6", "pin7", "pin8",
            "pin9", "pin10", "pin11", "pin12", "pin13", "pin14", "pin15", "pin16",
          ],
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: [
            "pin17", "pin18", "pin19", "pin20", "pin21", "pin22", "pin23", "pin24",
            "pin25", "pin26", "pin27", "pin28", "pin29", "pin30", "pin31", "pin32",
          ],
        },
      }}
      pcbX={-12}
      pcbY={+30}
      layer="bottom"
    />

    {/* ============================================================
         ADSR potentiometers — top side, vertical column
         Pitch 17mm, centred on x=0
         ============================================================ */}
    <RK09K1130AAU name="POT_A" schX={-32} schY={-22} pcbX={0} pcbY={+50} layer="top" />
    <RK09K1130AAU name="POT_D" schX={-18} schY={-22} pcbX={0} pcbY={+33} layer="top" />
    <RK09K1130AAU name="POT_S" schX={-4}  schY={-22} pcbX={0} pcbY={+16} layer="top" />
    <RK09K1130AAU name="POT_R" schX={10}  schY={-22} pcbX={0} pcbY={-1}  layer="top" />

    {/* ============================================================
         3.5mm TRS jacks — top side, vertical column
         Pitch 12mm, centred on x=0, top entry (axis to +Z = panel)
         ============================================================ */}
    <PJ_327C_4A name="J_AUDIO_IN"  schX={32} schY={22}  pcbX={0} pcbY={-18} layer="top" />
    <PJ_327C_4A name="J_AUDIO_OUT" schX={32} schY={12}  pcbX={0} pcbY={-30} layer="top" />
    <PJ_327C_4A name="J_MIDI_IN"   schX={32} schY={2}   pcbX={0} pcbY={-42} layer="top" />
    <PJ_327C_4A name="J_MIDI_THRU" schX={32} schY={-8}  pcbX={0} pcbY={-54} layer="top" />

    {/* ============================================================
         MIDI input optocoupler (H11L1S, SOP-6) — bottom side
         ============================================================ */}
    <H11L1S_TA_ name="U_OPTO" schX={20} schY={-15} pcbX={+18} pcbY={-42} layer="bottom" />

    {/* MIDI input current limit (220Ω) and pull-up (470Ω) — bottom */}
    <resistor
      name="R_MIDI_IN"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={26}
      schY={-12}
      pcbX={+24}
      pcbY={-42}
      layer="bottom"
    />
    <resistor
      name="R_MIDI_PULLUP"
      resistance="470"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23162"] }}
      schX={14}
      schY={-22}
      schRotation="90deg"
      pcbX={+18}
      pcbY={-46}
      layer="bottom"
    />
    <A_1N4148WS name="D_MIDI_PROT" schX={22} schY={-18} pcbX={+22} pcbY={-46} layer="bottom" />

    {/* ============================================================
         Hard MIDI THRU buffer (74HC04 hex inverter, SOP-14) — bottom
         ============================================================ */}
    <A_74HC04D name="U_THRU" schX={5} schY={-15} pcbX={-18} pcbY={-50} layer="bottom" />

    {/* MIDI THRU current-limit resistors (Tip + Ring) — bottom */}
    <resistor
      name="R_THRU_TIP"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={24}
      schY={-8}
      pcbX={-10}
      pcbY={-54}
      layer="bottom"
    />
    <resistor
      name="R_THRU_RING"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={24}
      schY={-5}
      pcbX={-6}
      pcbY={-54}
      layer="bottom"
    />

    {/* ============================================================
         Traces — power
         ============================================================ */}
    <trace from=".XIAO > .V5" to="net.VCC_5V" />
    <trace from="net.VCC_5V" to=".WM8960 > .VIN" />
    <trace from=".XIAO > .V3_3" to="net.VCC_3V3" />
    <trace from="net.VCC_3V3" to=".WM8960 > .V3_3" />
    <trace from=".XIAO > .GND" to="net.GND" />
    <trace from="net.GND" to=".WM8960 > .L1_GND" />
    <trace from="net.GND" to=".WM8960 > .R1_GND" />

    {/* ============================================================
         Traces — I2C control
         ============================================================ */}
    <trace from=".XIAO > .D4_SDA" to="net.SDA" />
    <trace from="net.SDA" to=".WM8960 > .SDA" />
    <trace from=".XIAO > .D5_SCL" to="net.SCL" />
    <trace from="net.SCL" to=".WM8960 > .SCL" />

    {/* ============================================================
         Traces — I2S (bidirectional) + LRCK bridge
         ============================================================ */}
    <trace from=".XIAO > .D6_DACDAT" to="net.I2S_DACDAT" />
    <trace from="net.I2S_DACDAT" to=".WM8960 > .DDAT" />
    <trace from=".XIAO > .D9_ADCDAT" to="net.I2S_ADCDAT" />
    <trace from="net.I2S_ADCDAT" to=".WM8960 > .ADAT" />
    <trace from=".XIAO > .D8_BCLK" to="net.I2S_BCLK" />
    <trace from="net.I2S_BCLK" to=".WM8960 > .BCLK" />
    <trace from=".XIAO > .D10_LRCK" to="net.I2S_LRCK" />
    <trace from="net.I2S_LRCK" to=".WM8960 > .DLRC" />
    <trace from="net.I2S_LRCK" to=".WM8960 > .ALRC" />

    {/* ============================================================
         Traces — ADSR potentiometers (pin1=GND, pin2=wiper, pin3=3V3)
         ============================================================ */}
    <trace from=".POT_A > .pin1" to="net.GND" />
    <trace from=".POT_A > .pin3" to="net.VCC_3V3" />
    <trace from=".POT_A > .pin2" to="net.ADC0" />
    <trace from="net.ADC0" to=".XIAO > .D0_ADC0" />

    <trace from=".POT_D > .pin1" to="net.GND" />
    <trace from=".POT_D > .pin3" to="net.VCC_3V3" />
    <trace from=".POT_D > .pin2" to="net.ADC1" />
    <trace from="net.ADC1" to=".XIAO > .D1_ADC1" />

    <trace from=".POT_S > .pin1" to="net.GND" />
    <trace from=".POT_S > .pin3" to="net.VCC_3V3" />
    <trace from=".POT_S > .pin2" to="net.ADC2" />
    <trace from="net.ADC2" to=".XIAO > .D2_ADC2" />

    <trace from=".POT_R > .pin1" to="net.GND" />
    <trace from=".POT_R > .pin3" to="net.VCC_3V3" />
    <trace from=".POT_R > .pin2" to="net.ADC3" />
    <trace from="net.ADC3" to=".XIAO > .D3_ADC3" />

    {/* ============================================================
         Traces — Audio IN (TRS jack → WM8960 LIN1/RIN1)
         ============================================================ */}
    <trace from=".J_AUDIO_IN > .pin1" to="net.LINPUT" />
    <trace from="net.LINPUT" to=".WM8960 > .LIN1" />
    <trace from=".J_AUDIO_IN > .pin3" to="net.RINPUT" />
    <trace from="net.RINPUT" to=".WM8960 > .RIN1" />
    <trace from=".J_AUDIO_IN > .pin4" to="net.GND" />

    {/* ============================================================
         Traces — Audio OUT (WM8960 HPL/HPR → TRS jack)
         ============================================================ */}
    <trace from=".WM8960 > .HPL" to="net.HPL" />
    <trace from="net.HPL" to=".J_AUDIO_OUT > .pin1" />
    <trace from=".WM8960 > .HPR" to="net.HPR" />
    <trace from="net.HPR" to=".J_AUDIO_OUT > .pin3" />
    <trace from=".J_AUDIO_OUT > .pin4" to="net.GND" />

    {/* ============================================================
         Traces — MIDI IN (TRS Type A current loop → optocoupler)
         ============================================================ */}
    <trace from=".J_MIDI_IN > .pin3" to=".R_MIDI_IN > .pin1" />
    <trace from=".R_MIDI_IN > .pin2" to=".U_OPTO > .AN" />
    <trace from=".U_OPTO > .CAT" to=".J_MIDI_IN > .pin1" />
    <trace from=".J_MIDI_IN > .pin4" to="net.GND" />
    <trace from=".R_MIDI_IN > .pin2" to=".D_MIDI_PROT > .K" />
    <trace from=".D_MIDI_PROT > .A" to=".U_OPTO > .CAT" />
    <trace from=".U_OPTO > .VCC" to="net.VCC_3V3" />
    <trace from=".U_OPTO > .GND" to="net.GND" />
    <trace from=".U_OPTO > .VO" to=".R_MIDI_PULLUP > .pin1" />
    <trace from=".R_MIDI_PULLUP > .pin2" to="net.VCC_3V3" />
    <trace from=".U_OPTO > .VO" to="net.MIDI_RX" />
    <trace from="net.MIDI_RX" to=".XIAO > .D7_RX" />

    {/* ============================================================
         Traces — Hard MIDI THRU (74HC04 → TRS THRU jack)
         ============================================================ */}
    <trace from="net.MIDI_RX" to=".U_THRU > .1A" />
    <trace from=".U_THRU > .1Y" to="net.MIDI_THRU_OUT" />
    <trace from="net.MIDI_THRU_OUT" to=".R_THRU_TIP > .pin1" />
    <trace from=".R_THRU_TIP > .pin2" to=".J_MIDI_THRU > .pin1" />
    <trace from="net.VCC_3V3" to=".R_THRU_RING > .pin1" />
    <trace from=".R_THRU_RING > .pin2" to=".J_MIDI_THRU > .pin3" />
    <trace from=".J_MIDI_THRU > .pin4" to="net.GND" />

    {/* 74HC04 power and unused-input clamping */}
    <trace from=".U_THRU > .VCC" to="net.VCC_3V3" />
    <trace from=".U_THRU > .GND" to="net.GND" />
    <trace from=".U_THRU > .2A" to="net.GND" />
    <trace from=".U_THRU > .3A" to="net.GND" />
    <trace from=".U_THRU > .4A" to="net.GND" />
    <trace from=".U_THRU > .5A" to="net.GND" />
    <trace from=".U_THRU > .6A" to="net.GND" />
  </board>
)
