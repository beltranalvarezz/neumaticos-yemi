# blender -b -P prepara.py -- <id> <entrada.glb> <salida.glb> <foto.png|->
import bpy,sys,json,math,bmesh
from mathutils import Vector,Matrix
ID,ENT,SAL,FOTO=sys.argv[sys.argv.index('--')+1:][:4]
CFG={
 'utilitario':dict(quita=lambda o,m,w:o in QA or m.startswith('20_-_Default22'),frente='-Y',largo=41.8,
   ruedas=('Object_56','Object051','Object052','Plane019','gum025'),llanta='Object_56',
   mat={'bodypaint':'pintura','windshilds':'cristal','glass':'faro','red_glass':'rojo','red_chrome':'rojofondo','chrome':'cromo','aluminum':'cromo','plastic':'negro','blackness':'negro','rubber_masks':'goma','unpaint_black':'negro','20_-_Default':'cromo'},tris=95000,liso=0),
 'suv':dict(quita=lambda o,m,w:abs(w)>2.45 or any(k in o for k in('DMG','SNOW','_MAN','ZYX0_020','ZYX0_011','ZYX0_007')),frente='-X',largo=43,
   ruedas=('WHEEL',),llanta='WHEEL',
   mat={'X_UCR_CARPAINT':'pintura','X_UCR_GLASS':'cristal','X_UCR_GLASS_RED':'rojo','X_UCR_CHROME':'cromo','X_UCR_GREY':'gris','X_UCR_PLASTIC_BLACK':'negro','X_UCR_PLASTIC_GREY':'interior','X_UCR_LEATHER':'cuero','X_UCR_TIRES':'goma','X_UCR_LIGHT':'luz','X_UCR_WHITE':'gris'},tris=150000,liso=1),
 'furgoneta':dict(quita=lambda o,m,w:any(k in o for k in('Text','3d-model')),frente='-Y',largo=41.4,
   ruedas=('Tyre and Rims','Circle'),llanta='Tyre and Rims',
   mat={'Material.014':'pintura','cajuela':'pintura','cofre':'pintura','puertas':'pintura','puertas_tras':'pintura','cristlaatixq':'pintura','crist_der':'pintura','critastras':'cristal','Material.006':'cristal','Material.007':'negro','Material.001':'negro','Material.009':'faro','Iron_brushed':'cromo','Material.002':'gris','Material.008':'gris','Material.010':'luz','Material.013':'negro','Cube__0':'negro'},tris=120000,liso=0)}
NEUM=set()
QA={'logo','logo001','Text001','base'}
C=CFG[ID]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ENT)
D=bpy.data
piezas=[]
def cadena(o):
    n=[];
    while o: n.append(o.name); o=o.parent
    return ' '.join(n)
for o in [o for o in D.objects if o.type=='MESH']:
    M=o.matrix_world.copy(); nom=cadena(o); padre=o.parent.name if o.parent else o.name
    cx=sum(((M@Vector(c)).x for c in o.bound_box),0)/8; mt=o.data.materials[0].name if o.data.materials else ''
    piezas.append((o,M,nom,padre,cx,mt))
rued=[];queda=[]
for o,M,nom,padre,cx,mt in piezas:
    base=padre.split('_')[0] if ID=='utilitario' else ''
    q=C['quita'](nom,mt,cx) if ID!='utilitario' else (any(p.split('_')[0] in QA for p in nom.split()) or mt.startswith('20_-_Default22'))
    if not q: d=[(M@Vector(c)) for c in o.bound_box]; q=ID=='utilitario' and max(v.x for v in d)-min(v.x for v in d)>max(400*M.to_scale()[0],20) and False
    if ID=='utilitario' and len(o.data.polygons)<=2: q=True
    if q: continue
    if o.data.users>1: o.data=o.data.copy()
    o.parent=None; o.matrix_world=Matrix(); o.data.transform(M)
    if M.determinant()<0: o.data.flip_normals()
    es=any(r in nom for r in C['ruedas']); (rued if es else queda).append((o,mt))
    if ID=='utilitario' and es and mt=='rubber_masks': NEUM.add(o.name)
