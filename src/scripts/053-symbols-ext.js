/* ===== Pullsheet electrical symbol library (original drawings, written for Pullsheet) =====
   Every symbol: id, name, category, list (A-I of the drafting prompt), drawing in unit size (radius 1),
   insertion point, connection points, typed attributes and an optional 3D type. */
(function(){
const T2=Math.PI*2;
const C=(r,f,x,y)=>({k:'a0',c:{x:x||0,y:y||0},r,a0:0,a1:T2,acw:false,full:true,f:f?1:0});
const A=(r,a0,a1,x,y)=>({k:'a0',c:{x:x||0,y:y||0},r,a0,a1,acw:false});
const L=(x1,y1,x2,y2)=>({k:'pl',pts:[{x:x1,y:y1},{x:x2,y:y2}],closed:false});
const P=(pts,cl,f)=>({k:'pl',pts:pts.map(([x,y])=>({x,y})),closed:!!cl,f:f?1:0});
const B=(w,h,f,x,y)=>{x=x||0;y=y||0;return P([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],1,f)};
const Tx=(s,h,x,y)=>({k:'text',p:{x:x||0,y:y||0},s,h:h||Math.min(.7,1.7/Math.max(1,String(s).length*.62)),al:'center',bl:'middle'});
/* base outlines */
const BASE={
 circ:l=>[C(.8),l?Tx(l):null],
 dot:l=>[C(.35,1),l?Tx(l,.55,0,-.85):null],
 box:l=>[B(1.7,1.1),l?Tx(l):null],
 boxf:l=>[B(1.7,1.1),P([[-.85,-.55],[.85,-.55],[-.85,.55]],1,1),l?Tx(l,.5,.3,.25):null],
 sq:l=>[B(1.3,1.3),l?Tx(l):null],
 lin:l=>[B(2.4,.55),l?Tx(l,.42):null],
 linx:l=>[B(2.4,.55),L(-1.2,0,1.2,0),l?Tx(l,.42,0,-.7):null],
 hex:l=>[P([[-.9,0],[-.45,-.78],[.45,-.78],[.9,0],[.45,.78],[-.45,.78]],1),l?Tx(l):null],
 tri:l=>[P([[0,-.9],[.85,.6],[-.85,.6]],1),l?Tx(l,.45,0,.2):null],
 dia:l=>[P([[0,-.95],[.95,0],[0,.95],[-.95,0]],1),l?Tx(l,.5):null],
 half:l=>[A(.75,Math.PI,T2),L(-.95,0,.95,0),l?Tx(l,.42,0,-.35):null],
 rec:l=>[C(.6),L(-.95,-.2,.95,-.2),L(-.95,.2,.95,.2),l?Tx(l,.5,0,-1.05):null],
 rec1:l=>[C(.6),L(-.95,0,.95,0),l?Tx(l,.5,0,-1.05):null],
 sw:l=>[Tx(l||'S',.85)],
 xf:l=>[C(.5,0,-.38,0),C(.5,0,.38,0),l?Tx(l,.42,0,-.85):null],
 disc:l=>[B(1.5,1.1),L(-.75,.55,.75,-.55),l?Tx(l,.42,0,-.85):null],
 rln:l=>[L(-1.2,0,1.2,0),l?Tx(l,.45,0,-.45):null],
 tray:l=>[L(-1.2,-.3,1.2,-.3),L(-1.2,.3,1.2,.3),L(-.6,-.3,-.6,.3),L(0,-.3,0,.3),L(.6,-.3,.6,.3),l?Tx(l,.4,0,-.75):null]};
const AT={
 A:{tag:'',W:'',V:'',mount:'',maker:'',model:'',zone:''},
 B:{V:120,A:20,NEMA:'5-20R',mount:18,va:180,note:''},
 C:{mount:46,zone:'',type:''},
 D:{tag:'',V:'',ph:'',A:'',AIC:'',maker:'',model:''},
 E:{size:'',nema:'',mat:'',mount:''},
 F:{addr:'',loop:'',zone:'',type:''},
 G:{tag:'',cable:'',mount:''},
 H:{tag:'',hp:'',V:'',ph:'',fla:''},
 I:{type:'',size:'3/4"',wires:'',ckt:'',elev:''}};
const CAT={A:'Lighting',B:'Receptacles',C:'Switches and controls',D:'Distribution equipment',E:'Boxes and enclosures',F:'Fire alarm',G:'Low voltage and communications',H:'Mechanical connections',I:'Raceway'};
const CP={l:[{x:-1,y:0,n:'Left'},{x:1,y:0,n:'Right'}],c:[{x:0,y:0,n:'Center'}],w:[{x:0,y:.6,n:'Wall'}],t:[{x:0,y:-.6,n:'Top'},{x:0,y:.6,n:'Bottom'}]};
/* [id, name, list, base, label, extra drawing, 3D type, connection points, attribute changes] */
const LIST=[
 ['lt-dl','Recessed downlight','A','circ','',[C(.25,1)],'light','c'],['lt-led','LED recessed fixture','A','circ','LED',0,'light','c'],['lt-surf','Surface-mounted fixture','A','box','S',0,'light','c'],
 ['lt-pend','Pendant light','A','circ','P',[L(0,-.8,0,-1.2)],'light','c'],['lt-lin','Linear fixture','A','lin','',0,'light','l'],['lt-strip','Strip light','A','linx','ST',0,'light','l'],
 ['lt-hb','High-bay fixture','A','hex','HB',0,'light','c'],['lt-lb','Low-bay fixture','A','hex','LB',0,'light','c'],['lt-wall','Wall-mounted fixture','A','half','',0,'light','w'],
 ['lt-sconce','Wall sconce','A','half','SC',0,'light','w'],['lt-wpk','Exterior wall pack','A','boxf','WP',0,'light','w'],['lt-flood','Floodlight','A','tri','FL',0,'light','c'],
 ['lt-pole','Pole light','A','circ','PL',[B(.5,.5,0,0,1.2),L(0,.8,0,.95)],'light','c'],['lt-em','Emergency light','A','box','',[C(.25,1,-.45,0),C(.25,1,.45,0)],'light','c',{bat:'90 min'}],
 ['lt-exit','Exit sign','A','box','EXIT',[P([[.95,0],[.75,-.18],[.75,.18]],1,1)],'light','c',{faces:'1',arrows:''}],['lt-exem','Exit / emergency combination','A','box','X/EM',0,'light','c',{faces:'1',bat:'90 min'}],
 ['lt-track','Track lighting','A','rln','',[C(.2,0,-.7,0),C(.2,0,0,0),C(.2,0,.7,0)],'light','l'],['lt-uc','Under-cabinet light','A','lin','UC',0,'light','l'],['lt-cove','Cove light','A','linx','CV',0,'light','l'],
 ['lt-deco','Decorative fixture','A','circ','',[P([[0,-.55],[.15,-.15],[.55,0],[.15,.15],[0,.55],[-.15,.15],[-.55,0],[-.15,-.15]],1,1)],'light','c'],
 ['lt-os','Fixture with occupancy sensor','A','circ','OS',0,'light','c'],['lt-day','Fixture with daylight sensor','A','circ','DL',0,'light','c'],['lt-ctl','Lighting control device','A','dia','LC',0,'',''],
 ['rc-wr','Weather-resistant receptacle','B','rec','WR',0,'recep','w'],['rc-fb','Floor box','B','sq','',[C(.4),L(-.4,0,.4,0)],'recep','c',{mount:0}],['rc-ff','Furniture feed','B','box','FF',0,'recep','c',{mount:0}],
 ['rc-pt','Poke-through device','B','circ','PT',[L(-.56,-.56,.56,.56)],'recep','c',{mount:0}],['rc-ded','Dedicated equipment receptacle','B','rec','',[P([[0,-.35],[.3,.2],[-.3,.2]],1,1)],'recep','w'],
 ['rc-tl','Twist-lock receptacle','B','rec1','TL',[A(.35,0,Math.PI)],'recep','w',{NEMA:'L5-20R'}],['rc-ig','Isolated-ground receptacle','B','rec','IG',[P([[0,-.3],[.26,.15],[-.26,.15]],1)],'recep','w',{NEMA:'5-20R IG'}],
 ['rc-spec','Specialty receptacle','B','rec1','SP',0,'recep','w'],['rc-rec','Recessed receptacle','B','rec','RR',[B(1.5,1.5)],'recep','w'],['rc-ext','Exterior receptacle','B','rec','EXT',0,'recep','w'],
 ['rc-ceil','Ceiling-mounted receptacle','B','rec','C',[C(.95)],'recep','c',{mount:'ceiling'}],['rc-hgt','Receptacle at special height','B','rec','+48"',0,'recep','w',{mount:48}],
 ['rc-250','250 V receptacle','B','rec1','250',0,'recep','w',{V:240,NEMA:'6-20R',va:''}],['rc-30','30 A receptacle','B','rec1','30A',0,'recep','w',{V:240,A:30,NEMA:'14-30R',va:''}],
 ['rc-50','50 A receptacle','B','rec1','50A',0,'recep','w',{V:240,A:50,NEMA:'14-50R',va:''}],['rc-gfwr','GFCI weather-resistant receptacle','B','rec','GF/WR',0,'recep','w'],['rc-usbc','USB-C receptacle','B','rec','USB-C',0,'recep','w'],
 ['sw-1','Single-pole switch','C','sw','S',0,'sw','w'],['sw-3','Three-way switch','C','sw','S3',0,'sw','w'],['sw-4','Four-way switch','C','sw','S4',0,'sw','w'],['sw-dim','Dimmer switch','C','sw','SD',0,'sw','w'],
 ['sw-occ','Occupancy sensor switch','C','sw','SO',0,'sw','w'],['sw-vac','Vacancy sensor switch','C','sw','SV',0,'sw','w'],['sw-cos','Ceiling occupancy sensor','C','circ','OC',[L(-.8,0,-1.1,0),L(.8,0,1.1,0)],'','c'],
 ['sw-wos','Wall-mounted sensor','C','half','WS',0,'sw','w'],['sw-pc','Photocell','C','circ','PC',0,'','c'],['sw-tc','Time clock','C','box','TC',0,'sw','w'],['sw-lcp','Lighting control panel','C','box','LCP',0,'panel','w'],
 ['sw-rp','Relay panel','C','box','RP',0,'panel','w'],['sw-ct','Lighting contactor','C','box','LC',[L(-.5,.3,.5,.3)],'jbox','w'],['sw-lv','Low-voltage control station','C','sw','SLV',0,'sw','w'],
 ['sw-key','Key switch','C','sw','SK',0,'sw','w'],['sw-elcu','Emergency lighting control unit','C','box','ELCU',0,'jbox','w'],
 ['eq-msb','Main switchboard','D','boxf','MSB',0,'swbd','w'],['eq-dp','Distribution panel','D','boxf','DP',0,'panel','w'],['eq-lp','Lighting panel','D','boxf','LP',0,'panel','w'],['eq-pp','Power panel','D','boxf','PP',0,'panel','w'],
 ['eq-mcc','Motor control center','D','box','MCC',[L(-.85,0,.85,0)],'mcc','w'],['eq-xf','Transformer','D','xf','T',0,'xfmr','c',{kva:'',pri:'480',sec:'208/120'}],['eq-disc','Disconnect switch','D','disc','DS',0,'disc','w'],
 ['eq-ss','Safety switch','D','disc','SS',0,'disc','w'],['eq-cb','Circuit breaker','D','box','',[A(.5,Math.PI,T2,0,.2)],'disc','w'],['eq-fds','Fused disconnect','D','disc','FDS',[B(.5,.2,1,0,.3)],'disc','w'],
 ['eq-mtr','Meter','D','circ','M',0,'jbox','w'],['eq-ats','Automatic transfer switch','D','box','ATS',0,'disc','w'],['eq-gen','Generator','D','circ','G',[A(.5,.6,2.5)],'xfmr','c',{kw:''}],
 ['eq-ups','UPS','D','box','UPS',0,'panel','w',{kva:''}],['eq-bus','Busway','D','linx','BUS',[L(-1.2,-.15,1.2,-.15),L(-1.2,.15,1.2,.15)],'','l'],['eq-pb','Panelboard','D','boxf','PNL',0,'panel','w'],
 ['eq-cab','Electrical cabinet','D','box','CAB',0,'jbox','w'],['eq-svc','Service equipment','D','boxf','SVC',0,'swbd','w'],
 ['bx-jb','Junction box','E','circ','J',0,'jbox','c'],['bx-pb','Pull box','E','sq','PB',0,'jbox','c'],['bx-fj','Floor junction box','E','sq','FJ',[C(.55)],'jbox','c',{mount:0}],['bx-cj','Ceiling junction box','E','circ','CJ',[C(.95)],'jbox','c'],
 ['bx-wj','Wall-mounted box','E','half','J',0,'jbox','w'],['bx-nema','NEMA enclosure','E','box','N4X',0,'jbox','w',{nema:'4X'}],['bx-ww','Wireway','E','lin','WW',0,'','l'],['bx-gut','Gutter','E','lin','GTR',0,'','l'],
 ['bx-hh','Handhole','E','sq','HH',[L(-.65,-.65,.65,.65),L(-.65,.65,.65,-.65)],'','c'],['bx-upb','Underground pull box','E','sq','UPB',[B(1.6,1.6)],'','c'],['bx-vlt','Concrete vault','E','box','VAULT',[B(2,1.4)],'','c'],
 ['fa-sd','Smoke detector','F','circ','SD',0,'','c'],['fa-hd','Heat detector','F','circ','HD',0,'','c'],['fa-dd','Duct detector','F','sq','DD',0,'','c'],['fa-ps','Manual pull station','F','sq','F',0,'','w'],
 ['fa-h','Horn','F','tri','H',0,'','w'],['fa-s','Strobe','F','sq','',[P([[-.15,-.5],[.25,-.05],[0,-.05],[.15,.5],[-.25,.05],[0,.05]],1,1)],'','w'],['fa-hs','Horn / strobe','F','tri','HS',0,'','w'],
 ['fa-sp','Fire alarm speaker','F','circ','SPK',[L(-.8,.8,.8,.8)],'','w'],['fa-sps','Speaker / strobe','F','circ','SP/S',[L(-.8,.8,.8,.8)],'','w'],['fa-cp','Fire alarm control panel','F','boxf','FACP',0,'panel','w'],
 ['fa-ann','Remote annunciator','F','box','ANN',0,'jbox','w'],['fa-mm','Monitor module','F','sq','MM',0,'','c'],['fa-cm','Control module','F','sq','CM',0,'','c'],['fa-ad','Addressable device','F','hex','AD',0,'','c'],
 ['fa-bd','Beam detector','F','box','BD',[L(-.85,0,-1.2,0)],'','w'],['fa-nac','Fire alarm power supply','F','box','NAC',0,'jbox','w'],
 ['lv-d','Data outlet','G','tri','D',0,'','w'],['lv-t','Telephone outlet','G','tri','T',0,'','w'],['lv-wap','Wireless access point','G','circ','WAP',0,'','c'],['lv-nr','Network rack','G','box','NR',[L(-.85,-.2,.85,-.2),L(-.85,.2,.85,.2)],'','w'],
 ['lv-sr','Server rack','G','box','SR',[L(-.85,-.2,.85,-.2),L(-.85,.2,.85,.2)],'','w'],['lv-tr','Telecom room','G','box','TR',[B(2,1.4)],'','c'],['lv-fo','Fiber outlet','G','tri','FO',0,'','w'],
 ['lv-cam','Security camera','G','box','CAM',[P([[.85,-.3],[1.3,-.55],[1.3,.55],[.85,.3]],1)],'','w'],['lv-cr','Card reader','G','sq','CR',0,'','w'],['lv-dc','Door contact','G','sq','DC',0,'','w'],
 ['lv-md','Motion detector','G','circ','MD',0,'','c'],['lv-is','Intrusion sensor','G','dia','IS',0,'','c'],['lv-ic','Intercom','G','sq','IC',0,'','w'],['lv-spk','Speaker','G','circ','S',[L(-.8,.8,.8,.8)],'','c'],
 ['lv-pg','Paging device','G','tri','PG',0,'','w'],['lv-av','AV outlet','G','tri','AV',0,'','w'],['lv-scp','Low-voltage control panel','G','boxf','CP',0,'jbox','w'],
 ['mc-hvd','HVAC disconnect','H','disc','HVAC',0,'disc','w'],['mc-mc','Motor connection','H','circ','',[Tx('M',.7),L(.8,0,1.2,0)],'jbox','c'],['mc-rtu','Rooftop unit connection','H','box','RTU',0,'jbox','c'],
 ['mc-ef','Exhaust fan','H','circ','EF',0,'jbox','c'],['mc-pump','Pump','H','circ','P',[P([[.8,0],[1.2,-.3],[1.2,.3]],1)],'jbox','c'],['mc-mtr','Motor','H','circ','MTR',0,'jbox','c'],
 ['mc-wh','Water heater','H','circ','WH',[C(.95)],'jbox','c'],['mc-mp','Mechanical panel','H','boxf','MP',0,'panel','w'],['mc-ec','Equipment connection','H','hex','EC',0,'jbox','c'],
 ['mc-vfd','Variable frequency drive','H','box','VFD',0,'disc','w'],['mc-st','Motor starter','H','box','MS',0,'disc','w'],['mc-ct','Control transformer','H','xf','CT',0,'jbox','c'],
 ['rw-emt','EMT raceway tag','I','rln','EMT',0,'','l',{type:'EMT'}],['rw-pvc','PVC raceway tag','I','rln','PVC',0,'','l',{type:'PVC'}],['rw-rmc','RMC raceway tag','I','rln','RMC',0,'','l',{type:'RMC'}],
 ['rw-imc','IMC raceway tag','I','rln','IMC',0,'','l',{type:'IMC'}],['rw-fmc','FMC raceway tag','I','rln','FMC',[A(.2,0,Math.PI,-.6,0),A(.2,Math.PI,T2,-.2,0)],'','l',{type:'FMC'}],
 ['rw-lfmc','LFMC raceway tag','I','rln','LFMC',[A(.2,0,Math.PI,-.6,0),A(.2,Math.PI,T2,-.2,0)],'','l',{type:'LFMC'}],['rw-tray','Cable tray','I','tray','TRAY',0,'','l',{type:'Cable tray',size:'12"'}],
 ['rw-ww','Wireway run','I','tray','WW',0,'','l',{type:'Wireway',size:'4"x4"'}],['rw-bus','Busway run','I','linx','BUS',0,'','l',{type:'Busway',size:''}],
 ['rw-db','Underground duct bank','I','box','',[C(.22,0,-.45,-.2),C(.22,0,0,-.2),C(.22,0,.45,-.2),C(.22,0,-.45,.25),C(.22,0,0,.25),C(.22,0,.45,.25)],'','c',{type:'PVC',size:'4"'}],
 ['rw-slv','Conduit sleeve','I','rln','',[L(-.3,-.5,-.3,.5),L(.3,-.5,.3,.5)],'','c'],['rw-up','Stub-up','I','circ','',[C(.25,1),Tx('UP',.4,0,1.15)],'','c'],['rw-dn','Stub-down','I','circ','',[L(-.56,-.56,.56,.56),L(-.56,.56,.56,-.56),Tx('DN',.4,0,1.15)],'','c'],
 ['rw-ris','Riser connection','I','circ','R',[L(0,.8,0,1.3)],'','c'],['rw-hr','Conduit home run','I','rln','',[P([[1.2,0],[.8,-.3],[.8,.3]],1,1)],'','l'],
 ['rw-par','Parallel conduit runs','I','rln','',[L(-1.2,-.35,1.2,-.35),L(-1.2,.35,1.2,.35)],'','l',{sets:'3'}],['rw-grp','Conduit group','I','box','GRP',[L(-.6,-.2,.6,-.2),L(-.6,.2,.6,.2)],'','c'],
 ['rw-rack','Conduit rack','I','tray','RACK',0,'','l',{tiers:'1'}]];
window.psSymExt=LIST.map(([id,name,ls,base,lbl,extra,t3,cp,at])=>({id:'px-'+id,name,cat:CAT[ls],list:ls,ver:1,lib:'ext',ins:{x:0,y:0},cps:(CP[cp]||CP.c).map(p=>Object.assign({},p)),at:Object.assign({},AT[ls],at||{}),t3:t3||'',
 rotb:ls==='C'||ls==='B'||ls==='F'||ls==='G'?'upright':'free',desc:name+' ('+CAT[ls]+')',g:(BASE[base](lbl)).concat(extra||[]).filter(Boolean)}));
})();
