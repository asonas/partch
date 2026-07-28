import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"
import contract from "../../contracts/basic-oscillator-v4-midi-card.json"

export const MIDI_CARD_CONTRACT = contract

// Nets that appear on more than one pin (DGND) get _A/_B suffixes so every
// pin label stays a unique port selector.
const netCounts = new Map<string, number>()
for (const { net } of contract.pins) {
  netCounts.set(net, (netCounts.get(net) ?? 0) + 1)
}
const seen = new Map<string, number>()
const pinLabels = Object.fromEntries(
  contract.pins.map(({ pin, net }) => {
    if ((netCounts.get(net) ?? 0) < 2) return [`pin${pin}`, net]
    const index = seen.get(net) ?? 0
    seen.set(net, index + 1)
    return [`pin${pin}`, `${net}_${String.fromCharCode(65 + index)}`]
  }),
) as Record<string, string>

export type MidiCardSocketProps = ChipProps &
  Required<Pick<ChipProps, "name" | "layer" | "pcbX" | "pcbY">>

/**
 * 1x8 THT socket on the interface board that receives the MIDI daughter
 * card from the rear. Hole positions follow the contract: pin 1 at the
 * south end, one hole per Seed-socket hole-gap midpoint (2.54mm pitch).
 */
export function MidiCardSocket(props: MidiCardSocketProps): ReactElement {
  const pitch = contract.interfaceSocket.pitchMm
  const pinCount = contract.pins.length
  const spanCenter = ((pinCount - 1) * pitch) / 2

  return (
    <chip
      {...props}
      pinLabels={pinLabels}
      footprint={
        <footprint>
          {contract.pins.map(({ pin }) => (
            <platedhole
              // @ts-ignore tscircuit's custom JSX types omit React's key prop.
              key={pin}
              shape="circle"
              holeDiameter="1mm"
              outerDiameter="1.7mm"
              pcbX={0}
              pcbY={(pin - 1) * pitch - spanCenter}
              portHints={[`pin${pin}`]}
            />
          ))}
          {/* Body of a 1x8 2.54mm socket, plus room for the card edge. */}
          <courtyardrect
            pcbX={0}
            pcbY={0}
            width={2.6}
            height={pinCount * pitch}
            strokeWidth={0.1}
          />
          <silkscreenrect
            pcbX={0}
            pcbY={0}
            width="2.6mm"
            height={`${pinCount * pitch}mm`}
          />
          <silkscreentext text="MIDI CARD" pcbX={0} pcbY={-11.5} fontSize={1} />
          <silkscreentext text="1" pcbX={-2.4} pcbY={-spanCenter} fontSize={0.8} />
        </footprint>
      }
      schPinArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: contract.pins.map(({ pin }) => `pin${pin}`),
        },
      }}
    />
  )
}