# giro para que mire a +X y escala a decímetros
g=Matrix.Rotation({'-X':math.pi,'+X':0,'-Y':math.pi/2,'+Y':-math.pi/2}[C['frente']],4,'Z')
def lim(L):
    v=[p.co for o,_ in L for p in o.data.vertices]; return [min(q[i] for q in v) for i in range(3)],[max(q[i] for q in v) for i in range(3)]
for o,_ in queda+rued: o.data.transform(g)
a,b=lim(queda); s=C['largo']/(b[0]-a[0]); suelo=lim(rued)[0][2]
T=Matrix.Scale(s,4)@Matrix.Translation(Vector((-(a[0]+b[0])/2,-(a[1]+b[1])/2,-suelo)))
for o,_ in queda+rued: o.data.transform(T)
# centros y radios de las ruedas
pts=[p.co.copy() for o,_ in rued if any(q in o.name for q in ((C['llanta'],) if ID!='utilitario' else NEUM)) for p in o.data.vertices]; inf={'id':ID}
for n,f in (('D',lambda x:x>0),('T',lambda x:x<=0)):
    q=[p for p in pts if f(p.x)]; x0,x1=min(p.x for p in q),max(p.x for p in q); z1=max(p.z for p in q); y1=max(abs(p.y) for p in q); y0=min(abs(p.y) for p in q)
    inf['eje'+n]=round((x0+x1)/2,3); inf['r'+n]=round((x1-x0)/2,3); inf['alto'+n]=round(z1,3); inf['fuera'+n]=round(y1,3); inf['dentro'+n]=round(y0,3)
a,b=lim([q for q in queda if q[0].type=='MESH' and 'ntena' not in q[0].name and 'Circle.005' not in q[0].name]); inf['min']=[round(v,2) for v in a]; inf['max']=[round(v,2) for v in b]
for o,_ in rued: D.objects.remove(o)
vivos={o for o,_ in queda}
for o in [o for o in D.objects if o not in vivos]: D.objects.remove(o)
# retoques: pilotos de la furgoneta, pasos de rueda oscuros, intermitentes y cristal de faros
def parte(o,nuevo,regla,mt,sube=0,copia=False,cortes=()):
    bm=bmesh.new(); bm.from_mesh(o.data)
    if copia:
        for co,no in cortes:
            g=[*bm.verts,*bm.edges,*bm.faces]; bmesh.ops.bisect_plane(bm,geom=g,plane_co=co,plane_no=no)
    si=[f for f in bm.faces if regla(f.calc_center_median(),f.normal)]
    if si:
        b2=bm.copy(); b2.faces.ensure_lookup_table(); bm.faces.index_update(); I={f.index for f in si}; b2.faces.index_update()
        bmesh.ops.delete(b2,geom=[f for f in b2.faces if f.index not in I],context='FACES')
        if sube:
            b2.normal_update()
            for v in b2.verts: v.co+=v.normal*sube
        me=D.meshes.new(nuevo); b2.to_mesh(me); q=D.objects.new(nuevo,me); bpy.context.scene.collection.objects.link(q); queda.append((q,mt))
        if not copia: bmesh.ops.delete(bm,geom=si,context='FACES'); bm.to_mesh(o.data)
    bm.free(); print('RETOQUE',nuevo,len(si))
if ID=='suv':
    for o,m in list(queda):
        if m=='X_UCR_GLASS_RED': parte(o,'amb',lambda c,n:c.x>0,'=ambar')
        if m=='X_UCR_GLASS': parte(o,'far',lambda c,n:c.z<11.2 and abs(c.x)>15.5,'=faro')
