# Synthetic floor plan for the plan-scan test: 1/8" = 1'-0" (9 pt per foot), 36x24 sheet.
import sys
from reportlab.pdfgen import canvas
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/pdfperf/plan.pdf'
W,H=36*72,24*72;F=9;OX,OY=30,30
c=canvas.Canvas(out,pagesize=(W,H))
P=lambda x,y:((OX+x)*F,H-(OY+y)*F)
def wall(x1,y1,x2,y2,t,gaps=(),fill=False):
    # axis-aligned wall from (x1,y1) to (x2,y2) feet, thickness t feet, door gaps [(center,width)] along it
    hz=y1==y2;a,b=(min(x1,x2),max(x1,x2)) if hz else (min(y1,y2),max(y1,y2))
    segs=[];cur=a
    for g,w in sorted(gaps):
        segs.append((cur,g-w/2));cur=g+w/2
    segs.append((cur,b))
    for s,e in segs:
        if e-s<=0: continue
        if hz: x0,y0,x9,y9=s,y1-t/2,e,y1+t/2
        else: x0,y0,x9,y9=x1-t/2,s,x1+t/2,e
        (px,py),(qx,qy)=P(x0,y0),P(x9,y9)
        c.setLineWidth(.6)
        c.rect(min(px,qx),min(py,qy),abs(qx-px),abs(qy-py),stroke=1,fill=1 if fill else 0)
    for g,w in gaps:
        # door leaf + swing arc
        if hz: hx,hy=g-w/2,y1
        else: hx,hy=x1,g-w/2
        px,py=P(hx,hy);r=w*F;c.setLineWidth(.4)
        if hz: c.line(px,py,px,py-r);c.arc(px-r,py-r,px+r,py+r,0,-90)
        else: c.line(px,py,px+r,py);c.arc(px-r,py-r,px+r,py+r,-90,-90)
c.setFillColorRGB(0,0,0)
# exterior 8" filled
ext=8/12
wall(0,0,80,0,ext,fill=True);wall(0,48,80,48,ext,fill=True);wall(0,0,0,48,ext,gaps=[(20,3)],fill=True);wall(80,0,80,48,ext,fill=True)
t=5/12
wall(0,16,80,16,t,gaps=[(10,3),(32,3),(60,3)])   # rooms 101/102/105 to corridor
wall(0,24,80,24,t,gaps=[(15,3),(55,3)])          # corridor to 103/104
wall(20,0,20,16,t);wall(44,0,44,16,t);wall(30,24,30,48,t)
def txt(s,x,y,sz=7):
    px,py=P(x,y);c.setFont('Helvetica-Bold',sz);c.drawCentredString(px,py,s)
txt('ELECTRICAL',10,7);txt('101',10,8.6);txt('STORAGE',32,8);txt('102',32,9.6);txt('BREAK',62,8);txt('105',62,9.6)
txt('CORRIDOR',40,20.6);txt('OFFICE',15,36);txt('103',15,37.6);txt('MECHANICAL',55,36);txt('104',55,37.6)
txt('LP-1',4,1.6,5);txt('T-1',14,1.6,5);txt('MDP',60,25.6,5)
# panel and transformer drawn against the north wall of 101 (thin)
c.setLineWidth(.4);x,y=P(3,.4);c.rect(x,y-1.5,2*F*0+18,-6);x,y=P(13,.4);c.rect(x,y-1.5,22,-18)
# furniture in the office (thin)
for fx,fy in [(4,28),(12,28),(4,40)]:
    x,y=P(fx,fy);c.rect(x,y-36,54,36)
