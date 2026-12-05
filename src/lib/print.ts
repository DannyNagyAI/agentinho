/** Skriver ut sidan. Vissa inbäddade visningar stoppar utskrift – då händer bara ingenting. */
export function printPage(): void {
  try {
    window.print();
  } catch {
    /* utskrift ej tillåten här – Ctrl/Cmd + P fungerar i en vanlig flik */
  }
}