if ID=='furgoneta':
    X=inf['min'][0]; Y=inf['max'][1]*.86
    for o,m in list(queda):
        if C['mat'].get(m)!='pintura': continue
        parte(o,'hue',lambda c,n:abs(c.y)<7.35 and c.z<8.6 and min(abs(c.x-inf['ejeD']),abs(c.x-inf['ejeT']))<5.4 and math.hypot(min(abs(c.x-inf['ejeD']),abs(c.x-inf['ejeT'])),c.z-inf['rD'])<5.6,'=negro')
        z0,z1=5.7,10.2; xx=X+1.9
        cor=[((0,0,z0),(0,0,1)),((0,0,z1),(0,0,1)),((0,0,7.3),(0,0,1)),((0,0,8.1),(0,0,1)),((xx,0,0),(1,0,0)),((0,6.6,0),(0,1,0)),((0,-6.6,0),(0,1,0))]
        dentro=lambda c,n:c.x<xx and abs(c.y)>6.6 and (abs(n.y)>.25 or n.x<-.25) and (c.y*n.y>0 or n.x<-.25)
        parte(o,'pil',lambda c,n:dentro(c,n) and (z0<c.z<7.3 or 8.1<c.z<z1),'=rojofondo',.05,True,cor); parte(o,'pi2',lambda c,n:dentro(c,n) and 7.3<c.z<8.1,'=gris',.05,True,cor)
if ID=='furgoneta':
    for l in (1,-1):
        vs=[v.co.copy() for o,m in queda if m=='Material.009' for v in o.data.vertices if v.co.y*l>0 and v.co.z>6.5]
        print('FARO',l,len(vs),[(round(min(v[i] for v in vs),2),round(max(v[i] for v in vs),2)) for i in range(3)])
        for o,m in list(queda):
            if m!='Material.009' or not any(v.co.y*l>0 and v.co.z>6.5 for v in o.data.vertices): continue
            bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().y*l<0 or f.calc_center_median().z<6.5],context='FACES')
            for v in bm.verts: v.co.x-=1.25; v.co.y*=.94
            me=D.meshes.new('fondo'); bm.to_mesh(me); bm.free(); q=D.objects.new('fondo',me); bpy.context.scene.collection.objects.link(q); queda.append((q,'=negro'))
        # dos ópticas redondas dentro del faro
        for t,r,mt in ((.42,.5,'=cromo'),(.42,.34,'=luz'),(.62,.44,'=cromo'),(.62,.28,'=luz')):
            y0=min(abs(v.y) for v in vs); y1=max(abs(v.y) for v in vs); y=y0+(y1-y0)*t; c=[v for v in vs if abs(abs(v.y)-y)<.35 and v.x>13]
            z=(min(v.z for v in c)+max(v.z for v in c))/2-.05; x=max(v.x for v in c if abs(v.z-z)<.4)-(1.12 if mt=='=cromo' else .98)
            bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=r)
            for v in bm.verts: v.co=Vector((v.co.x*.5+x,v.co.y+y*l,v.co.z+z))
            me=D.meshes.new('opt'); bm.to_mesh(me); bm.free(); q=D.objects.new('opt',me); bpy.context.scene.collection.objects.link(q); queda.append((q,mt))
# un objeto por material
grupos={}
for o,mt in queda: grupos.setdefault(mt[1:] if mt[0]=='=' else C['mat'].get(mt.split('.0')[0] if ID!='furgoneta' else mt,'negro'),[]).append(o); 
inf['sin']=sorted({mt for _,mt in queda if mt not in C['mat'] and mt[0]!='='})
total=0; hechos=[]
for n,L in grupos.items():
    for o in L: o.data.materials.clear()
    with bpy.context.temp_override(active_object=L[0],selected_editable_objects=L,selected_objects=L):
        if len(L)>1: bpy.ops.object.join()
    o=L[0]; o.name=o.data.name=n
    for at in [x.name for x in o.data.uv_layers]: o.data.uv_layers.remove(o.data.uv_layers[at])
    while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
    m=D.materials.new('m_'+n); o.data.materials.append(m); hechos.append(o)
    # las normales originales se conservan (mejor acabado) salvo cuando se suaviza
    if C['liso'] and n in('pintura','negro','cromo','cristal','goma','cuero') :
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.004); bmesh.ops.join_triangles(bm,faces=bm.faces,angle_face_threshold=.6,angle_shape_threshold=.9); bm.to_mesh(o.data); bm.free()
        if n=='pintura': 
            md=o.modifiers.new('s','SUBSURF'); md.levels=1
    else:
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0015); bm.to_mesh(o.data); bm.free()
dg=bpy.context.evaluated_depsgraph_get()
for o in hechos:
    if o.modifiers:
        me=D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
