import { marks } from './studioMotion';

// Hold a few of the original formations long enough to read in a five-second loop.
// The first coordinate is the loop percentage, the second is the original pose time.
const beats = [
  [[0,5],[12,5],[34,1],[50,1],[73,9],[84,9],[100,5]],
  [[0,6],[12,6],[35,7],[49,7],[68,8],[83,8],[100,6]],
  [[0,8],[12,8],[29,9],[46,10],[65,11],[82,11],[100,8]],
  [[0,7],[14,7],[37,4],[51,4],[72,5],[84,5],[100,7]],
];

export const serviceIcons = marks.map(({ poses }, service) => {
  const frames = beats[service].map(([time, original]) => ({
    time, balls: poses.find(([at]) => at === original)![1],
  }));
  const count = Math.min(4, Math.max(...frames.map(frame => frame.balls.length)));
  return Array.from({ length: count }, (_, index) => {
    const name = `service-ball-${service}-${index}`;
    const keyframes = frames.map(({ time, balls }) => {
      const [x,y,r] = balls[Math.floor(index * balls.length / count)];
      return `${time}%{transform:translate(${x}px,${y}px) scale(${r / 16})}`;
    });
    return { name, rule: `@keyframes ${name}{${keyframes.join('')}}` };
  });
});
export const serviceIconMotion = serviceIcons.flat().map(ball => ball.rule).join('\n');
