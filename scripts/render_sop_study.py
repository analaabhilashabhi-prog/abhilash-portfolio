"""Build the portfolio S&OP motion study with Pillow, NumPy, SciPy, OpenCV and imageio-ffmpeg."""
from pathlib import Path
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import cdist
import math
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "sop"
OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS = 1920, 1080, 60
SCALE = W / 960
DURATION = 80 + 8 / 15
N = 450
rng = np.random.default_rng(17)
index = np.arange(N)
noise = rng.random((N, 2))
colors = np.array([[45, 180, 114], [83, 222, 144], [153, 236, 182], [208, 252, 222], [248, 250, 248]])
white = [222, 234, 225]
fonts = Path("C:/Windows/Fonts")
def font(size, bold=False):
    return ImageFont.truetype(str(fonts / ("arialbd.ttf" if bold else "arial.ttf")), round(size * SCALE))

def cloud(x, y, radius, count):
    i = np.arange(count)
    theta = i * 2.399963
    r = np.sqrt((i + .5) / count) * radius
    return np.column_stack((x+r*np.cos(theta), y+r*np.sin(theta)))

def grid(x, y, counts, dx, dy):
    return [(x+j*dx, y+i*dy) for i, n in enumerate(counts) for j in range(n)]

def bars(x, base, heights, step=13):
    return [(x+i*step, base-j*7) for i,n in enumerate(heights) for j in range(n)]

def groups(centers):
    return np.concatenate([cloud(x,y,r,n) for x,y,r,n in centers])

def waves():
    return [(205+i*7, 215+row*50+21*math.sin(i*.125)-i*.48+6*math.sin(i*.61))
            for row in range(2) for i in range(80)]

