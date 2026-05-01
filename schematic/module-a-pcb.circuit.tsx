// Partch Module A — PCB schematic
//
// Single-board layout integrating:
//   - Xiao RP2040 (pin headers)
//   - SparkFun WM8960 audio codec breakout (pin headers, expanded I/O for line-in)
//   - 4 × ADSR potentiometers (ALPS RK09K1130AAU, 10kΩ B-curve)
//   - 4 × 3.5mm TRS jacks (PJ-327C-4A): Audio IN, Audio OUT, MIDI IN, MIDI THRU
//   - H11L1S optocoupler (MIDI input galvanic isolation)
//   - 74HC04 hex inverter (hard MIDI THRU buffer; restores polarity from
//     H11L1's active-LOW output and isolates the THRU loop from the MCU)
//   - Current-limit / pull-up resistors and reverse-protection diode
//
// Pin allocation matches the project memory's 11-pin Xiao plan:
//   D0..D3 → ADC0..3 (ADSR)
//   D4/D5  → I2C SDA/SCL (WM8960 control)
//   D6     → I2S DACDAT (Xiao → WM8960)
//   D7     → UART0 RX  (MIDI IN, post-opto)
//   D8     → I2S BCLK
//   D9     → I2S ADCDAT (WM8960 → Xiao, line-in path)
//   D10    → I2S LRCLK

import { PJ_327C_4A } from "./imports/PJ_327C_4A"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_1N4148WS } from "./imports/A_1N4148WS"
import { A_74HC04D } from "./imports/A_74HC04D"
import { RK09K1130AAU } from "./imports/RK09K1130AAU"