cuenta=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
tot=sum(cuenta(o) for o in hechos); inf['antes']=tot
guia=None
if ID=='furgoneta':
    p=[o for o in hechos if o.name=='pintura'][0]; guia=D.objects.new('guia',p.data.copy()); bpy.context.scene.collection.objects.link(guia)
    if guia.data.has_custom_normals:
        with bpy.context.temp_override(object=guia,active_object=guia): bpy.ops.mesh.customdata_custom_splitnormals_clear()
    for q in guia.data.polygons: q.use_smooth=True
    guia.data.set_sharp_from_angle(angle=math.radians(32))
if tot>C['tris']:
    # la pintura y los cristales se tocan poco; se aligeran las piezas pequeñas
    pin=[o for o in hechos if o.name=='pintura']; tp=sum(map(cuenta,pin)); rp=min(1,C['tris']*.5/tp); ro=min(1,(C['tris']-tp*rp)/max(1,tot-tp))
    for o in hechos:
        r=rp if o in pin else ro
        if r<.98 and cuenta(o)>600: md=o.modifiers.new('d','DECIMATE'); md.ratio=r
    dg=bpy.context.evaluated_depsgraph_get()
    for o in hechos:
        if o.modifiers: me=D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
for o in hechos:
    if o.data.has_custom_normals:
        with bpy.context.temp_override(object=o,active_object=o): bpy.ops.mesh.customdata_custom_splitnormals_clear()
    ang=math.radians(38 if o.name!='pintura' else 32)
    o.data.set_sharp_from_angle(angle=ang); 
    for p in o.data.polygons: p.use_smooth=True
if guia:
    p=[o for o in hechos if o.name=='pintura'][0]; m=p.modifiers.new('n','DATA_TRANSFER'); m.object=guia; m.use_loop_data=True; m.data_types_loops={'CUSTOM_NORMAL'}; m.loop_mapping='POLYINTERP_LNORPROJ'
    me=D.meshes.new_from_object(p.evaluated_get(bpy.context.evaluated_depsgraph_get())); p.modifiers.clear(); p.data=me; D.objects.remove(guia)
inf['tris']={o.name:cuenta(o) for o in hechos}; inf['total']=sum(inf['tris'].values()); print('INFO',json.dumps(inf))
bpy.ops.object.select_all(action='DESELECT')
for o in hechos: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=SAL,use_selection=True,export_format='GLB',export_yup=True,export_texcoords=False,export_animations=False,export_apply=True)
if FOTO!='-':
    COL={'pintura':(.02,.09,.4,1),'cristal':(.02,.025,.03,1),'faro':(.6,.65,.7,1),'rojo':(.5,.01,.01,1),'ambar':(.9,.3,.02,1),'rojofondo':(.4,0,.01,1),'cromo':(.7,.7,.72,1),'negro':(.015,.015,.017,1),'goma':(.01,.01,.01,1),'gris':(.35,.35,.36,1),'interior':(.12,.12,.13,1),'cuero':(.05,.05,.055,1),'luz':(1,1,.9,1)}
    for o in hechos:
        m=o.data.materials[0]; m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=COL[o.name]; b.inputs['Roughness'].default_value=.12 if o.name in('pintura','cristal','faro','rojo','cromo') else .6; b.inputs['Metallic'].default_value=1 if o.name=='cromo' else 0
        if o.name in('cristal','faro'): b.inputs['Alpha'].default_value=.45 if o.name=='cristal' else .22
    sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
    l=D.objects.new('l',D.lights.new('l','AREA')); l.data.energy=60000; l.data.size=30; l.location=(20,-30,50); l.rotation_euler=(math.radians(35),0,math.radians(30)); sc.collection.objects.link(l)
    cam=D.objects.new('c',D.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=60; cam.data.clip_end=1000
    sc.render.resolution_x=900; sc.render.resolution_y=520
    for i,(x,y,z) in enumerate([(62,-62,18),(0,-95,12),(-62,-62,24)]):
        cam.location=(x,y,z); d=Vector((0,0,7))-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); sc.render.filepath=FOTO.replace('.png',f'{i}.png'); bpy.ops.render.render(write_still=True)
