import ifcopenshell, ifcopenshell.api as A, numpy as np, sys
f=A.run("project.create_file",version="IFC4")
pr=A.run("root.create_entity",f,ifc_class="IfcProject",name="Test job")
A.run("unit.assign_unit",f,length={"is_metric":True,"raw":"MILLIMETERS"})
ctx=A.run("context.add_context",f,context_type="Model")
body=A.run("context.add_context",f,context_type="Model",context_identifier="Body",target_view="MODEL_VIEW",parent=ctx)
site=A.run("root.create_entity",f,ifc_class="IfcSite",name="Site");A.run("aggregate.assign_object",f,relating_object=pr,products=[site])
bld=A.run("root.create_entity",f,ifc_class="IfcBuilding",name="Bldg");A.run("aggregate.assign_object",f,relating_object=site,products=[bld])
st={}
for nm,el in [("Level 1",0.0),("Level 2",4267.2)]:
  s=A.run("root.create_entity",f,ifc_class="IfcBuildingStorey",name=nm);s.Elevation=el
  A.run("aggregate.assign_object",f,relating_object=bld,products=[s]);
  A.run("geometry.edit_object_placement",f,product=s,matrix=np.array([[1,0,0,0],[0,1,0,0],[0,0,1,el/1000],[0,0,0,1.]]))
  st[nm]=s
def box(cls,name,x,y,z,w,d,h,storey,space=False,pt=None):
  e=A.run("root.create_entity",f,ifc_class=cls,name=name,predefined_type=pt)
  m=np.eye(4);m[0,3]=x/1000;m[1,3]=y/1000;m[2,3]=(z+storey.Elevation)/1000
  A.run("geometry.edit_object_placement",f,product=e,matrix=m)
  # extruded rectangle profile: origin at corner
  prof=f.createIfcRectangleProfileDef("AREA",None,f.createIfcAxis2Placement2D(f.createIfcCartesianPoint((w/2,d/2))),w,d)
  sol=f.createIfcExtrudedAreaSolid(prof,f.createIfcAxis2Placement3D(f.createIfcCartesianPoint((0.,0.,0.))),f.createIfcDirection((0.,0.,1.)),h)
  rep=f.createIfcShapeRepresentation(body,"Body","SweptSolid",[sol])
  A.run("geometry.assign_representation",f,product=e,representation=rep)
  if space: A.run("aggregate.assign_object",f,relating_object=storey,products=[e])
  else: A.run("spatial.assign_container",f,relating_structure=storey,products=[e])
  if cls=="IfcLightFixture":
    ps=A.run("pset.add_pset",f,product=e,name="Pset_LightFixtureTypeCommon");A.run("pset.edit_pset",f,pset=ps,properties={"NumberOfSources":2})
  return e
L1=st["Level 1"];L2=st["Level 2"]
IN=25.4
box("IfcSpace","101",0,0,0,240*IN,144*IN,120*IN,L1,space=True).LongName="Electrical 101"
box("IfcSpace","102",300*IN,0,0,120*IN,120*IN,120*IN,L1,space=True).LongName="Storage 102"
box("IfcSpace","201",0,0,0,200*IN,100*IN,110*IN,L2,space=True).LongName="Office 201"
box("IfcElectricDistributionBoard","LP-1",20*IN,0,30*IN,20*IN,6*IN,48*IN,L1,pt="DISTRIBUTIONBOARD")
box("IfcBeam","B1",0,60*IN,100*IN,240*IN,8*IN,14*IN,L1,pt="BEAM")
box("IfcColumn","C1",120*IN,70*IN,0,12*IN,12*IN,120*IN,L1,pt="COLUMN")
box("IfcDuctSegment","Duct",0,100*IN,96*IN,240*IN,24*IN,12*IN,L1,pt="RIGIDSEGMENT")
for i in range(4): box("IfcLightFixture","LT-A",(30+i*50)*IN,40*IN,112*IN,24*IN,48*IN,5*IN,L1)
box("IfcOutlet","Recep",100*IN,0,16*IN,4*IN,2.5*IN,4*IN,L1,pt="POWEROUTLET")
box("IfcLightFixture","LT-B",50*IN,50*IN,100*IN,24*IN,24*IN,5*IN,L2)
box("IfcTransformer","T1",320*IN,10*IN,0,30*IN,24*IN,40*IN,L1,pt="VOLTAGE")
f.write(sys.argv[1]);print("ok",len(f.by_type("IfcProduct")))
