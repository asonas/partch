import type { ReactElement } from "react"
import { TPS22918DBVR } from "../../imports/TPS22918DBVR"
import { TYPE_C_16PLC_H10_0 } from "../../imports/TYPE_C_16PLC_H10_0"
import { USBLC6_2SC6 } from "../../imports/USBLC6_2SC6"

const PARTS = {
  c1n1kv: { jlcpcb: ["C105719"] },
  c10n: { jlcpcb: ["C57112"] },
  c10u: { jlcpcb: ["C15850"] },
  r5k1: { jlcpcb: ["C23186"] },
  r0: { jlcpcb: ["C21189"] },
}

export const USB_DEVICE_DATA_OUTPUTS = {
  positive: {
    netName: "USB_D_P",
    selector: ".R_USB_DP > .pin2",
  },
  negative: {
    netName: "USB_D_N",
    selector: ".R_USB_DN > .pin2",
  },
} as const

export type UsbDevicePortProps = {
  pcbX: number
  pcbY: number
  schX?: number
  schY?: number
}

export function UsbDevicePort({
  pcbX,
  pcbY,
  schX = 0,
  schY = 0,
}: UsbDevicePortProps): ReactElement {
  return (
    <group pcbX={pcbX} pcbY={pcbY} schX={schX} schY={schY}>
      <net name="DGND" />
      <net name="USB_D_P_CONN" />
      <net name="USB_D_N_CONN" />
      <net name="USB_D_P" />
      <net name="USB_D_N" />
      <net name="USB_SHIELD" />
      <net name="USB_VBUS" />
      <net name="USB_5V" />

      <TYPE_C_16PLC_H10_0
        name="J_USB"
        layer="top"
        pcbX={0}
        pcbY={-8}
        pcbRotation={0}
        schX={-12}
        schY={0}
      />

      <trace from=".J_USB > .pin1" to="net.USB_SHIELD" />
      <trace from=".J_USB > .pin2" to="net.USB_SHIELD" />
      <trace from=".J_USB > .pin3" to="net.USB_SHIELD" />
      <trace from=".J_USB > .pin4" to="net.USB_SHIELD" />

      <trace from=".J_USB > .A1" to="net.DGND" />
      <trace from=".J_USB > .A12" to="net.DGND" />
      <trace from=".J_USB > .B1" to="net.DGND" />
      <trace from=".J_USB > .B12" to="net.DGND" />

      <trace from=".J_USB > .A4" to="net.USB_VBUS" />
      <trace from=".J_USB > .A9" to="net.USB_VBUS" />
      <trace from=".J_USB > .B4" to="net.USB_VBUS" />
      <trace from=".J_USB > .B9" to="net.USB_VBUS" />

      <trace from=".J_USB > .A6" to="net.USB_D_P_CONN" />
      <trace from=".J_USB > .B6" to="net.USB_D_P_CONN" />
      <trace from=".J_USB > .A7" to="net.USB_D_N_CONN" />
      <trace from=".J_USB > .B7" to="net.USB_D_N_CONN" />

      <resistor
        name="R_USB_CC1"
        resistance="5.1k"
        footprint="0603"
        supplierPartNumbers={PARTS.r5k1}
        layer="top"
        pcbX={-5}
        pcbY={-2}
        schX={-8}
        schY={-6}
      />
      <resistor
        name="R_USB_CC2"
        resistance="5.1k"
        footprint="0603"
        supplierPartNumbers={PARTS.r5k1}
        layer="top"
        pcbX={5}
        pcbY={-2}
        pcbRotation={180}
        schX={-8}
        schY={-9}
      />
      <trace from=".J_USB > .A5" to=".R_USB_CC1 > .pin1" />
      <trace from=".J_USB > .B5" to=".R_USB_CC2 > .pin1" />

      <USBLC6_2SC6
        name="U_USB_ESD"
        layer="top"
        pcbX={0}
        pcbY={0}
        schX={-4}
        schY={0}
      />
      <trace from=".U_USB_ESD > .pin1" to="net.USB_D_P_CONN" />
      <trace from=".U_USB_ESD > .pin3" to="net.USB_D_N_CONN" />
      <trace
        displayName=".R_USB_CC1 > .pin2 to .U_USB_ESD > .GND"
        from=".R_USB_CC1 > .pin2"
        to=".U_USB_ESD > .GND"
        pcbPath={[
          { x: 1.2, y: -0.3, via: true, fromLayer: "top", toLayer: "bottom" },
          { x: 4.6, y: -0.3, via: true, fromLayer: "bottom", toLayer: "top" },
        ]}
      />
      <trace
        displayName=".R_USB_CC2 > .pin2 to .U_USB_ESD > .GND"
        from=".R_USB_CC2 > .pin2"
        to=".U_USB_ESD > .GND"
        pcbPath={[
          { x: 3.2, y: -2.2, via: true, fromLayer: "top", toLayer: "bottom" },
          { x: 1.4, y: -2.2, via: true, fromLayer: "bottom", toLayer: "top" },
        ]}
      />
      <trace
        displayName=".U_USB_ESD > .GND to .J_USB > .A1"
        from=".U_USB_ESD > .GND"
        to=".J_USB > .A1"
        pcbPath={[
          { x: -1, y: -2.5, via: true, fromLayer: "top", toLayer: "bottom" },
          { x: -3.25, y: -6.5, via: true, fromLayer: "bottom", toLayer: "top" },
        ]}
      />
      <trace from=".U_USB_ESD > .VBUS" to="net.USB_VBUS" />

      <resistor
        name="R_USB_DP"
        resistance="0"
        footprint="0603"
        supplierPartNumbers={PARTS.r0}
        layer="top"
        pcbX={-2}
        pcbY={5}
        pcbRotation={180}
        schX={2}
        schY={2}
      />
      <resistor
        name="R_USB_DN"
        resistance="0"
        footprint="0603"
        supplierPartNumbers={PARTS.r0}
        layer="top"
        pcbX={2}
        pcbY={5}
        schX={2}
        schY={-2}
      />
      <trace
        displayName="USB_MAIN_P_ESD_TO_SERIES"
        from=".U_USB_ESD > .pin6"
        to=".R_USB_DP > .pin1"
        pcbStraightLine
      />
      <trace
        displayName="USB_MAIN_N_ESD_TO_SERIES"
        from=".U_USB_ESD > .pin4"
        to=".R_USB_DN > .pin1"
        pcbStraightLine
      />

      <capacitor
        name="C_USB_SHIELD"
        capacitance="1nF"
        maxVoltageRating="1kV"
        footprint="1206"
        supplierPartNumbers={PARTS.c1n1kv}
        layer="top"
        pcbX={9}
        pcbY={-6}
        schX={-2}
        schY={-7}
      />
      <trace from=".C_USB_SHIELD > .pin1" to="net.USB_SHIELD" />
      <trace from=".C_USB_SHIELD > .pin2" to="net.DGND" />

      {/* DNP by default: no supplier part number keeps the optional DC shield link unpopulated. */}
      <resistor
        name="R_USB_SHIELD_DNP"
        resistance="0"
        footprint="0603"
        doNotPlace
        layer="top"
        pcbX={9}
        pcbY={-9}
        schX={-2}
        schY={-10}
      />
      <trace from=".R_USB_SHIELD_DNP > .pin1" to="net.USB_SHIELD" />
      <trace from=".R_USB_SHIELD_DNP > .pin2" to="net.DGND" />

      <TPS22918DBVR
        name="U_USB_LOAD"
        layer="top"
        pcbX={18}
        pcbY={-5}
        schX={-4}
        schY={-14}
      />
      <trace from=".U_USB_LOAD > .VIN" to="net.USB_VBUS" />
      <trace from=".U_USB_LOAD > .ON" to="net.USB_VBUS" />
      <trace from=".U_USB_LOAD > .GND" to="net.DGND" />
      <trace from=".U_USB_LOAD > .VOUT" to="net.USB_5V" />

      <capacitor
        name="C_USB_LOAD_IN"
        capacitance="10uF"
        footprint="0805"
        supplierPartNumbers={PARTS.c10u}
        layer="top"
        pcbX={15}
        pcbY={-8}
        schX={-8}
        schY={-17}
      />
      <trace from=".C_USB_LOAD_IN > .pin1" to="net.USB_VBUS" />
      <trace from=".C_USB_LOAD_IN > .pin2" to="net.DGND" />

      {/* x=23 keeps the pads east of the auto-placed U_USB_LOAD reference
          designator text (center-anchored at the SOT-23-6, ~7mm wide). */}
      <capacitor
        name="C_USB_LOAD_CT"
        capacitance="10nF"
        footprint="0603"
        supplierPartNumbers={PARTS.c10n}
        layer="top"
        pcbX={23}
        pcbY={-2}
        schX={0}
        schY={-17}
      />
      <trace from=".U_USB_LOAD > .CT" to=".C_USB_LOAD_CT > .pin1" />
      <trace from=".C_USB_LOAD_CT > .pin2" to="net.DGND" />

      <capacitor
        name="C_USB_LOAD_OUT"
        capacitance="10uF"
        footprint="0805"
        supplierPartNumbers={PARTS.c10u}
        layer="top"
        pcbX={21}
        pcbY={-8}
        schX={4}
        schY={-14}
      />
      <trace from=".C_USB_LOAD_OUT > .pin1" to="net.USB_5V" />
      <trace from=".C_USB_LOAD_OUT > .pin2" to="net.DGND" />

      {/* TI permits QOD to float to disable discharge; this avoids an unintended USB_5V sink. */}
    </group>
  )
}
