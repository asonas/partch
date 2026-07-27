import type { ReactElement } from "react"
import { Circuit, type AnyCircuitElement } from "tscircuit"

export async function renderCircuit(
  element: ReactElement,
): Promise<AnyCircuitElement[]> {
  const circuit = new Circuit()
  circuit.add(element)
  await circuit.renderUntilSettled()
  return circuit.getCircuitJson()
}
