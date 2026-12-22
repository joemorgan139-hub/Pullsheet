# Messier plan for the scan test: E-size 42x30, 1/8"=1'-0". Architectural background screened gray with
# hairline double-line walls, column grid (dash-dot) through everything, hatched CMU, windows, casework,
# dimension strings, title block, electrical symbols and homeruns drawn black on top.
import sys,math
from reportlab.pdfgen import canvas
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/pdfperf/plan2.pdf'
W,H=42*72,30*72;F=9;OX,OY=40,40
c=canvas.Canvas(out,pagesize=(W,H))
P=lambda x,y:((OX+x)*F,H-(OY+y)*F)
G=.6  # screened background gray
def ln(x1,y1,x2,y2,w=.1,g=G,dash=None):
    a=P(x1,y1);b=P(x2,y2);c.setStrokeColorRGB(g,g,g);c.setLineWidth(w);c.setDash(list(dash)) if dash else c.setDash();c.line(a[0],a[1],b[0],b[1])
def wall(x1,y1,x2,y2,t,gaps=(),hatch=False):
    hz=y1==y2;a,b=(min(x1,x2),max(x1,x2)) if hz else (min(y1,y2),max(y1,y2));segs=[];cur=a
    for g,w in sorted(gaps):segs.append((cur,g-w/2));cur=g+w/2
    segs.append((cur,b))
    for s,e in segs:
        if e-s<=0:continue
        if hz:
            ln(s,y1-t/2,e,y1-t/2);ln(s,y1+t/2,e,y1+t/2)
            if hatch:
                k=s
                while k<e-t: ln(k,y1+t/2,k+t,y1-t/2,.05);k+=.75
        else:
            ln(x1-t/2,s,x1-t/2,e);ln(x1+t/2,s,x1+t/2,e)
            if hatch:
                k=s
                while k<e-t: ln(x1-t/2,k,x1+t/2,k+t,.05);k+=.75
    for g,w in gaps:
        # jambs, door leaf and swing arc (gray hairlines)
        if hz:
            ln(g-w/2,y1-t/2,g-w/2,y1+t/2);ln(g+w/2,y1-t/2,g+w/2,y1+t/2);ln(g-w/2,y1,g-w/2,y1+w)
            px,py=P(g-w/2,y1);r=w*F;c.setLineWidth(.1);c.arc(px-r,py-r,px+r,py+r,-90,90)
        else:
            ln(x1-t/2,g-w/2,x1+t/2,g-w/2);ln(x1-t/2,g+w/2,x1+t/2,g+w/2);ln(x1,g-w/2,x1+w,g-w/2)
            px,py=P(x1,g-w/2);r=w*F;c.setLineWidth(.1);c.arc(px-r,py-r,px+r,py+r,0,-90)
def window(x1,x2,y,t):
    for o in (-t/2,-t/6,t/6,t/2): ln(x1,y+o,x2,y+o,.08)
# title block + border (black)
c.setStrokeColorRGB(0,0,0);c.setLineWidth(2);c.rect(36,36,W-72,H-72);c.setLineWidth(1.5);c.line(W-36-4.5*72,36,W-36-4.5*72,H-36)
c.setFont('Helvetica-Bold',18);c.setFillColorRGB(0,0,0);c.drawString(W-36-4.2*72,120,'E-101');c.setFont('Helvetica',9);c.drawString(W-36-4.2*72,160,'FIRST FLOOR POWER PLAN')
# column grid (dash-dot) well past the building
for i,x in enumerate([0,25,50,75,100]):
    ln(x,-12,x,62,.2,G,(12,3,2,3));a=P(x,-14);c.setStrokeColorRGB(G,G,G);c.circle(a[0],a[1],12);c.setFont('Helvetica',9);c.setFillColorRGB(G,G,G);c.drawCentredString(a[0],a[1]-3,'ABCDE'[i])
