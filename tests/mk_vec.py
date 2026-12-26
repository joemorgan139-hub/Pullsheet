# Synthetic drawn-line plan for the 22u line reader: walls as pairs of lines, doors with leaf + swing, plugs, room names
# and numbers, a stair (evenly spaced lines), a notes box, one slanted outside wall. 1/8" = 1'-0", 36x24 sheet.
import sys,math
from reportlab.pdfgen import canvas
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/pdfperf/vec.pdf'
W,H=36*72,24*72;F=9;OX,OY=30,30
c=canvas.Canvas(out,pagesize=(W,H))
P=lambda x,y:((OX+x)*F,H-(OY+y)*F)
def ln(a,b,w=.6):
    c.setLineWidth(w);c.line(*P(*a),*P(*b))
def wall(a,b,t,gaps=()):
    # wall centre line a->b (feet), thickness t (feet), drawn as two parallel lines, door gaps [(dist from a, width)]
    dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy);ux,uy=dx/L,dy/L;nx,ny=-uy*t/2,ux*t/2
    cur=0;segs=[]
    for g,w in sorted(gaps):segs.append((cur,g));cur=g+w
    segs.append((cur,L))
    for s0,s1 in segs:
        if s1-s0<=0:continue
        p0=(a[0]+ux*s0,a[1]+uy*s0);p1=(a[0]+ux*s1,a[1]+uy*s1)
        for sg in (1,-1):ln((p0[0]+nx*sg,p0[1]+ny*sg),(p1[0]+nx*sg,p1[1]+ny*sg))
        if s0>0:ln((p0[0]+nx,p0[1]+ny),(p0[0]-nx,p0[1]-ny))
        if s1<L:ln((p1[0]+nx,p1[1]+ny),(p1[0]-nx,p1[1]-ny))
    for g,w in gaps:
        # leaf from the hinge, square to the wall, and a quarter arc back to the other jamb
        h=(a[0]+ux*g,a[1]+uy*g);e=(h[0]-uy*w,h[1]+ux*w);ln(h,e,.4)
        cx,cy=P(*h);r=w*F;c.setLineWidth(.4)
        a0=math.degrees(math.atan2(-uy,ux));c.arc(cx-r,cy-r,cx+r,cy+r,a0,-90)
def plug(x,y,ang):
    # circle with two parallel legs out one side (duplex), any angle (radians, legs point that way)
    R=.45;cx,cy=P(x,y);c.setLineWidth(.5);c.circle(cx,cy,R*F,stroke=1,fill=0)
    ux,uy=math.cos(ang),math.sin(ang);vx,vy=-uy,ux
    for o in (-.35,.35):
        e=math.sqrt(1-o*o)*R;ln((x+vx*o*R-ux*e,y+vy*o*R-uy*e),(x+vx*o*R+ux*(e+.7*R),y+vy*o*R+uy*(e+.7*R)),.5)
def txt(s,x,y,sz=7):
    px,py=P(x,y);c.setFont('Helvetica-Bold',sz);c.drawCentredString(px,py,s)
t=8/12;ti=5/12
# outside: west x=0, north y=0, south y=48; east wall slanted (90,0)->(100,48)
wall((0,0),(90,0),t);wall((0,48),(100,48),t);wall((0,0),(0,48),t,gaps=[(20,3)]);wall((90,0),(100,48),t)
# inside: corridor y=20..26, rooms north and south, doors on the corridor
wall((0,20),(94.17,20),ti,gaps=[(10,3),(40,3),(70,3)]);wall((0,26),(95.42,26),ti,gaps=[(12,3),(45,3),(75,3)])
for x in (30,60):wall((x,0),(x,20),ti);wall((x,26),(x,48),ti)
# names + numbers
for i,(x,y,n) in enumerate([(15,9,'OFFICE'),(45,9,'STORAGE'),(75,9,'CLASSROOM'),(15,37,'WORK ROOM'),(45,37,'READING'),(78,37,'MUSIC'),(45,23,'CORRIDOR')]):
    txt(n,x,y);txt(str(101+i),x,y+1.6)
# receptacles on walls (legs into the wall)
NOPL=len(sys.argv)>2 and sys.argv[2]=='noplugs'
_plug=plug
def plug(x,y,ang):
    if not NOPL:_plug(x,y,ang)
for x in (8,22):plug(x,.9,-math.pi/2)
for x in (38,52):plug(x,47.1,math.pi/2)
plug(.9,10,math.pi);plug(.9,36,math.pi)
plug(66,.9,-math.pi/2)
# stair in the classroom corner: 14 evenly spaced treads (not walls)
for k in range(14):ln((32+k*.9,12),(32+k*.9,18),.4)
ln((32,12),(44.6,12),.4);ln((32,18),(44.6,18),.4)
# a notes box off to the right with words (not a room)
c.setLineWidth(.6);x0,y0=P(150,2);x1,y1=P(180,30);c.rect(x0,y1,x1-x0,y0-y1)
for k in range(12):
    px,py=P(152,4+k*2);c.setFont('Helvetica',6);c.drawString(px,py,'%d. PROVIDE AND INSTALL ALL WORK PER NEC 2023.'%(k+1))
# floor tile hatch in the corridor (many short lines) so the sheet has plenty of drawn lines
for k in range(0,300):ln((1+k*.3,20.6),(1+k*.3,20.9),.2)
c.showPage();c.save()
