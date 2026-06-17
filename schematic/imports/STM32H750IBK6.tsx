import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["R15"],
  pin2: ["R14"],
  pin3: ["R13"],
  pin4: ["R12"],
  pin5: ["R11"],
  pin6: ["R10"],
  pin7: ["R9"],
  pin8: ["R8"],
  pin9: ["R7"],
  pin10: ["R6"],
  pin11: ["R5"],
  pin12: ["R4"],
  pin13: ["R3"],
  pin14: ["R2"],
  pin15: ["R1"],
  pin16: ["P15"],
  pin17: ["P14"],
  pin18: ["P13"],
  pin19: ["P12"],
  pin20: ["P11"],
  pin21: ["P10"],
  pin22: ["P9"],
  pin23: ["P8"],
  pin24: ["P7"],
  pin25: ["P6"],
  pin26: ["P5"],
  pin27: ["P4"],
  pin28: ["P3"],
  pin29: ["P2"],
  pin30: ["P1"],
  pin31: ["N15"],
  pin32: ["N14"],
  pin33: ["N13"],
  pin34: ["N12"],
  pin35: ["N11"],
  pin36: ["N10"],
  pin37: ["N9"],
  pin38: ["N8"],
  pin39: ["N7"],
  pin40: ["N6"],
  pin41: ["N5"],
  pin42: ["N4"],
  pin43: ["N3"],
  pin44: ["N2"],
  pin45: ["N1"],
  pin46: ["M15"],
  pin47: ["M14"],
  pin48: ["M13"],
  pin49: ["M12"],
  pin50: ["M11"],
  pin51: ["M10"],
  pin52: ["M9"],
  pin53: ["M8"],
  pin54: ["M7"],
  pin55: ["M6"],
  pin56: ["M5"],
  pin57: ["M4"],
  pin58: ["M3"],
  pin59: ["M2"],
  pin60: ["M1"],
  pin61: ["L15"],
  pin62: ["L14"],
  pin63: ["L13"],
  pin64: ["L12"],
  pin65: ["L4"],
  pin66: ["L3"],
  pin67: ["L2"],
  pin68: ["L1"],
  pin69: ["K15"],
  pin70: ["K14"],
  pin71: ["K13"],
  pin72: ["K12"],
  pin73: ["K10"],
  pin74: ["K9"],
  pin75: ["K8"],
  pin76: ["K7"],
  pin77: ["K6"],
  pin78: ["K4"],
  pin79: ["K3"],
  pin80: ["K2"],
  pin81: ["K1"],
  pin82: ["J15"],
  pin83: ["J14"],
  pin84: ["J13"],
  pin85: ["J12"],
  pin86: ["J10"],
  pin87: ["J9"],
  pin88: ["J8"],
  pin89: ["J7"],
  pin90: ["J6"],
  pin91: ["J4"],
  pin92: ["J3"],
  pin93: ["J2"],
  pin94: ["J1"],
  pin95: ["H15"],
  pin96: ["H14"],
  pin97: ["H13"],
  pin98: ["H12"],
  pin99: ["H10"],
  pin100: ["H9"],
  pin101: ["H8"],
  pin102: ["H7"],
  pin103: ["H6"],
  pin104: ["H4"],
  pin105: ["H3"],
  pin106: ["H2"],
  pin107: ["H1"],
  pin108: ["G15"],
  pin109: ["G14"],
  pin110: ["G13"],
  pin111: ["G12"],
  pin112: ["G10"],
  pin113: ["G9"],
  pin114: ["G8"],
  pin115: ["G7"],
  pin116: ["G6"],
  pin117: ["G4"],
  pin118: ["G3"],
  pin119: ["G2"],
  pin120: ["G1"],
  pin121: ["F15"],
  pin122: ["F14"],
  pin123: ["F13"],
  pin124: ["F12"],
  pin125: ["F10"],
  pin126: ["F9"],
  pin127: ["F8"],
  pin128: ["F7"],
  pin129: ["F6"],
  pin130: ["F4"],
  pin131: ["F3"],
  pin132: ["F2"],
  pin133: ["F1"],
  pin134: ["E15"],
  pin135: ["E14"],
  pin136: ["E13"],
  pin137: ["E12"],
  pin138: ["E4"],
  pin139: ["E3"],
  pin140: ["E2"],
  pin141: ["E1"],
  pin142: ["D15"],
  pin143: ["D14"],
  pin144: ["D13"],
  pin145: ["D12"],
  pin146: ["D11"],
  pin147: ["D10"],
  pin148: ["D9"],
  pin149: ["D8"],
  pin150: ["D7"],
  pin151: ["D6"],
  pin152: ["D5"],
  pin153: ["D4"],
  pin154: ["D3"],
  pin155: ["D2"],
  pin156: ["D1"],
  pin157: ["C15"],
  pin158: ["C14"],
  pin159: ["C13"],
  pin160: ["C12"],
  pin161: ["C11"],
  pin162: ["C10"],
  pin163: ["C9"],
  pin164: ["C8"],
  pin165: ["C7"],
  pin166: ["C6"],
  pin167: ["C5"],
  pin168: ["C4"],
  pin169: ["C3"],
  pin170: ["C2"],
  pin171: ["C1"],
  pin172: ["B15"],
  pin173: ["B14"],
  pin174: ["B13"],
  pin175: ["B12"],
  pin176: ["B11"],
  pin177: ["B10"],
  pin178: ["B9"],
  pin179: ["B8"],
  pin180: ["B7"],
  pin181: ["B6"],
  pin182: ["B5"],
  pin183: ["B4"],
  pin184: ["B3"],
  pin185: ["B2"],
  pin186: ["B1"],
  pin187: ["A15"],
  pin188: ["A14"],
  pin189: ["A13"],
  pin190: ["A12"],
  pin191: ["A11"],
  pin192: ["A10"],
  pin193: ["A9"],
  pin194: ["A8"],
  pin195: ["A7"],
  pin196: ["A6"],
  pin197: ["A5"],
  pin198: ["A4"],
  pin199: ["A3"],
  pin200: ["A2"],
  pin201: ["A1"]
} as const

