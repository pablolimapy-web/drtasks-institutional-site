// Timings and screenshot coordinates from v82 index.html (IA split demo).
export const aiColors = ["#2563EB","#F97316","#16A34A","#DB2777","#7C3AED","#0EA5E9"] as const;
export const aiTargets = {"m-cotacao":[[6.67,56.22,22.92,10.67,330,96],[6.74,85.22,22.78,5.89,328,53],[6.74,73.11,22.78,5.89,328,53],[6.25,38.0,14.93,8.89,215,80],[36.88,38.0,14.93,8.89,215,80],[67.5,38.0,14.93,8.89,215,80],[82.85,38.0,14.86,8.89,214,80],[52.22,38.0,14.86,8.89,214,80],[21.6,38.0,14.86,8.89,214,80],[68.06,56.67,10.28,10.22,148,92],[88.89,56.56,8.4,10.33,121,93],[16.81,20.11,10.21,7.0,147,63],[67.08,20.33,9.93,6.56,143,59],[47.01,20.33,9.93,6.56,143,59],[87.15,20.33,9.93,6.56,143,59],[57.64,73.11,10.28,5.89,148,53],[57.64,85.22,10.28,5.89,148,53],[78.47,85.22,10.28,5.89,148,53]],"m-bancos":[[42.22,43.0,13.54,8.44,195,76],[56.25,43.0,13.54,8.44,195,76],[70.28,43.0,13.54,8.44,195,76],[84.31,43.0,13.54,8.44,195,76],[8.89,12.33,18.26,3.22,263,29],[31.39,12.33,17.92,3.22,258,29],[30.0,33.11,12.43,3.22,179,29],[49.1,38.33,11.67,2.56,168,23],[18.96,29.33,8.19,3.22,118,29],[5.28,33.11,7.64,3.22,110,29],[83.47,38.11,8.12,3.0,117,27],[21.53,33.44,8.06,2.56,116,23],[13.4,33.44,7.5,2.56,108,23],[5.35,29.44,6.18,2.89,89,26],[27.57,29.67,6.18,2.56,89,23],[6.11,47.56,4.79,3.22,69,29],[88.54,68.67,5.0,3.0,72,27]],"m-nfs":[[18.61,16.33,12.99,13.11,187,118],[72.43,16.44,12.85,13.0,185,117],[12.71,40.44,15.62,5.44,225,49],[70.42,31.11,15.21,3.44,219,31],[6.11,34.89,13.4,3.22,193,29],[54.31,49.11,11.67,3.44,168,31],[82.99,49.11,11.46,3.44,165,31],[22.99,12.33,10.83,3.22,156,29],[5.42,90.44,9.58,3.56,138,32],[17.92,49.11,9.72,3.44,140,31],[5.42,67.33,9.58,3.33,138,30],[43.19,49.44,10.69,2.78,154,25],[66.39,49.44,10.62,2.78,153,25],[5.62,80.67,9.38,3.11,135,28],[12.64,12.67,9.93,2.56,143,23],[28.06,49.44,8.61,2.78,124,25],[5.28,12.33,6.88,3.22,99,29],[37.08,49.11,5.69,3.44,82,31]],"m-obras":[[37.43,20.78,15.07,9.0,217,81],[22.08,20.78,14.93,9.0,215,81],[48.75,45.89,13.26,9.11,191,82],[21.32,45.89,13.26,9.11,191,82],[35.07,45.89,13.19,9.11,190,82],[7.64,45.89,13.19,9.11,190,82],[7.71,72.22,12.15,3.89,175,35],[87.01,12.78,8.89,3.89,128,35],[90.76,7.89,7.85,3.22,113,29],[91.53,58.67,6.18,3.89,89,35],[93.33,65.22,4.38,3.89,63,35],[54.44,17.44,6.46,2.22,93,20],[58.47,60.33,3.54,3.89,51,35],[58.47,65.56,3.54,3.89,51,35],[68.06,37.33,5.76,2.22,83,20],[13.61,37.33,4.44,2.22,64,20]]} as const;

export const aiTiming = { character: 37, sendHold: 300, swarm: 3100, zoom: 3100, done: 3150, answer: 4100, ring: 4500, green: 5350, doneEnd: 4850, cycle: 7700, hop: 420 } as const;
export function aiDemoFrame(elapsed: number, length: number) {
  const send = length * aiTiming.character + aiTiming.sendHold;
  const action = elapsed - send;
  const sent = action >= 0;
  const hop = sent && action < aiTiming.swarm ? Math.floor(action / aiTiming.hop) : -1;
  return { sent, typed: sent ? 0 : Math.min(length, Math.floor(elapsed / aiTiming.character)), hop,
    zoom: action >= aiTiming.zoom, ring: action >= aiTiming.ring, green: action >= aiTiming.green,
    done: action >= aiTiming.done && action < aiTiming.doneEnd, answered: action >= aiTiming.answer,
    finished: action >= aiTiming.cycle };
}
// Only schedule actual changes, not a render loop for the whole section.
export function aiNextFrame(elapsed: number, length: number) {
  const send = length * aiTiming.character + aiTiming.sendHold;
  const events = [send, ...Array.from({ length }, (_, i) => (i + 1) * aiTiming.character),
    ...Array.from({ length: Math.ceil(aiTiming.swarm / aiTiming.hop) }, (_, i) => send + i * aiTiming.hop),
    ...[aiTiming.swarm, aiTiming.zoom, aiTiming.done, aiTiming.answer, aiTiming.ring, aiTiming.green, aiTiming.doneEnd, aiTiming.cycle].map(t => send + t)];
  return Math.min(...events.filter(t => t > elapsed));
}
export function aiCamera(x: number, y: number, scale: number) {
  const tx = Math.max(-(scale - 1) * 100, Math.min(0, 50 - scale * x));
  const ty = Math.max(-(scale - 1) * 100, Math.min(0, 50 - scale * y));
  return { tx, ty, ringX: scale * x + tx, ringY: scale * y + ty };
}
