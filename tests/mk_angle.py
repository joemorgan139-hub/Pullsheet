# Synthetic plan with a slanted outside wall carrying receptacles (22t test). 1/8" = 1'-0", 36x24 sheet.
import sys,math
from reportlab.pdfgen import canvas
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/pdfperf/angle.pdf'
W,H=36*72,24*72;F=9;OX,OY=30,30
c=canvas.Canvas(out,pagesize=(W,H))
P=lambda x,y:((OX+x)*F,H-(OY+y)*F)
def band(a,b,t,fill=True):
    # wall from point a to b (feet), thickness t feet, as a filled quad
    dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy);nx,ny=-dy/L*t/2,dx/L*t/2
    pts=[P(a[0]+nx,a[1]+ny),P(b[0]+nx,b[1]+ny),P(b[0]-nx,b[1]-ny),P(a[0]-nx,a[1]-ny)]
    p=c.beginPath();p.moveTo(*pts[0])
    for q in pts[1:]:p.lineTo(*q)
    p.close();c.setLineWidth(.6);c.drawPath(p,stroke=1,fill=1 if fill else 0)
c.setFillColorRGB(0,0,0)
ext=8/12
# building: west x=0, north y=0, south y=40, east wall slanted from (50,0) to (62,40)
band((0,0),(50,0),ext);band((0,40),(62,40),ext);band((0,0),(0,40),ext);band((50,0),(62,40),ext)
band((0,20),(20,20),5/12);band((23,20),(56,20),5/12)  # one inside wall (x at y=20 on the slant = 56), 3 ft door at x=20-23
px,py=P(20,20);r=3*F;c.setLineWidth(.4);c.line(px,py,px,py-r);c.arc(px-r,py-r,px+r,py+r,0,-90)  # door leaf + swing
# receptacles on the slanted wall, inside the building
R=.5;ux,uy=12/math.hypot(12,40),40/math.hypot(12,40);nx,ny=-uy,ux  # wall direction, left normal (into the building = -x side)
for t in (8,16,26,34):
    x,y=50+12*t/40,t;cx,cy=x+nx*(ext/2+R),y+ny*(ext/2+R)
    px,py=P(cx,cy);r=R*F;c.setLineWidth(.5);c.circle(px,py,r,stroke=1,fill=0)
    for o in (-.3,.3):
        ax,ay=P(cx+ux*o*R-nx*1.45*R,cy+uy*o*R-ny*1.45*R);bx,by=P(cx+ux*o*R+nx*1.45*R,cy+uy*o*R+ny*1.45*R);c.line(ax,ay,bx,by)
def txt(s,x,y,sz=7):
    px,py=P(x,y);c.setFont('Helvetica-Bold',sz);c.drawCentredString(px,py,s)
txt('STUDIO',24,9);txt('103',24,10.6);txt('STUDIO',24,29);txt('104',24,30.6)
c.showPage();c.save()