export const STM32H750IBK6 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C730200"
  ]
}}
      manufacturerPartNumber="STM32H750IBK6"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="4.550029mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="3.900043mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="3.250057mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="2.600071mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="1.950085mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="1.300099mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="0.649859mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-0.000127mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-0.650113mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-1.300099mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="-1.950085mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="-2.600071mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="-3.250057mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin14"]} pcbX="-3.900043mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="-4.550029mm" pcbY="-4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="4.550029mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="3.900043mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="3.250057mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin19"]} pcbX="2.600071mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin20"]} pcbX="1.950085mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin21"]} pcbX="1.300099mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin22"]} pcbX="0.650113mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin23"]} pcbX="0.000127mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin24"]} pcbX="-0.649859mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin25"]} pcbX="-1.299845mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin26"]} pcbX="-1.950085mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin27"]} pcbX="-2.600071mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin28"]} pcbX="-3.250057mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin29"]} pcbX="-3.900043mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin30"]} pcbX="-4.550029mm" pcbY="-3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin31"]} pcbX="4.550029mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin32"]} pcbX="3.900043mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin33"]} pcbX="3.250057mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin34"]} pcbX="2.600071mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin35"]} pcbX="1.950085mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin36"]} pcbX="1.300099mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin37"]} pcbX="0.649859mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin38"]} pcbX="-0.000127mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin39"]} pcbX="-0.650113mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin40"]} pcbX="-1.300099mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin41"]} pcbX="-1.950085mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin42"]} pcbX="-2.600071mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin43"]} pcbX="-3.250057mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin44"]} pcbX="-3.900043mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin45"]} pcbX="-4.550029mm" pcbY="-3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin46"]} pcbX="4.550029mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin47"]} pcbX="3.900043mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin48"]} pcbX="3.250057mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin49"]} pcbX="2.600071mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin50"]} pcbX="1.950085mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin51"]} pcbX="1.300099mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin52"]} pcbX="0.649859mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin53"]} pcbX="-0.000127mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin54"]} pcbX="-0.650113mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin55"]} pcbX="-1.300099mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin56"]} pcbX="-1.950085mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin57"]} pcbX="-2.600071mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin58"]} pcbX="-3.250057mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin59"]} pcbX="-3.900043mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin60"]} pcbX="-4.550029mm" pcbY="-2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin61"]} pcbX="4.550029mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin62"]} pcbX="3.900043mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin63"]} pcbX="3.250057mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin64"]} pcbX="2.600071mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin65"]} pcbX="-2.600071mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin66"]} pcbX="-3.250057mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin67"]} pcbX="-3.900043mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin68"]} pcbX="-4.550029mm" pcbY="-1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin69"]} pcbX="4.550029mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin70"]} pcbX="3.900043mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin71"]} pcbX="3.250057mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin72"]} pcbX="2.600071mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin73"]} pcbX="1.300099mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin74"]} pcbX="0.650113mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin75"]} pcbX="0.000127mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin76"]} pcbX="-0.650113mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin77"]} pcbX="-1.300099mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin78"]} pcbX="-2.600071mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin79"]} pcbX="-3.250057mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin80"]} pcbX="-3.900043mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin81"]} pcbX="-4.550029mm" pcbY="-1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin82"]} pcbX="4.550029mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin83"]} pcbX="3.900043mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin84"]} pcbX="3.250057mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin85"]} pcbX="2.600071mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin86"]} pcbX="1.300099mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin87"]} pcbX="0.649859mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin88"]} pcbX="-0.000127mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin89"]} pcbX="-0.650113mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin90"]} pcbX="-1.300099mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin91"]} pcbX="-2.600071mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin92"]} pcbX="-3.250057mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin93"]} pcbX="-3.900043mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin94"]} pcbX="-4.550029mm" pcbY="-0.649859mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin95"]} pcbX="4.550029mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin96"]} pcbX="3.900043mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin97"]} pcbX="3.250057mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin98"]} pcbX="2.600071mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin99"]} pcbX="1.300099mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin100"]} pcbX="0.649859mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin101"]} pcbX="-0.000127mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin102"]} pcbX="-0.650113mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin103"]} pcbX="-1.300099mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin104"]} pcbX="-2.600071mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin105"]} pcbX="-3.250057mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin106"]} pcbX="-3.900043mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin107"]} pcbX="-4.550029mm" pcbY="0.000127mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin108"]} pcbX="4.550029mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin109"]} pcbX="3.900043mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin110"]} pcbX="3.250057mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin111"]} pcbX="2.600071mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin112"]} pcbX="1.300099mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin113"]} pcbX="0.649859mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin114"]} pcbX="-0.000127mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin115"]} pcbX="-0.650113mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin116"]} pcbX="-1.300099mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin117"]} pcbX="-2.600071mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin118"]} pcbX="-3.250057mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin119"]} pcbX="-3.900043mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin120"]} pcbX="-4.550029mm" pcbY="0.650113mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin121"]} pcbX="4.550029mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin122"]} pcbX="3.900043mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin123"]} pcbX="3.250057mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin124"]} pcbX="2.600071mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin125"]} pcbX="1.300099mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin126"]} pcbX="0.650113mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin127"]} pcbX="0.000127mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin128"]} pcbX="-0.649859mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin129"]} pcbX="-1.299845mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin130"]} pcbX="-2.600071mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin131"]} pcbX="-3.250057mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin132"]} pcbX="-3.900043mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin133"]} pcbX="-4.550029mm" pcbY="1.300099mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin134"]} pcbX="4.550029mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin135"]} pcbX="3.900043mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin136"]} pcbX="3.250057mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin137"]} pcbX="2.600071mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin138"]} pcbX="-2.600071mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin139"]} pcbX="-3.250057mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin140"]} pcbX="-3.900043mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin141"]} pcbX="-4.550029mm" pcbY="1.950085mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin142"]} pcbX="4.550029mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin143"]} pcbX="3.900043mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin144"]} pcbX="3.250057mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin145"]} pcbX="2.600071mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin146"]} pcbX="1.950085mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin147"]} pcbX="1.300099mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin148"]} pcbX="0.649859mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin149"]} pcbX="-0.000127mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin150"]} pcbX="-0.650113mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin151"]} pcbX="-1.300099mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin152"]} pcbX="-1.950085mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin153"]} pcbX="-2.600071mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin154"]} pcbX="-3.250057mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin155"]} pcbX="-3.900043mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin156"]} pcbX="-4.550029mm" pcbY="2.600071mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin157"]} pcbX="4.550029mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin158"]} pcbX="3.900043mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin159"]} pcbX="3.250057mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin160"]} pcbX="2.600071mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin161"]} pcbX="1.950085mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin162"]} pcbX="1.300099mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin163"]} pcbX="0.650113mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin164"]} pcbX="0.000127mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin165"]} pcbX="-0.650113mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin166"]} pcbX="-1.300099mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin167"]} pcbX="-1.950085mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin168"]} pcbX="-2.600071mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin169"]} pcbX="-3.250057mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin170"]} pcbX="-3.900043mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin171"]} pcbX="-4.550029mm" pcbY="3.250057mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin172"]} pcbX="4.550029mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin173"]} pcbX="3.900043mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin174"]} pcbX="3.250057mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin175"]} pcbX="2.600071mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin176"]} pcbX="1.950085mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin177"]} pcbX="1.300099mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin178"]} pcbX="0.650113mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin179"]} pcbX="0.000127mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin180"]} pcbX="-0.649859mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin181"]} pcbX="-1.299845mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin182"]} pcbX="-1.949831mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin183"]} pcbX="-2.599817mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin184"]} pcbX="-3.249803mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin185"]} pcbX="-3.899789mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin186"]} pcbX="-4.550029mm" pcbY="3.900043mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin187"]} pcbX="4.550029mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin188"]} pcbX="3.900043mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin189"]} pcbX="3.250057mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin190"]} pcbX="2.600071mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin191"]} pcbX="1.950085mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin192"]} pcbX="1.300099mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin193"]} pcbX="0.649859mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin194"]} pcbX="-0.000127mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin195"]} pcbX="-0.650113mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin196"]} pcbX="-1.300099mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin197"]} pcbX="-1.950085mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin198"]} pcbX="-2.600071mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin199"]} pcbX="-3.250057mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin200"]} pcbX="-3.900043mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<smtpad portHints={["pin201"]} pcbX="-4.550029mm" pcbY="4.550029mm" width="0.2999994mm" height="0.2999994mm" shape="rect" />
