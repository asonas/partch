import { Fragment, type ReactElement } from "react"
import { RP2350A } from "../../imports/RP2350A"
import { W25Q128JVSIQ } from "../../imports/W25Q128JVSIQ"
import { TYPE_C_16PLC_H10_0 } from "../../imports/TYPE_C_16PLC_H10_0"
import { USBLC6_2SC6 } from "../../imports/USBLC6_2SC6"
import { B5819W } from "../../imports/B5819W"
import { TS_1187A_B_A_B } from "../../imports/TS_1187A_B_A_B"

// The USB mechanical stack is specified separately from this electrical prototype.
export function Rp2350Control(): ReactElement {
  return (
    <group pcbX={0} pcbY={0} schX={55} schY={0} schLayout={{ grid: true, gridCols: 7, gridGap: 6 }}>
      {[
        "RP_3V3", "RP_1V1", "RP_AVDD", "RP_ADC_AVDD", "RP_5V",
        "RP_USB_VBUS", "RP_USB_DP_CONN", "RP_USB_DM_CONN", "RP_USB_DP",
        "RP_USB_DM", "RP_USB_SENSE", "RP_QSPI_CS", "RP_XOUT", "RP_BOOT",
        "RP_RUN", "RP_TX", "RP_RX", "SEED_TX", "SEED_RX",
      ].map((name) => <Fragment key={name}><net name={name} /></Fragment>)}

      <RP2350A name="U_RP" layer="top" pcbX={-5} pcbY={7} />
      {[
        ["IOVDD1", "RP_3V3"], ["IOVDD2", "RP_3V3"], ["IOVDD3", "RP_3V3"],
        ["IOVDD4", "RP_3V3"], ["IOVDD5", "RP_3V3"], ["IOVDD6", "RP_3V3"],
        ["QSPI_IOVDD", "RP_3V3"], ["USB_OTP_VDD", "RP_3V3"],
        ["VREG_VIN", "RP_3V3"], ["VREG_AVDD", "RP_AVDD"],
        ["ADC_AVDD", "RP_ADC_AVDD"], ["GND", "DGND"], ["VREG_PGND", "DGND"],
        ["DVDD1", "RP_1V1"], ["DVDD2", "RP_1V1"], ["DVDD3", "RP_1V1"],
        ["VREG_FB", "RP_1V1"], ["USB_DP", "RP_USB_DP"], ["USB_DM", "RP_USB_DM"],
        ["QSPI_SS", "RP_QSPI_CS"], ["RUN", "RP_RUN"],
        ["GPIO0", "RP_TX"], ["GPIO1", "RP_RX"], ["GPIO2", "RP_USB_SENSE"],
      ].map(([pin, net]) => <Fragment key={pin}><trace from={`.U_RP > .${pin}`} to={`net.${net}`} /></Fragment>)}

      <W25Q128JVSIQ name="U_RP_FLASH" layer="top" pcbX={7} pcbY={7} pcbRotation={90} />
      {[
        ["QSPI_SCLK", "CLK"], ["QSPI_SD0", "DI"], ["QSPI_SD1", "DO"],
        ["QSPI_SD2", "IO2"], ["QSPI_SD3", "IO3"],
      ].map(([rp, flash]) => <Fragment key={rp}><trace from={`.U_RP > .${rp}`} to={`.U_RP_FLASH > .${flash}`} /></Fragment>)}
      <trace from=".U_RP_FLASH > .CS" to="net.RP_QSPI_CS" />
      <trace from=".U_RP_FLASH > .VCC" to="net.RP_3V3" />
      <trace from=".U_RP_FLASH > .GND" to="net.DGND" />

      <chip name="Y_RP" manufacturerPartNumber="ABM8-272-T3" supplierPartNumbers={{ jlcpcb: ["C20625731"] }}
        pinLabels={{ pin1: "X1", pin2: "GND1", pin3: "X2", pin4: "GND2" }}
        layer="top" pcbX={-14} pcbY={7}
        footprint={<footprint>
          <smtpad portHints={["pin1"]} shape="rect" pcbX={-1.1} pcbY={-0.8} width={1.4} height={1.1} />
          <smtpad portHints={["pin2"]} shape="rect" pcbX={1.1} pcbY={-0.8} width={1.4} height={1.1} />
          <smtpad portHints={["pin3"]} shape="rect" pcbX={1.1} pcbY={0.8} width={1.4} height={1.1} />
          <smtpad portHints={["pin4"]} shape="rect" pcbX={-1.1} pcbY={0.8} width={1.4} height={1.1} />
          <silkscreenrect width={3.2} height={2.5} />
        </footprint>} />
      <trace from=".Y_RP > .X1" to=".U_RP > .XIN" />
      <trace from=".Y_RP > .X2" to="net.RP_XOUT" />
      <trace from=".Y_RP > .GND1" to="net.DGND" />
      <trace from=".Y_RP > .GND2" to="net.DGND" />

      {/* Abracon's dot marks the LX end; regulator loop routing remains a release gate. */}
      <inductor name="L_RP" inductance="3.3uH" manufacturerPartNumber="AOTA-B201610S3R3-101-T"
        layer="top" pcbX={-3} pcbY={0}
        footprint={<footprint>
          <smtpad portHints={["pin1"]} shape="rect" pcbX={1} pcbY={0} width={1} height={1.6} />
          <smtpad portHints={["pin2"]} shape="rect" pcbX={-1} pcbY={0} width={1} height={1.6} />
          <silkscreenrect width={2} height={1.6} />
          <silkscreencircle pcbX={1} pcbY={1.15} radius={0.15} isFilled />
        </footprint>} />
      <trace from=".L_RP > .pin1" to=".U_RP > .VREG_LX" />
      <trace from=".L_RP > .pin2" to="net.RP_1V1" />

      <TYPE_C_16PLC_H10_0 name="J_RP_USB" layer="top" pcbX={-8} pcbY={-48} />
      {[
        ["A1", "DGND"], ["A12", "DGND"], ["B1", "DGND"], ["B12", "DGND"],
        ["pin1", "DGND"], ["pin2", "DGND"], ["pin3", "DGND"], ["pin4", "DGND"],
        ["A4", "RP_USB_VBUS"], ["A9", "RP_USB_VBUS"], ["B4", "RP_USB_VBUS"], ["B9", "RP_USB_VBUS"],
        ["A6", "RP_USB_DP_CONN"], ["B6", "RP_USB_DP_CONN"],
        ["A7", "RP_USB_DM_CONN"], ["B7", "RP_USB_DM_CONN"],
      ].map(([pin, net]) => <Fragment key={pin}><trace from={`.J_RP_USB > .${pin}`} to={`net.${net}`} /></Fragment>)}
      <USBLC6_2SC6 name="U_RP_ESD" layer="top" pcbX={-15} pcbY={-42} />
      <trace from=".U_RP_ESD > .pin1" to="net.RP_USB_DP_CONN" />
      <trace from=".U_RP_ESD > .pin3" to="net.RP_USB_DM_CONN" />
      <trace from=".U_RP_ESD > .GND" to="net.DGND" />
      <trace from=".U_RP_ESD > .VBUS" to="net.RP_USB_VBUS" />

      <B5819W name="D_RP_USB" layer="top" pcbX={-15} pcbY={-1} />
      <B5819W name="D_RP_RACK" layer="top" pcbX={-15} pcbY={-4} />
      <trace from=".D_RP_USB > .anode" to="net.RP_USB_VBUS" />
      <trace from=".D_RP_RACK > .anode" to="net.RACK_5V" />
      <trace from=".D_RP_USB > .cathode" to="net.RP_5V" />
      <trace from=".D_RP_RACK > .cathode" to="net.RP_5V" />
      <chip name="U_RP_LDO" manufacturerPartNumber="TLV75533PDBVR" footprint="sot23_5"
        pinLabels={{ pin1: "IN", pin2: "GND", pin3: "EN", pin4: "NC", pin5: "OUT" }}
        layer="top" pcbX={-15} pcbY={-22} />
      <trace from=".U_RP_LDO > .IN" to="net.RP_5V" />
      <trace from=".U_RP_LDO > .EN" to="net.RP_5V" />
      <trace from=".U_RP_LDO > .GND" to="net.DGND" />
      <trace from=".U_RP_LDO > .OUT" to="net.RP_3V3" />

      {/* Each buffer is powered by its receiver, with Ioff isolation at VCC=0. */}
      {[
        { name: "U_TO_SEED", x: -3, supply: "V3V3D", input: "RP_TX", output: "SEED_RX" },
        { name: "U_TO_RP", x: 3, supply: "RP_3V3", input: "SEED_TX", output: "RP_RX" },
      ].map(({ name, x, supply, input, output }) => <Fragment key={name}>
        <chip name={name} manufacturerPartNumber="SN74LVC1G125DBVR" footprint="sot23_5"
          pinLabels={{ pin1: "OE_N", pin2: "A", pin3: "GND", pin4: "Y", pin5: "VCC" }}
          layer="top" pcbX={x} pcbY={-22} />
        <trace from={`.${name} > .OE_N`} to="net.DGND" />
        <trace from={`.${name} > .GND`} to="net.DGND" />
        <trace from={`.${name} > .VCC`} to={`net.${supply}`} />
        <trace from={`.${name} > .A`} to={`net.${input}`} />
        <trace from={`.${name} > .Y`} to={`net.${output}`} />
      </Fragment>)}

      {[
        { name: "SW_RP_BOOT", x: 0, y: 22, net: "RP_BOOT" },
        { name: "SW_RP_RUN", x: 3, y: -51, net: "RP_RUN" },
      ].map(({ name, x, y, net }) => <Fragment key={name}>
        <TS_1187A_B_A_B name={name} layer="top" pcbX={x} pcbY={y} />
        <trace from={`.${name} > .pin1`} to={`net.${net}`} />
        <trace from={`.${name} > .pin3`} to={`net.${net}`} />
        <trace from={`.${name} > .pin2`} to="net.DGND" />
        <trace from={`.${name} > .pin4`} to="net.DGND" />
      </Fragment>)}

      {RESISTORS.map(({ name, value, x, y, from, to, layer = "top" }) => <Fragment key={name}>
        <resistor name={name} resistance={value} footprint="0402" layer={layer} pcbX={x} pcbY={y} />
        <trace from={`.${name} > .pin1`} to={from} />
        <trace from={`.${name} > .pin2`} to={to} />
      </Fragment>)}
      {CAPACITORS.map(({ name, value, x, y, net, footprint = "0402", layer = "top" }) => <Fragment key={name}>
        <capacitor name={name} capacitance={value} maxVoltageRating="10V" footprint={footprint} layer={layer} pcbX={x} pcbY={y} />
        <trace from={`.${name} > .pin1`} to={net} />
        <trace from={`.${name} > .pin2`} to="net.DGND" />
      </Fragment>)}
      {[
        ["TP_RP_SWCLK", ".U_RP > .SWCLK", -12], ["TP_RP_SWDIO", ".U_RP > .SWDIO", -9],
        ["TP_RP_GND", "net.DGND", -6], ["TP_RP_3V3", "net.RP_3V3", -3],
      ].map(([name, net, x]) => <Fragment key={name}>
        <testpoint name={String(name)} footprintVariant="pad" padShape="circle" padDiameter="1mm" layer="top" pcbX={Number(x)} pcbY={-54} />
        <trace from={`.${name} > .pin1`} to={String(net)} />
      </Fragment>)}
    </group>
  )
}

