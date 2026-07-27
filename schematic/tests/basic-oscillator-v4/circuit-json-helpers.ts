import type { AnyCircuitElement } from "tscircuit"

export function sourceComponents(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[] {
  return circuitJson.filter((element) => element.type === "source_component")
}

export function sourceTraces(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[] {
  return circuitJson.filter((element) => element.type === "source_trace")
}
