// Partch Main Board: Xiao RP2040 + WM8960 + Headphone Output
//
// Xiao RP2040 and WM8960 are represented as generic chips (no JLCPCB part -
// they are modules connected via pin headers, not soldered onto the PCB).
// The headphone jack (PJ-327C-4A) is a JLCPCB part with verified footprint.

import { PJ_327C_4A } from "../imports/PJ_327C_4A"

export default () => (
  <board width="60mm" height="40mm">
    <net name="VCC_3V3" />
    <net name="VCC_5V" />
    <net name="GND" />
    <net name="SDA" />
    <net name="SCL" />
    <net name="I2S_DATA" />
    <net name="I2S_BCLK" />
    <net name="I2S_LRCK" />

    {/* Xiao RP2040 - module on pin headers */}
    <chip
      name="XIAO"
      footprint="dip14"
      pinLabels={{
        pin1: "D0_A0",
        pin2: "D1_A1",
        pin3: "D2_A2",
        pin4: "D3_A3",
        pin5: "D4_SDA",
        pin6: "D5_SCL",
        pin7: "D6_DATA",
        pin8: "D7_RX",
        pin9: "D8_BCLK",
        pin10: "D9",
        pin11: "D10_LRCK",
        pin12: "V3_3",
        pin13: "GND",
        pin14: "V5",
      }}
      schX={-20}
      schY={0}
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
    />

    {/* SparkFun WM8960 Audio Codec - module on pin headers */}
    <chip
      name="WM8960"
      footprint="dip12"
      pinLabels={{
        pin1: "SDA",
        pin2: "SCL",
        pin3: "DDAT",
        pin4: "BCLK",
        pin5: "DLRC",
        pin6: "VIN",
        pin7: "V3_3",
        pin8: "GND",
        pin9: "HPL",
        pin10: "HPR",
        pin11: "AGND",
      }}
      schX={10}
      schY={0}
      schPortArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: ["pin6", "pin7", "pin8", "pin1", "pin2", "pin3", "pin4", "pin5"],
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: ["pin9", "pin10", "pin11"],
        },
      }}
    />

    {/* Headphone Jack (PJ-327C-4A) */}
    {/* pin1=Tip(Left), pin3=Ring(Right), pin4=Sleeve(GND), pin2=TipSW(unused) */}
    <PJ_327C_4A
      name="J_HP"
      schX={30}
      schY={0}
      pcbX={25}
      pcbY={0}
    />

    {/* === I2C bus === */}
    <trace from=".XIAO > .pin5" to="net.SDA" />
    <trace from="net.SDA" to=".WM8960 > .pin1" />
    <trace from=".XIAO > .pin6" to="net.SCL" />
    <trace from="net.SCL" to=".WM8960 > .pin2" />

    {/* === I2S bus === */}
    <trace from=".XIAO > .pin7" to="net.I2S_DATA" />
    <trace from="net.I2S_DATA" to=".WM8960 > .pin3" />
    <trace from=".XIAO > .pin9" to="net.I2S_BCLK" />
    <trace from="net.I2S_BCLK" to=".WM8960 > .pin4" />
    <trace from=".XIAO > .pin11" to="net.I2S_LRCK" />
    <trace from="net.I2S_LRCK" to=".WM8960 > .pin5" />

    {/* === Power === */}
    <trace from=".XIAO > .pin14" to="net.VCC_5V" />
    <trace from="net.VCC_5V" to=".WM8960 > .pin6" />
    <trace from=".XIAO > .pin12" to="net.VCC_3V3" />
    <trace from="net.VCC_3V3" to=".WM8960 > .pin7" />
    <trace from=".XIAO > .pin13" to="net.GND" />
    <trace from="net.GND" to=".WM8960 > .pin8" />

    {/* === Headphone output === */}
    {/* WM8960 HPL -> Jack Tip (Left) */}
    <trace from=".WM8960 > .pin9" to=".J_HP > .pin1" />
    {/* WM8960 HPR -> Jack Ring (Right) */}
    <trace from=".WM8960 > .pin10" to=".J_HP > .pin3" />
    {/* WM8960 AGND -> Jack Sleeve (GND) */}
    <trace from=".WM8960 > .pin11" to=".J_HP > .pin4" />
  </board>
)