# a filled column in 104
x,y=P(70,40);c.rect(x,y-12,12,12,stroke=0,fill=1)
# dimension string above the building
c.setLineWidth(.3);a=P(0,-4);b=P(80,-4);c.line(a[0],a[1],b[0],b[1]);c.setFont('Helvetica',6);c.drawCentredString((a[0]+b[0])/2,a[1]+3,"80'-0\"")
if len(sys.argv)>2 and sys.argv[2]=='plugs':
    # receptacle symbols (circle + lines past it), a light (circle + X) and a J-box: only the receptacles should be read as plugs
    R=.5
    def rec(x,y,dirv,n=2,quad=False):
        px,py=P(x,y);r=R*F;c.setLineWidth(.5);c.circle(px,py,r,stroke=1,fill=0)
        for d in ([dirv,not dirv] if quad else [dirv]):
            offs=[-.3,.3] if n==2 else [0]
            for o in offs:
                if d: c.line(px+o*r,py-1.45*r,px+o*r,py+1.45*r)
                else: c.line(px-1.45*r,py+o*r,px+1.45*r,py+o*r)
    rec(1.2,32,True);rec(20,46.9,False);rec(40,16.9,False);rec(50,46.9,False,quad=True);rec(78.8,30,True)
    px,py=P(78.8,28.6);c.setFont('Helvetica-Bold',4);c.drawCentredString(px,py,'GFI')
    px,py=P(15,32);r=.9*F;c.circle(px,py,r);c.line(px-.7*r,py-.7*r,px+.7*r,py+.7*r);c.line(px-.7*r,py+.7*r,px+.7*r,py-.7*r)
    px,py=P(55,30);c.circle(px,py,.5*F);c.setFont('Helvetica-Bold',5);c.drawCentredString(px,py-2,'J')
if len(sys.argv)>2 and sys.argv[2]=='squares':
    # another drawing style: receptacles are small squares with two bars inside; a legend on the right says so
    def sq(px,py):
        h=.45*F;c.setLineWidth(.6);c.rect(px-h,py-h,2*h,2*h,stroke=1,fill=0);c.setLineWidth(.9);c.line(px-.35*h,py-.55*h,px-.35*h,py+.55*h);c.line(px+.35*h,py-.55*h,px+.35*h,py+.55*h)
    def tri(px,py):
        h=.5*F;c.setLineWidth(.6);p=c.beginPath();p.moveTo(px-h,py-h*.8);p.lineTo(px+h,py-h*.8);p.lineTo(px,py+h);p.close();c.drawPath(p,stroke=1,fill=0)
    for x,y in [(1.4,32),(20,46.6),(40,17.2),(50,46.6),(78.6,30)]: sq(*P(x,y))
    for x,y in [(10,46.6),(60,17.2)]: tri(*P(x,y))
    LX,LY=1700,H-300;c.setFont('Helvetica-Bold',10);c.drawString(LX,LY+30,'ELECTRICAL LEGEND');c.setFont('Helvetica',8)
    sq(LX+10,LY);c.drawString(LX+30,LY-3,'DUPLEX RECEPTACLE, 18" AFF')
    tri(LX+10,LY-30);c.drawString(LX+30,LY-33,'DATA OUTLET')
    c.circle(LX+10,LY-60,.5*F);c.drawString(LX+30,LY-63,'JUNCTION BOX')
if len(sys.argv)>2 and sys.argv[2]=='lollipop':
    # another style: two lines through the circle that stick out on the wall side only
    R=.5
    def lol(x,y,dx,dy):
        px,py=P(x,y);r=R*F;c.setLineWidth(.5);c.circle(px,py,r,stroke=1,fill=0)
        for o in (-.3,.3):
            if dx==0: c.line(px+o*r,py+dy*r*.97,px+o*r,py-dy*1.7*r)
            else: c.line(px-dx*r*.97,py+o*r,px+dx*1.7*r,py+o*r)
    lol(1.6,32,-1,0);lol(20,46.4,0,-1);lol(40,17.6,0,1);lol(78.4,30,1,0)
    px,py=P(15,32);r=.9*F;c.circle(px,py,r);c.line(px-.7*r,py-.7*r,px+.7*r,py+.7*r);c.line(px-.7*r,py+.7*r,px+.7*r,py-.7*r)
    px,py=P(55,30);c.circle(px,py,.5*F);c.setFont('Helvetica-Bold',5);c.drawCentredString(px,py-2,'J');c.line(px+.5*F,py,px+1.2*F,py)
c.setFont('Helvetica-Bold',12);c.drawString(W-300,60,'FIRST FLOOR ELECTRICAL PLAN  1/8" = 1\'-0"')
c.showPage();c.save();print(out)
