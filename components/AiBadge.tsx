/** The label every try-on image carries, wherever it is shown. */
export function AiBadge({ simulated }: { simulated: boolean }) {
  return <span className="hangtag">{simulated ? "Simulated try-on" : "AI-generated try-on"}</span>;
}