<silkscreenpath route={[{"x":-5.292470999999864,"y":5.45757100000003},{"x":-5.295932936048985,"y":5.4312749850175805},{"x":-5.306082818975369,"y":5.406770999999935},{"x":-5.32222895103132,"y":5.38572895103141},{"x":-5.343270999999959,"y":5.369582818975459},{"x":-5.367774985017377,"y":5.359432936048961},{"x":-5.394070999999826,"y":5.35597099999984},{"x":-5.420367014982276,"y":5.359432936048961},{"x":-5.444870999999694,"y":5.369582818975459},{"x":-5.465913048968446,"y":5.38572895103141},{"x":-5.482059181024283,"y":5.406770999999935},{"x":-5.492209063950895,"y":5.4312749850175805},{"x":-5.495670999999788,"y":5.45757100000003},{"x":-5.492209063950895,"y":5.483867014982479},{"x":-5.482059181024283,"y":5.508370999999897},{"x":-5.465913048968446,"y":5.529413048968422},{"x":-5.444870999999694,"y":5.545559181024373},{"x":-5.420367014982276,"y":5.5557090639508715},{"x":-5.394070999999826,"y":5.559170999999992},{"x":-5.367774985017377,"y":5.5557090639508715},{"x":-5.343270999999959,"y":5.545559181024373},{"x":-5.32222895103132,"y":5.529413048968422},{"x":-5.306082818975369,"y":5.508370999999897},{"x":-5.295932936048985,"y":5.483867014982479},{"x":-5.292470999999864,"y":5.45757100000003}]} />
<silkscreentext text="{NAME}" pcbX="-0.199771mm" pcbY="6.559171mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-5.732970999999907,"y":5.809170999999992},{"x":5.333429000000137,"y":5.809170999999992},{"x":5.333429000000137,"y":-5.333429000000024},{"x":-5.732970999999907,"y":-5.333429000000024},{"x":-5.732970999999907,"y":5.809170999999992}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C730200.obj?uuid=5d5fb6ab304d4725af62242b23bfbccd",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C730200.step?uuid=5d5fb6ab304d4725af62242b23bfbccd",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0, z: -0.08 },
      }}
      {...props}
    />
  )
}