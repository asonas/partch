import type { ReactElement } from "react"
import { B5819W } from "../../imports/B5819W"
import { SWPA6045S220MT } from "../../imports/SWPA6045S220MT"
import { TPS5430DDAR } from "../../imports/TPS5430DDAR"

const PARTS = {
  c10n: { jlcpcb: ["C57112"] },
  c100n: { jlcpcb: ["C1525"] },
  c100p: { jlcpcb: ["C14858"] },
  c10u1210: { jlcpcb: ["C77102"] },
  c22u1210: { jlcpcb: ["C52306"] },
  r10k: { jlcpcb: ["C25804"] },
  r30k9: { jlcpcb: ["C2930090"] },
}

export type RackPowerBlockProps = {
  pcbX: number
  pcbY: number
  schX?: number
  schY?: number
}

export function RackPowerBlock({
  pcbX,
  pcbY,
  schX = 0,
  schY = 0,
}: RackPowerBlockProps): ReactElement {
  return (
    <group pcbX={pcbX} pcbY={pcbY} schX={schX} schY={schY}>
      <net name="P12V" />
      <net name="P12V_PROTECTED" />
      <net name="M12V" />
      <net name="M12V_PROTECTED" />
      <net name="DGND" />
      <net name="RACK_5V" />

      <B5819W
        name="D_RACK_P12_PROTECT"
        layer="top"
        pcbX={-17}
        pcbY={8}
        schX={-12}
        schY={8}
      />
      <trace from=".D_RACK_P12_PROTECT > .anode" to="net.P12V" />
      <trace
        from=".D_RACK_P12_PROTECT > .cathode"
        to="net.P12V_PROTECTED"
      />

      <B5819W
        name="D_RACK_M12_PROTECT"
        layer="top"
        pcbX={-17}
        pcbY={-8}
        schX={-12}
        schY={-8}
      />
      <trace
        from=".D_RACK_M12_PROTECT > .anode"
        to="net.M12V_PROTECTED"
      />
      <trace from=".D_RACK_M12_PROTECT > .cathode" to="net.M12V" />

      <capacitor
        name="C_RACK_P12_BULK"
        capacitance="10uF"
        footprint="1210"
        supplierPartNumbers={PARTS.c10u1210}
        layer="top"
        pcbX={-12}
        pcbY={8}
        schX={-8}
        schY={8}
      />
      <trace from=".C_RACK_P12_BULK > .pin1" to="net.P12V_PROTECTED" />
      <trace from=".C_RACK_P12_BULK > .pin2" to="net.DGND" />

      <capacitor
        name="C_RACK_P12_DECOUPLE"
        capacitance="100nF"
        footprint="0603"
        supplierPartNumbers={PARTS.c100n}
        layer="top"
        pcbX={-8}
        pcbY={12}
        schX={-4}
        schY={8}
      />
      <trace
        from=".C_RACK_P12_DECOUPLE > .pin1"
        to="net.P12V_PROTECTED"
      />
      <trace from=".C_RACK_P12_DECOUPLE > .pin2" to="net.DGND" />

      <capacitor
        name="C_RACK_M12_BULK"
        capacitance="10uF"
        footprint="1210"
        supplierPartNumbers={PARTS.c10u1210}
        layer="top"
        pcbX={-12}
        pcbY={-8}
        schX={-8}
        schY={-8}
      />
      <trace from=".C_RACK_M12_BULK > .pin1" to="net.DGND" />
      <trace from=".C_RACK_M12_BULK > .pin2" to="net.M12V_PROTECTED" />

      <capacitor
        name="C_RACK_M12_DECOUPLE"
        capacitance="100nF"
        footprint="0603"
        supplierPartNumbers={PARTS.c100n}
        layer="top"
        pcbX={-3}
        pcbY={-10}
        pcbRotation={180}
        schX={-4}
        schY={-8}
      />
      <trace from=".C_RACK_M12_DECOUPLE > .pin1" to="net.DGND" />
      <trace
        from=".C_RACK_M12_DECOUPLE > .pin2"
        to="net.M12V_PROTECTED"
      />

      <TPS5430DDAR
        name="U_RACK_BUCK"
        layer="top"
        pcbX={-8}
        pcbY={0}
        schX={0}
        schY={0}
      />
      <trace from=".U_RACK_BUCK > .VIN" to="net.P12V_PROTECTED" />
      <trace from=".U_RACK_BUCK > .GND" to="net.DGND" />
      <trace from=".U_RACK_BUCK > .PowerPAD" to="net.DGND" />

      <capacitor
        name="C_RACK_IN"
        capacitance="10uF"
        footprint="1210"
        supplierPartNumbers={PARTS.c10u1210}
        layer="top"
        pcbX={-15.5}
        pcbY={0}
        schX={-7}
        schY={3}
      />
      <trace from=".C_RACK_IN > .pin1" to="net.P12V_PROTECTED" />
      <trace from=".C_RACK_IN > .pin2" to="net.DGND" />

      <capacitor
        name="C_RACK_BOOT"
        capacitance="10nF"
        footprint="0603"
        supplierPartNumbers={PARTS.c10n}
        layer="top"
        pcbX={-8}
        pcbY={5}
        schX={-7}
        schY={-3}
      />
      <trace from=".C_RACK_BOOT > .pin1" to=".U_RACK_BUCK > .BOOT" />
      <trace from=".C_RACK_BOOT > .pin2" to=".U_RACK_BUCK > .PH" />

      <SWPA6045S220MT
        name="L_RACK_BUCK"
        layer="top"
        pcbX={0}
        pcbY={0}
        schX={6}
        schY={0}
      />
      <trace from=".U_RACK_BUCK > .PH" to=".L_RACK_BUCK > .pin1" />
      <trace from=".L_RACK_BUCK > .pin2" to="net.RACK_5V" />

      <diode
        name="D_RACK_CATCH"
        variant="schottky"
        footprint="sma"
        supplierPartNumbers={{ jlcpcb: ["C8678"] }}
        layer="top"
        pcbX={0}
        pcbY={-6}
        schX={0}
        schY={-7}
      />
      <trace from=".D_RACK_CATCH > .cathode" to=".U_RACK_BUCK > .PH" />
      <trace from=".D_RACK_CATCH > .anode" to="net.DGND" />

      <resistor
        name="R_RACK_FB_TOP"
        resistance="30.9k"
        footprint="0603"
        supplierPartNumbers={PARTS.r30k9}
        layer="top"
        pcbX={8}
        pcbY={4}
        schX={11}
        schY={2}
      />
      <trace from=".R_RACK_FB_TOP > .pin1" to="net.RACK_5V" />
      <trace from=".R_RACK_FB_TOP > .pin2" to=".U_RACK_BUCK > .VSENSE" />

      <resistor
        name="R_RACK_FB_BOTTOM"
        resistance="10k"
        footprint="0603"
        supplierPartNumbers={PARTS.r10k}
        layer="top"
        pcbX={8}
        pcbY={0}
        schX={11}
        schY={-2}
      />
      <trace from=".R_RACK_FB_BOTTOM > .pin1" to=".U_RACK_BUCK > .VSENSE" />
      <trace from=".R_RACK_FB_BOTTOM > .pin2" to="net.DGND" />

      <capacitor
        name="C_RACK_FF"
        capacitance="100pF"
        footprint="0603"
        supplierPartNumbers={PARTS.c100p}
        layer="top"
        pcbX={11}
        pcbY={-6}
        schX={11}
        schY={6}
      />
      <trace from=".C_RACK_FF > .pin1" to="net.RACK_5V" />
      <trace from=".C_RACK_FF > .pin2" to=".U_RACK_BUCK > .VSENSE" />

      <capacitor
        name="C_RACK_OUT_1"
        capacitance="22uF"
        footprint="1210"
        supplierPartNumbers={PARTS.c22u1210}
        layer="top"
        pcbX={14}
        pcbY={3}
        schX={15}
        schY={2}
      />
      <trace from=".C_RACK_OUT_1 > .pin1" to="net.RACK_5V" />
      <trace from=".C_RACK_OUT_1 > .pin2" to="net.DGND" />

      <capacitor
        name="C_RACK_OUT_2"
        capacitance="22uF"
        footprint="1210"
        supplierPartNumbers={PARTS.c22u1210}
        layer="top"
        pcbX={14}
        pcbY={-3}
        schX={15}
        schY={-2}
      />
      <trace from=".C_RACK_OUT_2 > .pin1" to="net.RACK_5V" />
      <trace from=".C_RACK_OUT_2 > .pin2" to="net.DGND" />
    </group>
  )
}

export type SeedVinOringProps = {
  pcbX: number
  pcbY: number
  schX?: number
  schY?: number
}

export function SeedVinOring({
  pcbX,
  pcbY,
  schX = 0,
  schY = 0,
}: SeedVinOringProps): ReactElement {
  return (
    <group pcbX={pcbX} pcbY={pcbY} schX={schX} schY={schY}>
      <net name="RACK_5V" />
      <net name="USB_5V" />
      <net name="SEED_VIN" />

      <B5819W
        name="D_SEED_RACK"
        layer="top"
        pcbX={-4}
        pcbY={2}
        schX={0}
        schY={2}
      />
      <trace from=".D_SEED_RACK > .anode" to="net.RACK_5V" />
      <trace from=".D_SEED_RACK > .cathode" to="net.SEED_VIN" />

      <B5819W
        name="D_SEED_USB"
        layer="top"
        pcbX={-4}
        pcbY={-2}
        schX={0}
        schY={-2}
      />
      <trace from=".D_SEED_USB > .anode" to="net.USB_5V" />
      <trace from=".D_SEED_USB > .cathode" to="net.SEED_VIN" />
    </group>
  )
}
