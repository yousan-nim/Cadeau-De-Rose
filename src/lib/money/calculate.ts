export function bahtToSatang(baht: string): number {
  const [wholeBaht, fractionalBaht = ""] = baht.split(".");
  const satang = fractionalBaht.padEnd(2, "0");

  return Number(wholeBaht) * 100 + Number(satang);
}
