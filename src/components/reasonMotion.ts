type Dot = [number, number, number?, number?, number?];
type Pose = [number, Dot[]];
const line = (xs: number[], y = 0): Dot[] => xs.map(x => [x, y]);
const center = (n: number): Dot[] => Array.from({ length: n }, () => [0, 0]);
const row = line([-52,-26,0,26,52]);
const orbit = (phase: number, radius: number): Dot[] => [[0,0,1.22], ...[0,1,2].map((n): Dot => {
  const a = phase + n * Math.PI * 2/3;
  return [Math.cos(a)*radius, Math.sin(a)*radius,.85];
})];
const corner: Dot[] = [[12,10],[32,10],[32,-10]];
const puzzle = (x: number, y: number, stretch = 1): Dot[] => [...corner,[x,y],[x,y-(stretch-1)*10],[x,y-(stretch-1)*20]];
export const figures: Pose[][] = [
  [[0,center(5)],[15,center(5)],[28,[[-52,-20],[-19,22],[0,-30],[31,14],[53,-10]]],[40,row],[53,row],[69,row.map(([x]): Dot => [x*.68,x*.68])],[82,center(5)],[100,center(5)]],
  [[0,orbit(0,0)],[14,orbit(0,27)],[27,orbit(1.2,43)],[39,orbit(2.4,24)],[52,orbit(3.6,42)],[67,orbit(4.8,27)],[79,orbit(6.28,0)],[87,[[0,0,1.85],...center(3)]],[100,orbit(0,0)]],
  [[0,puzzle(-44,10)],[20,puzzle(-44,1,1.9)],[36,puzzle(-44,-8,2.8)],[50,puzzle(-44,10)],[62,puzzle(-44,10)],[76,puzzle(12,-10)],[90,puzzle(12,-10)],[100,puzzle(-44,10)]],
  [[0,line([-40,40])],[18,[[-40,0,1,1,12],[40,0,1,1,120]]],[38,[[-40,0,1,1,-110],[40,0,1,1,8]]],[48,[[-40,0,1,1,-100],[40,0,1,1,25]]],[57,line([-40,40])],[66,line([-9,9])],[77,[[-6,-7],[6,7]]],[86,[[0,-9],[0,9]]],[100,line([-40,40])]],
  [[0,Array.from({length:4},(): Dot => [-48,-20])],[8,Array.from({length:4},(): Dot => [-48,-20])],[15,[[-48,-19],[-16,0],[16,0],[48,0]]],[28,[[-48,0],[-16,-21],[16,-4],[48,0]]],[40,[[-48,0],[-16,0],[16,-21],[48,-6]]],[52,[[-48,0],[-16,-2],[16,0],[48,-20]]],[67,[[0,-29],[28,0],[0,29],[-28,0]]],[79,[[29,0],[0,29],[-29,0],[0,-29]]],[89,center(4)],[100,Array.from({length:4},(): Dot => [-48,-20])]],
];

export const motion = figures.flatMap((poses, card) => poses[0][1].map((_, dot) => {
  const frames = poses.map(([time, points]) => {
    const [x,y,size=1,stretch=1,angle=0] = points[dot];
    const corners = card === 3 && time >= 18 && time <= 48;
    const triangle = corners && (time === 48 || (time === 18 ? dot === 1 : dot === 0));
    return `${time}%{transform:translate(${x}px,${y}px) rotate(${angle}deg) scale(${size},${size*stretch});border-radius:${corners?'15%':'50%'};clip-path:polygon(0 0,100% ${triangle?'50%':'0'},${triangle?'0':'100%'} 100%,0 100%)}`;
  });
  return `@keyframes reason-${card}-${dot}{${frames.join('')}}`;
})).join('');