scenes = []
def scene(start, title, caption, points, labels=(), mode='mixed', radius=3.2, *, timeline=scenes):
    pts=np.array(points)
    point_ids=np.floor(index*len(pts)/N).astype(int)
    pos=pts[point_ids]
    tint=colors[(point_ids*7+point_ids//9)%len(colors)].copy()
    if mode=='gray': tint[:]=white
    if mode=='forecast': tint[pos[:,0]<485]=white
    if mode=='channel': tint=colors[np.clip(((pos[:,0]-80)/169).astype(int),0,4)]
    if mode=='green': tint[:]=colors[0]
    timeline.append((start,title,caption,pos,tint,np.full(N,radius),labels))

products=['Linen shirt','Canvas jacket','Wool coat','Cotton tee','Denim shirt','Rain shell']
rows=lambda x,y,names: [(x,y+i*30,v,'ra') for i,v in enumerate(names)]
scene(0,'Last season / product sales','Which products will customers want?',grid(340,122,[15,9,18,11,7,14],14,30),rows(321,122,products),'gray',4.4)
scene(4.6,'Buying plan / units','How much should I order?',grid(340,122,[9,16,11,17,12,8],14,30),rows(321,122,products),'gray',4.4)
scene(8.3,'Delivery calendar','When does each shipment need to arrive?',grid(295,145,[18]*5,22,21),[(295,119,'Week 01','la'),(669,119,'Week 18','ra')],'gray',5)
plan=groups([(285,210,52,108),(480,210,84,235),(680,210,49,107)])
planlabels=[(285,303,'Sales','ma'),(480,313,'Plan','ma'),(680,303,'Supply','ma')]
scene(11.7,'Sales & operations planning','I align sales and supply in a single plan.',plan,planlabels)
channelnames=['Direct','Wholesale','Stores','Partners','Markets']
scene(16.3,'Channel mix','Each channel sees a different part of demand.',groups([(145+i*168,210,51,90) for i in range(5)]),[(145+i*168,287,s,'ma') for i,s in enumerate(channelnames)],'channel')
scene(20.8,'Consolidation','I bring the channels into one forecast.',cloud(480,209,117,N))
scene(24.1,'Historical view','Last season only tells part of the story.',cloud(480,209,104,N))
hist=[4,5,7,6,8,9,8,12,13,12,14,15,16,0,0,0,0,0,7,9,8,6,4,3]
labels=[(254,146,'Previous season','ra'),(254,297,'Repeated plan','ra'),(579,218,'Stockout','ma')]
scene(27.3,'Inventory history','Repeating the plan repeats the stockout.',bars(300,195,hist,18)+bars(300,345,hist,18),labels,'gray')
scene(30.9,'Forward forecast','I use AI forecasts to plan beyond today.',bars(300,195,hist,18)+bars(300,345,hist[:13]+[16,16,15,13,12,11,10,9,8,7,7],18),[(254,146,'Previous season','ra'),(254,297,'Updated forecast','ra')],'forecast')
report=grid(253,148,[13,16,12,15,10,14],9,24)+grid(535,148,[5,4,6,5,4,5],9,24)+grid(665,148,[6,4,6,5,4,5],9,24)
labels=[(251,117,'Weekly report','la'),(532,117,'Demand','la'),(661,117,'Cover','la')]
scene(34.8,'Reporting lag','A weekly report can miss a change in demand.',report,labels,'gray',3)
scene(39.4,'Live reporting','I refresh the model as new sales arrive.',report,labels,'mixed',3)
labels=[(317,311,'Warehouse A','ma'),(652,311,'Warehouse B','ma')]
scene(41,'Stock signal','A faster-selling location needs more stock.',groups([(317,213,73,325),(652,213,44,125)]),labels)
scene(43.2,'Stock transfer','An agent flags the transfer for review.',groups([(317,213,55,192),(652,213,68,258)]),labels)
scene(44.9,'Planning cycle','The sales signal feeds back into the plan.',plan,planlabels)
scene(47.2,'Channel coverage','I compare channel performance side by side.',grid(206,140,[55]*8,10,14),[(208+i*123,274,n,'la') for i,n in enumerate(channelnames)],'channel')
scene(50.1,'Inventory cover','I balance stock against expected demand.',bars(255,302,[7,12,8,16,13,19,16,23,21,25],49),mode='channel',radius=4.3)
scene(53.3,'Margin review','I look for markdown risk before the season ends.',bars(252,302,[5,8,11,14,17,19,21,23,25],56),mode='green',radius=4.4)
scene(55.9,'Buying decisions','I shift the buying budget toward faster sellers.',groups([(221,218,49,115),(389,218,30,50),(560,218,54,144),(737,218,54,141)]),[(221,299,'Hold','ma'),(389,299,'Reduce','ma'),(560,299,'Reorder','ma'),(737,299,'Reorder','ma')])
scene(59.5,'Demand monitoring','I adjust the forecast as demand changes.',waves(),[(203,123,'Forecast vs. actual','la')],mode='forecast')
scene(62.7,'Decision workflow','AI prepares the signals. Your team approves the buy.',grid(277,145,[19,15,17,14],9,36),[(480,145,'Refresh forecast','la'),(480,181,'Review stock risk','la'),(480,217,'Draft purchase order','la'),(480,253,'Approve order','la')],'green')
scene(65.2,'Approval','One decision updates the whole plan.',cloud(480,205,83,N))
scene(68.2,'Across the business','Sales, buying and operations can work from the same figures.',groups([(160+x*127,154+y*71,22,22) for y in range(3) for x in range(6)]))
scene(73.8,'Connected operations','',cloud(480,210,14,N),'','green')
scene(76,'S&OP','',groups([(450,210,23,180),(476,210,18,90),(508,210,23,180)]),'','green')
scene(78,'Anala Abhilash','Sales & operations planning',groups([(454,208,13,110),(480,208,22,230),(506,208,13,110)]),'','green')

def background(stage, heading, end_card):
    _, title, caption, _, _, _, labels = stage
    image = Image.new("RGB", (W, H), "black")
    draw = ImageDraw.Draw(image)

    def label(x, y, text, size, fill, anchor, bold=False):
        draw.text((round(x*SCALE), round(y*SCALE)), text, font=font(size, bold),
                  fill=fill, anchor=anchor)

    label(56, 32, heading, 13, "#95e8b5", "la", True)
    label(904, 32, title, 14, "#d4e4d8", "ra")
    for x, y, text, anchor in labels:
        label(x, y-6, text, 15, "#d9ebdd", anchor)
    if stage[0] == end_card:
        label(480, 279, title, 42, "white", "ma", True)
    if caption:
        size = 30
        while draw.textlength(caption, font=font(size, True)) > 880*SCALE:
            size -= 1
        label(480, 423, caption, size, "#ffffff", "ma", True)
    return np.array(image)


def smooth(value):
    u = np.clip(value, 0, 1)
    return u**3 * (10 + u * (-15 + 6*u))


def align_formations(stages):
    # Keep nearby particles together when a graph turns into another shape.
    for k in range(1, len(stages)):
        start, title, caption, points, tint, sizes, labels = stages[k]
        _, order = linear_sum_assignment(cdist(stages[k-1][3], points, "sqeuclidean"))
        stages[k] = (start, title, caption, points[order], tint[order], sizes[order], labels)


def render(stages=scenes, duration=DURATION, folder=OUT, filename="planning-study-spaced-1080p60.mp4",
           poster="planning-study.webp", heading="S&OP   /   PLANNING STUDY", poster_time=15, burst_time=65.2):
    stages = list(stages)
    align_formations(stages)
    folder.mkdir(parents=True, exist_ok=True)
    cv2.setNumThreads(2)
    backgrounds = [background(stage, heading, stages[-1][0]) for stage in stages]
    output = folder / filename
    temp = output.with_suffix(".rendering.mp4")
    args = [imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
            "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{W}x{H}", "-r", str(FPS),
            "-i", "-", "-an", "-c:v", "libx264", "-threads", "5", "-preset", "veryfast",
            "-crf", "19", "-maxrate", "8M", "-bufsize", "16M", "-g", "90",
            "-pix_fmt", "yuv420p", "-colorspace", "smpte170m", "-movflags", "+faststart", str(temp)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
        k = 0
        for frame in range(round(duration*FPS)):
            t = frame/FPS
            if k+1 < len(stages) and t >= stages[k+1][0]:
                k += 1
            start, _, _, end, tint, sizes, _ = stages[k]
            prior = max(0, k-1)
            previous = stages[prior]
            next_time = stages[k+1][0] if k+1 < len(stages) else duration
            length = min(1.55, (next_time-start)*.76)
            # Resolve the end card back into the opening frame before the player loops.
            if t > duration-.85:
                prior = k
                previous = stages[k]
                end, tint, sizes = stages[0][3:6]
                dest = 0
                elapsed, length = t-(duration-.85), .85
            else:
                dest = k
                elapsed = t-start
            u = np.clip(elapsed/length, 0, 1)
            fade = smooth(u)
            img = (cv2.addWeighted(backgrounds[prior], 1-fade, backgrounds[dest], fade, 0)
                   if u < 1 and prior != dest else backgrounds[dest].copy())
            blend = smooth((u - .12*noise[:,0])/.88)[:,None]
            delta = end - previous[3]
            pos = previous[3] + delta*blend
            # Curve along a perpendicular tangent and arrive with zero relative velocity.
            arc = np.column_stack((-delta[:,1], delta[:,0]))
            pos += arc * (.30 * np.sin(np.pi*blend)**2)
            rgb = previous[4]*(1-blend) + tint*blend
            radius = previous[5]*(1-blend[:,0]) + sizes*blend[:,0]
            for point, color, r in zip(np.rint(pos*SCALE*16).astype(int).tolist(),
                                       rgb.astype(int).tolist(), np.rint(radius*SCALE*16).astype(int).tolist()):
                cv2.circle(img, point, r, color, -1, cv2.LINE_AA, 4)
            # Keep the approval burst anchored to the decision and fade it out.
            if start == burst_time and 0 < elapsed < length:
                age = t-start
                alpha = np.sin(np.pi*u)**2
                for j, (a,b) in enumerate(noise[:70]):
                    x = 480 + (a-.5)*age*350
                    y = 205 - age*(100+180*b) + age*age*55
                    cv2.circle(img, (round(x*SCALE*16), round(y*SCALE*16)), round(2*SCALE*16),
                               (colors[j%5]*alpha).astype(int).tolist(), -1, cv2.LINE_AA, 4)
            if frame == poster_time*FPS:
                Image.fromarray(img).save(folder/poster, quality=92)
            yuv = cv2.cvtColor(img, cv2.COLOR_RGB2YUV_I420)
            encoder.stdin.write(memoryview(yuv))
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Video encoding failed")
    temp.replace(output)


if __name__ == "__main__":
    render()


