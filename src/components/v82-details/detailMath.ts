// The twelve formulas are transcribed from the v82 "quanto custa hoje" calculator.
// Inputs are illustrative; no actual customer savings or financial prediction is asserted.
export function calculateDetail(type: string, input: readonly number[]): [number, number] {
  const [a,b,c] = [0,1,2].map(i => Number.isFinite(input[i]) ? Math.max(0,input[i]) : 0);
  let r = 0;
  switch (type) {
    case "d": r=a*(c/100)*b/30; break;
    case "q": r=a*b; break;
    case "p": r=a*b/100; break;
    case "r": r=a*(b/60)*22*c; break;
    case "l": r=a*(b/60)*c; break;
    case "x": r=a*b*c; break;
    case "s": r=a+b*c; break;
    case "e": r=a*b/100; return [r,r*c];
    case "a": r=a*b/30; return [r,r*c];
    case "m": r=a-b-c; return [r,a>0?r/a*100:0];
    case "o": return [a>0?b/a*100:0,Math.max(0,b-a*c/100)];
    default: r=a*b*4.33*c;
  }
  return [r,r*12];
}