export default () => (
  <board width="90mm" height="125mm">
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
         Xiao RP2040 — represented as a 14-pin header module
         Left column  (pin1..pin7):  D0..D6
         Right column (pin14..pin8): V5, GND, V3.3, D10, D9, D8, D7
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
      pcbX={-25}
      pcbY={20}
    />

    {/* ============================================================
         WM8960 SparkFun breakout — 16+16 pin module on female sockets
         Pinout verified from SparkFun official board dimensions image
         (2026-05-01). See docs/modules/module-a-spec.md §7.2.

         Left header  L1..L16 → pin1..pin16
         Right header R1..R16 → pin17..pin32 (top R1=pin17, bottom R16=pin32)

         Board size: 25.4mm (W) × 40.64mm (H), header pitch 2.54mm,
         left/right header inner X = ±10.16mm (from board centre).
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
      pcbX={5}
      pcbY={20}
    />

    {/* ============================================================
         ADSR potentiometers (RK09K1130AAU 10kΩ B-curve)
         pin1 → GND, pin2 → wiper (ADC), pin3 → 3V3
         ============================================================ */}
    <RK09K1130AAU name="POT_A" schX={-32} schY={-22} pcbX={-25} pcbY={-25} />
    <RK09K1130AAU name="POT_D" schX={-18} schY={-22} pcbX={-10} pcbY={-25} />
    <RK09K1130AAU name="POT_S" schX={-4}  schY={-22} pcbX={5}   pcbY={-25} />
    <RK09K1130AAU name="POT_R" schX={10}  schY={-22} pcbX={20}  pcbY={-25} />

    {/* ============================================================
         3.5mm TRS jacks (PJ-327C-4A)
         pin1 = Tip, pin2 = Tip switch (unused), pin3 = Ring, pin4 = Sleeve
         ============================================================ */}
    <PJ_327C_4A name="J_AUDIO_IN"  schX={32} schY={22} pcbX={36} pcbY={45} />
    <PJ_327C_4A name="J_AUDIO_OUT" schX={32} schY={12} pcbX={36} pcbY={28} />
    <PJ_327C_4A name="J_MIDI_IN"   schX={32} schY={2}  pcbX={36} pcbY={11} />
    <PJ_327C_4A name="J_MIDI_THRU" schX={32} schY={-8} pcbX={36} pcbY={-6} />

    {/* ============================================================
         MIDI input optocoupler (H11L1S, SOP-6)
         Pin labels from the imported component:
           AN, CAT, NC, VO, GND, VCC
         ============================================================ */}
    <H11L1S_TA_ name="U_OPTO" schX={20} schY={-15} pcbX={12} pcbY={20} />

    {/* MIDI input current limit (220Ω) and pull-up (470Ω) */}
    <resistor
      name="R_MIDI_IN"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={26}
      schY={-12}
      pcbX={22}
      pcbY={26}
    />
    <resistor
      name="R_MIDI_PULLUP"
      resistance="470"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23162"] }}
      schX={14}
      schY={-22}
      schRotation="90deg"
      pcbX={5}
      pcbY={20}
    />
    <A_1N4148WS name="D_MIDI_PROT" schX={22} schY={-18} pcbX={20} pcbY={20} />

    {/* ============================================================
         Hard MIDI THRU buffer (74HC04 hex inverter, SOP-14)
         Inverter 1 (1A → 1Y) restores MIDI polarity — H11L1 output is
         active-LOW; inverting it once produces the standard MIDI line.
         Inverters 2..6 are unused; their inputs are tied to GND.
         ============================================================ */}
    <A_74HC04D name="U_THRU" schX={5} schY={-15} pcbX={-10} pcbY={0} />

    {/* MIDI THRU current-limit resistors (Tip + Ring per MIDI spec) */}
    <resistor
      name="R_THRU_TIP"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={24}
      schY={-8}
      pcbX={26}
      pcbY={-2}
    />
    <resistor
      name="R_THRU_RING"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={24}
      schY={-5}
      pcbX={28}
      pcbY={-10}
    />

    {/* ============================================================
         Traces — power
         ============================================================ */}
    <trace from=".XIAO > .V5" to="net.VCC_5V" />
    <trace from="net.VCC_5V" to=".WM8960 > .VIN" />
    <trace from=".XIAO > .V3_3" to="net.VCC_3V3" />
    <trace from="net.VCC_3V3" to=".WM8960 > .V3_3" />
    <trace from=".XIAO > .GND" to="net.GND" />
    {/* WM8960 has multiple GND pins; tie one each from left/right header */}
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
         Traces — I2S (bidirectional)
         ============================================================ */}
    <trace from=".XIAO > .D6_DACDAT" to="net.I2S_DACDAT" />
    <trace from="net.I2S_DACDAT" to=".WM8960 > .DDAT" />
    <trace from=".XIAO > .D9_ADCDAT" to="net.I2S_ADCDAT" />
    <trace from="net.I2S_ADCDAT" to=".WM8960 > .ADAT" />
    <trace from=".XIAO > .D8_BCLK" to="net.I2S_BCLK" />
    <trace from="net.I2S_BCLK" to=".WM8960 > .BCLK" />
    <trace from=".XIAO > .D10_LRCK" to="net.I2S_LRCK" />
    <trace from="net.I2S_LRCK" to=".WM8960 > .DLRC" />
    {/* DAC and ADC share the LRCK on this board: bridge ALRC to DLRC */}
    <trace from="net.I2S_LRCK" to=".WM8960 > .ALRC" />

    {/* ============================================================
         Traces — ADSR potentiometers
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
         Traces — Audio IN (TRS jack → WM8960 LINPUT/RINPUT)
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
    {/* Ring (current source) → 220Ω → opto anode */}
    <trace from=".J_MIDI_IN > .pin3" to=".R_MIDI_IN > .pin1" />
    <trace from=".R_MIDI_IN > .pin2" to=".U_OPTO > .AN" />
    {/* Tip (current sink) → opto cathode */}
    <trace from=".U_OPTO > .CAT" to=".J_MIDI_IN > .pin1" />
    {/* Sleeve → GND (Type A) */}
    <trace from=".J_MIDI_IN > .pin4" to="net.GND" />
    {/* 1N4148WS reverse-protection across the LED */}
    <trace from=".R_MIDI_IN > .pin2" to=".D_MIDI_PROT > .K" />
    <trace from=".D_MIDI_PROT > .A" to=".U_OPTO > .CAT" />
    {/* Opto power, pull-up, output to UART */}
    <trace from=".U_OPTO > .VCC" to="net.VCC_3V3" />
    <trace from=".U_OPTO > .GND" to="net.GND" />
    <trace from=".U_OPTO > .VO" to=".R_MIDI_PULLUP > .pin1" />
    <trace from=".R_MIDI_PULLUP > .pin2" to="net.VCC_3V3" />
    <trace from=".U_OPTO > .VO" to="net.MIDI_RX" />
    <trace from="net.MIDI_RX" to=".XIAO > .D7_RX" />

    {/* ============================================================
         Traces — Hard MIDI THRU (74HC04 inverter → TRS THRU jack)
         ============================================================ */}
    <trace from="net.MIDI_RX" to=".U_THRU > .1A" />
    <trace from=".U_THRU > .1Y" to="net.MIDI_THRU_OUT" />
    <trace from="net.MIDI_THRU_OUT" to=".R_THRU_TIP > .pin1" />
    <trace from=".R_THRU_TIP > .pin2" to=".J_MIDI_THRU > .pin1" />
    {/* Ring is the current source (3V3 through 220Ω) per MIDI spec */}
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