type Resistor = { name: string; value: string; x: number; y: number; from: string; to: string; layer?: "top" | "bottom" }
const RESISTORS: Resistor[] = [
  { name: "R_RP_AVDD", value: "33", x: -1, y: 2, from: "net.RP_3V3", to: "net.RP_AVDD" },
  { name: "R_RP_ADC", value: "10", x: 1, y: 4, from: "net.RP_3V3", to: "net.RP_ADC_AVDD", layer: "top" },
  { name: "R_RP_XOUT", value: "1k", x: -12, y: 4, from: ".U_RP > .XOUT", to: "net.RP_XOUT" },
  { name: "R_RP_CS", value: "10k", x: 7, y: 2, from: "net.RP_3V3", to: "net.RP_QSPI_CS" },
  { name: "R_RP_BOOT", value: "1k", x: 10, y: -42, from: "net.RP_QSPI_CS", to: "net.RP_BOOT", layer: "top" },
  { name: "R_RP_RUN", value: "10k", x: 7, y: -46, from: "net.RP_3V3", to: "net.RP_RUN" },
  { name: "R_RP_DP", value: "27", x: -5, y: 2, from: ".U_RP_ESD > .pin6", to: "net.RP_USB_DP" },
  { name: "R_RP_DM", value: "27", x: -7, y: 2, from: ".U_RP_ESD > .pin4", to: "net.RP_USB_DM" },
  { name: "R_RP_CC1", value: "5.1k", x: -16, y: -46, from: ".J_RP_USB > .A5", to: "net.DGND", layer: "top" },
  { name: "R_RP_CC2", value: "5.1k", x: -16, y: -48, from: ".J_RP_USB > .B5", to: "net.DGND", layer: "top" },
  { name: "R_RP_VBUS_HI", value: "100k", x: -17, y: 3, from: "net.RP_USB_VBUS", to: "net.RP_USB_SENSE", layer: "top" },
  { name: "R_RP_VBUS_LO", value: "150k", x: -17, y: 1, from: "net.RP_USB_SENSE", to: "net.DGND", layer: "top" },
  { name: "R_RP_TX_IDLE", value: "47k", x: -3, y: -25, from: "net.RP_TX", to: "net.RP_3V3" },
  { name: "R_SEED_TX_IDLE", value: "47k", x: 3, y: -25, from: "net.SEED_TX", to: "net.V3V3D" },
]
type Capacitor = { name: string; value: string; x: number; y: number; net: string; footprint?: string; layer?: "top" | "bottom" }
const CAPACITORS: Capacitor[] = [
  { name: "C_RP_IO1", value: "100nF", x: 1, y: 6, net: "net.RP_3V3", layer: "top" },
  { name: "C_RP_IO2", value: "100nF", x: 1, y: 8, net: "net.RP_3V3", layer: "top" },
  { name: "C_RP_IO3", value: "100nF", x: -2, y: 12, net: "net.RP_3V3" },
  { name: "C_RP_IO4", value: "100nF", x: -11, y: 9, net: "net.RP_3V3", layer: "top" },
  { name: "C_RP_IO5", value: "100nF", x: -11, y: 7, net: "net.RP_3V3", layer: "top" },
  { name: "C_RP_IO6", value: "100nF", x: -8, y: 12, net: "net.RP_3V3" },
  { name: "C_RP_QSPI", value: "100nF", x: 3, y: 2, net: "net.RP_3V3" },
  { name: "C_RP_DV1", value: "100nF", x: 1, y: 10, net: "net.RP_1V1", layer: "top" },
  { name: "C_RP_DV2", value: "100nF", x: -6, y: 12, net: "net.RP_1V1" },
  { name: "C_RP_DV3", value: "100nF", x: -11, y: 11, net: "net.RP_1V1", layer: "top" },
  { name: "C_RP_CORE_IN", value: "4.7uF", x: 0, y: 0, net: "net.RP_3V3" },
  { name: "C_RP_CORE_OUT", value: "4.7uF", x: -3, y: 2, net: "net.RP_1V1" },
  { name: "C_RP_AVDD", value: "4.7uF", x: 1, y: 2, net: "net.RP_AVDD" },
  { name: "C_RP_ADC", value: "100nF", x: 4, y: 0, net: "net.RP_ADC_AVDD" },
  { name: "C_RP_XIN", value: "15pF", x: -16, y: 4, net: ".Y_RP > .X1" },
  { name: "C_RP_XOUT", value: "15pF", x: -14, y: 4, net: "net.RP_XOUT" },
  { name: "C_RP_FLASH", value: "100nF", x: 9, y: 2, net: "net.RP_3V3" },
  { name: "C_RP_LDO_IN", value: "1uF", x: -15, y: -18, net: "net.RP_5V", footprint: "0603" },
  { name: "C_RP_LDO_OUT", value: "1uF", x: -15, y: -26, net: "net.RP_3V3", footprint: "0603" },
  { name: "C_RP_ESD", value: "100nF", x: -17, y: -39, net: "net.RP_USB_VBUS", layer: "top" },
  { name: "C_TO_RP", value: "100nF", x: 6, y: -25, net: "net.RP_3V3" },
  { name: "C_TO_SEED", value: "100nF", x: -6, y: -25, net: "net.V3V3D" },
]