for j,y in enumerate([0,30,60]):
    ln(-12,y,112,y,.2,G,(12,3,2,3));a=P(-14,y);c.circle(a[0],a[1],12);c.drawCentredString(a[0],a[1]-3,str(j+1))
ext=10/12;t=4.5/12
# exterior CMU hatched, windows
wall(0,0,100,0,ext,hatch=True,gaps=[(15,4)]);window(13,17,0,ext)
wall(0,60,100,60,ext,hatch=True,gaps=[(60,6)]);window(57,63,60,ext)
wall(0,0,0,60,ext,hatch=True,gaps=[(34,3)]);wall(100,0,100,60,ext,hatch=True)
# interior partitions
wall(0,20,100,20,t,gaps=[(8,3),(30,3),(70,3),(90,3)])
wall(0,28,100,28,t,gaps=[(10,3),(40,3),(85,3)])
wall(20,0,20,20,t);wall(50,0,50,20,t);wall(80,0,80,20,t)
wall(25,28,25,60,t);wall(60,28,60,60,t,gaps=[(45,3)])
wall(60,44,100,44,t,gaps=[(80,3)])
# casework, furniture (gray)
for fx,fy in [(5,35),(12,35),(5,48),(30,40),(40,40),(30,50)]:
    a=P(fx,fy);c.setStrokeColorRGB(G,G,G);c.setLineWidth(.1);c.rect(a[0],a[1]-4*F,5*F,4*F)
ln(51,2,79,2,.1);ln(51,4,79,4,.1)  # counter
# room names/numbers (gray)
def txt(s,x,y,sz=8,g=G):
    a=P(x,y);c.setFont('Helvetica-Bold',sz);c.setFillColorRGB(g,g,g);c.drawCentredString(a[0],a[1],s)
for s,x,y in [('MAIN ELEC',10,9),('100',10,10.7),('TELECOM',35,9),('101',35,10.7),('BREAK',65,9),('102',65,10.7),('STORAGE',90,9),('103',90,10.7),('CORRIDOR',50,24.5),('OPEN OFFICE',12,44),('104',12,45.7),('CONFERENCE',42,44),('105',42,45.7),('MECH',80,36),('106',80,37.7),('OFFICE',80,52),('107',80,53.7)]:txt(s,x,y)
# dimension strings (gray, thin) above
ln(0,-6,100,-6,.1);txt("100'-0\"",50,-6.6,6)
for x in (0,25,50,75,100): ln(x,-7,x,-5,.1)
# electrical layer (black, on top): panels, receptacles, homeruns, tags
c.setStrokeColorRGB(0,0,0);c.setFillColorRGB(0,0,0)
def pnl(x,y,tag):
    a=P(x,y);c.setLineWidth(.7);c.rect(a[0]-9,a[1]-4,18,4,fill=1);c.setFont('Helvetica-Bold',7);c.drawString(a[0]+12,a[1]-8,tag)
pnl(3,1.2,'MDP');pnl(8,1.2,'LP-1');pnl(13,1.2,'T-1');pnl(52,21,'LP-2')
for x,y in [(30,19.4),(40,19.4),(70,19.4),(5,28.6),(15,28.6),(35,59.4),(45,59.4),(90,44.6),(70,59.4)]:
    a=P(x,y);c.setLineWidth(.7);c.circle(a[0],a[1],3.5);c.line(a[0]-5,a[1]+1,a[0]+5,a[1]+1);c.line(a[0]-5,a[1]-1,a[0]+5,a[1]-1)
c.setLineWidth(.7);c.setDash(6,3)
pth=c.beginPath();a=P(8,2);pth.moveTo(*a);b=P(8,12);pth.curveTo(a[0]+40,a[1]-20,b[0]+60,b[1]+20,*P(30,18));c.drawPath(pth)
c.setDash();c.setFont('Helvetica',6);a=P(31,17);c.drawString(a[0],a[1],'LP-1-2,4')
c.showPage();c.save();print(out)
