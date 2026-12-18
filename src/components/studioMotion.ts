type Dot = [number, number, number];
type Pose = Dot[];

// Each column follows its own sequence. Repeated positions let drops merge
// before they separate into the next formation.
const pair: Pose = [[-11,-10,15],[11,10,18]];
const single: Pose = [[0,0,20]];
const chain: Pose = [[-32,0,12],[0,0,18],[32,0,12]];
const ring = (count: number, radius: number, size: number, turn = 0): Pose =>
  Array.from({ length: count }, (_, i) => {
    const a = turn + i * Math.PI * 2 / count;
    return [Math.cos(a) * radius, Math.sin(a) * radius, size];
  });
const columns: Pose = [[-37,15,13],[0,14,13],[0,-11,13],[37,15,13]];
export const marks: { name: string; poses: [number, Pose][] }[] = [
  { name: 'S&OP', poses: [[0,pair],[1,chain],[4.5,chain],[5,[[0,0,11]]],[6,chain],[7.8,chain],[9,ring(6,48,10,Math.PI/2)],[10.5,ring(6,48,10,Math.PI/2)],[12,pair],[13,pair],[14,chain],[16,chain],[17,[[0,0,11]]],[18,chain],[20,chain],[21,ring(6,48,10,Math.PI/2)],[22,ring(6,48,10,Math.PI/2)],[24,pair],[26,pair]] },
  { name: 'Data Analytics', poses: [[0,pair],[1,ring(4,22,16,.7)],[2,ring(4,13,18,.78)],[4,ring(4,13,18,.78)],[5,ring(4,21,17,.78)],[6,single],[7,ring(4,26,15,.78)],[8,ring(4,17,15,.78)],[9,ring(5,15,12)],[10,ring(5,23,15)],[12,ring(5,21,17)],[13,single],[14,ring(4,55,13,.78)],[15,ring(4,48,13,.78)],[16,ring(4,20,17,.78)],[17,single],[18,ring(3,15,16)],[19,single],[21,pair],[22,ring(4,20,17,.78)],[23,ring(4,21,17,.78)],[24,single],[26,pair]] },
  { name: 'Automation', poses: [[0,pair],[1,chain],[2,columns],[3,columns],[4,[[-38,16,13],[0,16,13],[18,-18,13],[38,16,13]]],[6,[[-38,16,13],[0,16,13],[-18,-18,13],[38,16,13]]],[7,pair],[8,single],[9,[[-40,10,13],[-40,-12,13]]],[10,[[-40,16,13],[0,16,13],[0,-10,13]]],[11,[[-40,16,13],[0,16,13],[40,16,13],[40,-12,13]]],[12,chain],[13,single],[15,[[0,-12,13],[0,11,13]]],[16,single],[17,[[15,-23,11],[15,23,11]]],[19,single],[20,columns],[21,[[-38,15,13],[0,15,13],[38,15,13],[38,-12,13]]],[22,columns],[23,[[-38,15,13],[-38,-12,13],[0,15,13],[38,15,13]]],[24,single],[26,pair]] },
  { name: 'AI Enablement', poses: [[0,pair],[1,pair],[2,[[-32,0,13],[0,0,13],[32,0,13]]],[3,[[-32,0,13],[0,0,13],[32,0,13]]],[4,[[-30,8,13],[0,0,13],[30,-9,13]]],[5,[[-32,-10,13],[0,0,13],[32,10,13]]],[6,chain],[7,single],[8,single],[9,[[-32,-10,13],[0,0,13],[32,10,13]]],[10,pair],[12,chain],[14,single],[16,pair],[18,chain],[20,single],[22,pair],[24,single],[26,pair]] },
];


// Compile the recorded poses once. CSS interpolates transforms between them.
export const sequences = marks.map(({ poses }, markIndex) => {
  const count = Math.max(...poses.map(([, pose]) => pose.length));
  return Array.from({ length: count }, (_, dotIndex) => {
    const name = `studio-mark-${markIndex}-${dotIndex}`;
    const frames = poses.map(([seconds, pose]) => {
      const [x, y, radius] = pose[Math.floor(dotIndex * pose.length / count)];
      return `${seconds / 26 * 100}% { transform: translate(${x}px, ${y}px) scale(${radius / 16}); }`;
    });
    return { name, rule: `@keyframes ${name} { ${frames.join('\n')} }` };
  });
});
export const choreography = sequences.flat().map(dot => dot.rule).join('\n');

