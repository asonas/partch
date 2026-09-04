import type { ReactElement } from "react"
import { Circuit, type AnyCircuitElement } from "tscircuit"

export async function renderCircuit(
  element: ReactElement,
  platform?: {
    routingDisabled?: boolean
    partsEngineDisabled?: boolean
  },
): Promise<AnyCircuitElement[]> {
  const circuit = new Circuit({ platform })
  circuit.add(element)
  await circuit.renderUntilSettled()
  return circuit.getCircuitJson()
}

export function renderCircuitFast(
  element: ReactElement,
): Promise<AnyCircuitElement[]> {
  return renderCircuit(element, {
    routingDisabled: true,
    partsEngineDisabled: true,
  })
}
